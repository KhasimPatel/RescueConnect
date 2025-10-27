import React, { useState } from 'react';
import { AlertTriangle, Send, Eye, ArrowLeft, Shield, Clock, MapPin } from 'lucide-react';
import { supabase } from './supabaseClient';
import './EmergencyNotification.css';

// Login Component for Emergency Officer
const EmergencyOfficerLogin = ({ onLoginSuccess, onBack }) => {
  const [credentials, setCredentials] = useState({ name: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('emergency_officers')
        .select('*')
        .eq('name', credentials.name)
        .eq('password', credentials.password)
        .single();

      if (error || !data) {
        setError('Invalid credentials. Please try again.');
      } else {
        localStorage.setItem('emergency_officer', JSON.stringify(data));
        onLoginSuccess(data);
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    }
    
    setLoading(false);
  };

  return (
    <div className="emergency-login-container">
      <div className="emergency-login-card">
        <button onClick={onBack} className="back-btn">
          <ArrowLeft size={20} /> Back
        </button>

        <div className="login-header">
          <div className="login-icon">🚨</div>
          <h2>Emergency Officer Login</h2>
          <p>Access disaster notification system</p>
        </div>

        <div className="login-form">
          <div className="input-group">
            <input
              type="text"
              placeholder="Officer Name"
              value={credentials.name}
              onChange={(e) => setCredentials({...credentials, name: e.target.value})}
            />
          </div>

          <div className="input-group">
            <input
              type="password"
              placeholder="Password"
              value={credentials.password}
              onChange={(e) => setCredentials({...credentials, password: e.target.value})}
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button
            onClick={handleLogin}
            disabled={loading}
            className={`login-btn ${loading ? 'loading' : ''}`}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </div>

        <div className="demo-credentials">
          <strong>Demo Credentials:</strong><br />
          Name: emergency_officer<br />
          Password: emergency123
        </div>
      </div>
    </div>
  );
};

// Dashboard Component for Emergency Officer
const EmergencyDashboard = ({ onLogout, officer }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [newNotification, setNewNotification] = useState({
    title: '',
    description: '',
    location: '',
    priority: 'Medium'
  });

  const puneAreas = [
    'Shivajinagar', 'Kothrud', 'Baner', 'Hadapsar', 'Pune Camp', 'Deccan', 
    'Aundh', 'Viman Nagar', 'Sinhagad Road', 'Karve Road', 'FC Road', 
    'JM Road', 'Koregaon Park', 'Camp', 'Katraj', 'Warje'
  ];

  // Fetch notifications sent by this officer
  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('emergency_notifications')
        .select(`
          *,
          emergency_officers(name, department),
          coordinators(name)
        `)
        .eq('officer_id', officer.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err.message);
      setError('Failed to load notifications');
    }
    setLoading(false);
  };

  // Load notifications on component mount
  React.useEffect(() => {
    if (officer?.id) {
      fetchNotifications();
    }
  }, [officer]);

  const handleSendNotification = async () => {
    if (!newNotification.title.trim() || !newNotification.description.trim() || !newNotification.location) {
      setError('Please fill all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Insert notification into database - trigger will auto-assign coordinator
      const { data, error } = await supabase
        .from('emergency_notifications')
        .insert([
          {
            title: newNotification.title,
            description: newNotification.description,
            location: newNotification.location,
            priority: newNotification.priority,
            officer_id: officer.id,
            status: 'Pending'
          }
        ])
        .select(`
          *,
          emergency_officers(name, department),
          coordinators(name)
        `);

      if (error) throw error;

      // Update local state
      setNotifications([data[0], ...notifications]);
      
      // Clear form
      setNewNotification({
        title: '',
        description: '',
        location: '',
        priority: 'Medium'
      });

      alert(`Emergency notification sent successfully!\n\nTitle: ${newNotification.title}\nLocation: ${newNotification.location}\nPriority: ${newNotification.priority}\n\nNotification has been sent to the coordination center and is now visible in the coordinator dashboard.`);
      
    } catch (err) {
      console.error('Error sending notification:', err);
      setError('Failed to send notification: ' + err.message);
    }
    
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('emergency_officer');
    onLogout();
  };

  return (
    <div className="emergency-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <Shield size={32} />
          <h1>Emergency Notification Center</h1>
          <p className="officer-info">Logged in as: {officer.name} ({officer.department})</p>
        </div>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </header>

      <div className="dashboard-container">
        {/* Send New Notification */}
        <div className="notification-form-section">
          <h2 className="section-title">
            <AlertTriangle size={24} />
            Send Emergency Notification
          </h2>

          {error && <div className="error-message">{error}</div>}

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Emergency Title *</label>
              <input
                type="text"
                placeholder="e.g., Flash Flood Alert, Earthquake Warning, Fire Emergency"
                value={newNotification.title}
                onChange={(e) => setNewNotification({...newNotification, title: e.target.value})}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Detailed Description *</label>
              <textarea
                placeholder="Provide comprehensive information about the disaster situation, affected areas, immediate risks, recommended actions for residents, and any evacuation procedures..."
                value={newNotification.description}
                onChange={(e) => setNewNotification({...newNotification, description: e.target.value})}
                rows="4"
                className="form-textarea"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Affected Location *</label>
                <select
                  value={newNotification.location}
                  onChange={(e) => setNewNotification({...newNotification, location: e.target.value})}
                  className="form-select"
                >
                  <option value="">Select Location</option>
                  {puneAreas.map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority Level</label>
                <select
                  value={newNotification.priority}
                  onChange={(e) => setNewNotification({...newNotification, priority: e.target.value})}
                  className="form-select"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Critical">Critical Priority</option>
                </select>
              </div>
            </div>

            <button 
              onClick={handleSendNotification} 
              className="send-btn"
              disabled={loading}
            >
              <Send size={20} />
              {loading ? 'Sending...' : 'Send Emergency Notification'}
            </button>
          </div>
        </div>

        {/* Sent Notifications History */}
        <div className="notification-history-section">
          <h2 className="section-title">
            <Eye size={24} />
            Notification History ({notifications.length} sent)
          </h2>

          {loading && <div className="loading-message">Loading notifications...</div>}

          <div className="notifications-list">
            {notifications.map(notification => (
              <div key={notification.id} className={`notification-card priority-${notification.priority.toLowerCase()}`}>
                <div className="notification-header">
                  <h3 className="notification-title">{notification.title}</h3>
                  <div className="notification-badges">
                    <span className={`priority-badge priority-${notification.priority.toLowerCase()}`}>
                      {notification.priority}
                    </span>
                    <span className={`status-badge status-${notification.status.toLowerCase().replace(' ', '-')}`}>
                      {notification.status}
                    </span>
                  </div>
                </div>

                <p className="notification-description">
                  {notification.description}
                </p>

                <div className="notification-footer">
                  <div className="notification-info">
                    <MapPin size={16} />
                    {notification.location}
                  </div>
                  <div className="notification-info">
                    <Clock size={16} />
                    {new Date(notification.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="coordinator-info">
                  📋 Assigned to coordinator: {notification.coordinators?.name || 'Auto-assigned'}
                  {notification.acknowledged_at && (
                    <span className="acknowledged-status">
                      ✓ Acknowledged at {new Date(notification.acknowledged_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {notifications.length === 0 && !loading && (
              <div className="empty-state">
                No notifications sent yet. Send your first emergency notification above.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Component
const EmergencyNotification = ({ onBack }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [officer, setOfficer] = useState(null);

  React.useEffect(() => {
    // Check if officer is already logged in
    const storedOfficer = localStorage.getItem('emergency_officer');
    if (storedOfficer) {
      const parsedOfficer = JSON.parse(storedOfficer);
      setOfficer(parsedOfficer);
      setIsLoggedIn(true);
    }
  }, []);

  const handleLoginSuccess = (officerData) => {
    setOfficer(officerData);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    setOfficer(null);
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return (
      <EmergencyOfficerLogin 
        onLoginSuccess={handleLoginSuccess}
        onBack={onBack}
      />
    );
  }

  return <EmergencyDashboard onLogout={handleLogout} officer={officer} />;
};

export default EmergencyNotification;