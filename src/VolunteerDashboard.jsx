import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Home, Bell, User, LogOut, CheckCircle, XCircle, Edit, Save, X } from 'lucide-react';
import './VolunteerDashboard.css';

const VolunteerDashboard = ({ volunteer, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState(volunteer);
  const [notifications, setNotifications] = useState([]);
  const [currentAssignment, setCurrentAssignment] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const puneAreas = [
    'Shivajinagar', 'Kothrud', 'Baner', 'Hadapsar', 'Pune Camp', 'Deccan',
    'Aundh', 'Viman Nagar', 'Sinhagad Road', 'Karve Road', 'FC Road',
    'JM Road', 'Koregaon Park', 'Camp', 'Katraj', 'Warje'
  ];

  // Fetch notifications and current assignment
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      // Fetch notifications
      const { data: notifData, error: notifError } = await supabase
        .from('volunteer_notifications')
        .select(`*, coordinators(name)`)
        .eq('volunteer_id', volunteer.id)
        .order('created_at', { ascending: false });

      if (notifError) {
        setError('Failed to load notifications.');
        console.error(notifError);
      } else {
        setNotifications(notifData || []);
      }

      // Fetch current assignment
      const { data: assignmentData, error: assignmentError } = await supabase
        .from('assignments')
        .select('*')
        .eq('volunteer_id', volunteer.id)
        .in('status', ['Pending', 'In Progress'])
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (assignmentError && assignmentError.code !== 'PGRST116') { // Ignore 'no rows found'
        setError('Failed to load current assignment.');
        console.error(assignmentError);
      } else {
        setCurrentAssignment(assignmentData);
      }
      setLoading(false);
    };

    fetchData();
  }, [volunteer.id]);

  // Toggle availability status
  const toggleAvailability = async () => {
    const newAvailability = !profile.is_available_today;
    const { data, error } = await supabase
      .from('volunteers')
      .update({ is_available_today: newAvailability })
      .eq('id', volunteer.id)
      .select()
      .single();

    if (error) {
      setError('Could not update availability.');
    } else {
      setProfile(data);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId) => {
    const { error } = await supabase
      .from('volunteer_notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) {
      setError('Failed to mark notification as read.');
    } else {
      setNotifications(notifications.map(n => n.id === notificationId ? { ...n, is_read: true } : n));
    }
  };
  
  // Handle profile edit
  const handleEdit = () => {
    setEditData({
      ...profile,
      skills: Array.isArray(profile.skills) ? profile.skills.join(', ') : '',
    });
    setIsEditing(true);
  };
  
  // Save updated profile
  const handleSaveProfile = async () => {
    setLoading(true);
    setError('');

    const skillsArray = editData.skills.split(',').map(skill => skill.trim()).filter(Boolean);

    const { data, error } = await supabase
      .from('volunteers')
      .update({
        name: editData.name,
        phone: editData.phone,
        location: editData.location,
        skills: skillsArray,
        availability: editData.availability
      })
      .eq('id', volunteer.id)
      .select()
      .single();

    if (error) {
      setError('Failed to update profile: ' + error.message);
    } else {
      setProfile(data);
      setIsEditing(false);
    }
    setLoading(false);
  };


  const renderOverview = () => (
    <div className="overview-tab">
      <h2>Dashboard Overview</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h4>My Status</h4>
          <p className={`status-badge status-${profile.status?.toLowerCase()}`}>{profile.status}</p>
        </div>
        <div className="stat-card">
          <h4>Availability Today</h4>
          <div className="availability-toggle">
            <p className={profile.is_available_today ? 'available' : 'unavailable'}>
              {profile.is_available_today ? <CheckCircle /> : <XCircle />}
              {profile.is_available_today ? 'Available for tasks' : 'Not available'}
            </p>
            <button onClick={toggleAvailability} className="toggle-btn">
              Toggle
            </button>
          </div>
        </div>
        <div className="stat-card">
          <h4>Unread Notifications</h4>
          <p className="notification-count">
            {notifications.filter(n => !n.is_read).length}
          </p>
        </div>
      </div>
      <div className="current-assignment-section">
        <h3>My Current Assignment</h3>
        {loading ? <p>Loading assignment...</p> : currentAssignment ? (
          <div className={`assignment-card priority-${currentAssignment.priority?.toLowerCase()}`}>
            <h4>{currentAssignment.title}</h4>
            <p><strong>Description:</strong> {currentAssignment.description}</p>
            <p><strong>Location:</strong> {currentAssignment.location}</p>
            <p><strong>Status:</strong> <span className={`status-badge status-${currentAssignment.status?.toLowerCase().replace(' ', '-')}`}>{currentAssignment.status}</span></p>
            <p><strong>Priority:</strong> {currentAssignment.priority}</p>
            {currentAssignment.due_date && <p><strong>Due by:</strong> {new Date(currentAssignment.due_date).toLocaleString()}</p>}
          </div>
        ) : (
          <p>You have no active assignments. You are on standby.</p>
        )}
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="notifications-tab">
      <h2>Notifications</h2>
      {loading ? <p>Loading notifications...</p> : notifications.length > 0 ? (
        <div className="notifications-list">
          {notifications.map(n => (
            <div key={n.id} className={`notification-item ${n.is_read ? 'read' : 'unread'}`}>
              <div className="notification-header">
                <h4>{n.title}</h4>
                <span className="timestamp">{new Date(n.created_at).toLocaleString()}</span>
              </div>
              <p>{n.message}</p>
              <small>From Coordinator: {n.coordinators?.name || 'System'}</small>
              {!n.is_read && (
                <button onClick={() => markAsRead(n.id)} className="mark-read-btn">
                  Mark as Read
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p>You have no notifications.</p>
      )}
    </div>
  );

  const renderProfile = () => (
    <div className="profile-tab">
      <h2>My Profile</h2>
      {error && <div className="error-message">{error}</div>}
      <div className="profile-card">
        {isEditing ? (
          <div className="profile-edit-form">
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" value={editData.name} onChange={(e) => setEditData({...editData, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input type="tel" value={editData.phone} onChange={(e) => setEditData({...editData, phone: e.target.value})} />
            </div>
            <div className="form-group">
                <label>Primary Location</label>
                <select value={editData.location} onChange={(e) => setEditData({...editData, location: e.target.value})}>
                  {puneAreas.map(area => <option key={area} value={area}>{area}</option>)}
                </select>
            </div>
            <div className="form-group">
                <label>Skills (comma-separated)</label>
                <textarea value={editData.skills} onChange={(e) => setEditData({...editData, skills: e.target.value})} rows="3"></textarea>
            </div>
            <div className="form-group">
                <label>General Availability</label>
                <select value={editData.availability} onChange={(e) => setEditData({...editData, availability: e.target.value})}>
                   <option value="weekdays_morning">Weekdays - Morning</option>
                   <option value="weekdays_afternoon">Weekdays - Afternoon</option>
                   <option value="weekdays_evening">Weekdays - Evening</option>
                   <option value="weekends_morning">Weekends - Morning</option>
                   <option value="weekends_afternoon">Weekends - Afternoon</option>
                   <option value="weekends_evening">Weekends - Evening</option>
                   <option value="flexible">Flexible</option>
                   <option value="emergency_only">Emergency Only</option>
                </select>
            </div>
            <div className="form-actions">
              <button onClick={handleSaveProfile} className="save-btn" disabled={loading}><Save size={16}/> {loading ? 'Saving...' : 'Save'}</button>
              <button onClick={() => setIsEditing(false)} className="cancel-btn"><X size={16}/> Cancel</button>
            </div>
          </div>
        ) : (
          <div className="profile-view">
            <p><strong>Name:</strong> {profile.name}</p>
            <p><strong>Email:</strong> {profile.email}</p>
            <p><strong>Phone:</strong> {profile.phone}</p>
            <p><strong>Location:</strong> {profile.location}</p>
            <p><strong>Skills:</strong> {Array.isArray(profile.skills) ? profile.skills.join(', ') : 'N/A'}</p>
            <p><strong>Availability:</strong> {profile.availability}</p>
            <button onClick={handleEdit} className="edit-btn"><Edit size={16}/> Edit Profile</button>
          </div>
        )}
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'notifications': return renderNotifications();
      case 'profile': return renderProfile();
      default: return renderOverview();
    }
  };

  return (
    <div className="volunteer-dashboard">
      <div className="sidebar">
        <div className="sidebar-header">
          <h3>Welcome, {profile.name.split(' ')[0]}</h3>
        </div>
        <nav>
          <button onClick={() => setActiveTab('overview')} className={activeTab === 'overview' ? 'active' : ''}><Home /> Dashboard</button>
          <button onClick={() => setActiveTab('notifications')} className={activeTab === 'notifications' ? 'active' : ''}><Bell /> Notifications</button>
          <button onClick={() => setActiveTab('profile')} className={activeTab === 'profile' ? 'active' : ''}><User /> My Profile</button>
        </nav>
        <div className="sidebar-footer">
          <button onClick={onLogout}><LogOut /> Logout</button>
        </div>
      </div>
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
};

export default VolunteerDashboard;