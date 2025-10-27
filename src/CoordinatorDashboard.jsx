import React, { useState, useEffect } from 'react';
import { 
  Plus, Users, Bell, AlertTriangle, Package, MapPin, 
  Settings, LogOut, Activity, Shield, Home, Truck,
  UserCheck, Clock, Map, Phone, Trash2, Edit3, Save, X,
  Send, Calendar, CheckCircle, Eye
} from 'lucide-react';
import { supabase } from './supabaseClient';
import './CoordinatorDashboard.css';

const CoordinatorDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [resources, setResources] = useState([]);
  const [resourceSummary, setResourceSummary] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [emergencyNotifications, setEmergencyNotifications] = useState([]);
  const [notificationStats, setNotificationStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editingResource, setEditingResource] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [assignmentModal, setAssignmentModal] = useState(false);
  const [activeSummaryTab, setActiveSummaryTab] = useState('emergency');

  const [newAssignment, setNewAssignment] = useState({
    title: '', description: '', location: '', due_date: '', priority: 'Medium'
  });

  const puneAreas = [
    'Shivajinagar', 'Kothrud', 'Baner', 'Hadapsar', 'Pune Camp', 'Deccan', 
    'Aundh', 'Viman Nagar', 'Sinhagad Road', 'Karve Road', 'FC Road', 
    'JM Road', 'Koregaon Park', 'Camp', 'Katraj', 'Warje'
  ];

  const resourceTypes = ['Medical', 'Food', 'Water', 'Shelter', 'Transportation', 'Communication'];

  const [newResource, setNewResource] = useState({
    name: '', quantity: '', location: '', type: 'Medical'
  });

  // Fetch emergency notifications using VIEW and JOIN
  const fetchEmergencyNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('coordinator_notification_view')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmergencyNotifications(data || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err.message);
    }
  };

  // Get notification statistics using stored function
  const fetchNotificationStats = async () => {
    try {
      const { data: coordinator } = await supabase
        .from('coordinators')
        .select('id')
        .eq('name', 'mansi')
        .single();

      if (coordinator) {
        const { data, error } = await supabase
          .rpc('get_notification_stats', { coord_id: coordinator.id });

        if (error) throw error;
        setNotificationStats(data[0] || {});
      }
    } catch (err) {
      console.error('Failed to fetch notification stats:', err.message);
    }
  };

  // Acknowledge notification
  const acknowledgeNotification = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('emergency_notifications')
        .update({ 
          status: 'Acknowledged',
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', notificationId);

      if (error) throw error;
      
      await fetchEmergencyNotifications();
      await fetchNotificationStats();
    } catch (err) {
      setError('Failed to acknowledge notification: ' + err.message);
    }
  };

  // Update notification status
  const updateNotificationStatus = async (notificationId, status) => {
    try {
      const { error } = await supabase
        .from('emergency_notifications')
        .update({ status })
        .eq('id', notificationId);

      if (error) throw error;
      
      await fetchEmergencyNotifications();
      await fetchNotificationStats();
    } catch (err) {
      setError('Failed to update status: ' + err.message);
    }
  };

  // Fetch volunteers from database
  const fetchVolunteers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('volunteers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVolunteers(data || []);
    } catch (err) {
      setError('Failed to fetch volunteers: ' + err.message);
    }
    setLoading(false);
  };

  // Fetch resources from database using JOIN and aggregate functions
  const fetchResources = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('resources')
        .select(`*, coordinators(name)`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setResources(data || []);
    } catch (err) {
      setError('Failed to fetch resources: ' + err.message);
    }
    setLoading(false);
  };

  // Fetch resource summary using VIEW
  const fetchResourceSummary = async () => {
    try {
      const { data, error } = await supabase
        .from('resource_summary_by_location')
        .select('*')
        .order('total_quantity', { ascending: false });

      if (error) throw error;
      setResourceSummary(data || []);
    } catch (err) {
      console.error('Failed to fetch resource summary:', err.message);
    }
  };

  // Refresh materialized view
  const refreshResourceAnalytics = async () => {
    try {
      const { error } = await supabase.rpc('refresh_materialized_view', {
        view_name: 'resource_analytics'
      });
      if (error) throw error;
      console.log('Resource analytics refreshed');
    } catch (err) {
      console.error('Failed to refresh analytics:', err.message);
    }
  };

  // Add resource with automatic status calculation using stored function
  const addResource = async () => {
    if (!newResource.name || !newResource.quantity || !newResource.location) {
      setError('Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const { data: coordinator } = await supabase
        .from('coordinators')
        .select('id')
        .eq('name', 'mansi')
        .single();

      const { data: statusData, error: statusError } = await supabase
        .rpc('calculate_resource_status', { resource_quantity: parseInt(newResource.quantity) });

      if (statusError) throw statusError;

      const { data, error } = await supabase
        .from('resources')
        .insert([
          {
            name: newResource.name,
            quantity: parseInt(newResource.quantity),
            location: newResource.location,
            type: newResource.type,
            status: statusData,
            coordinator_id: coordinator?.id
          }
        ])
        .select();

      if (error) throw error;

      setNewResource({ name: '', quantity: '', location: '', type: 'Medical' });
      document.getElementById('add-resource-modal').style.display = 'none';
      
      await fetchResources();
      await fetchResourceSummary();
      await refreshResourceAnalytics();
      
      setError('');
    } catch (err) {
      setError('Failed to add resource: ' + err.message);
    }
    setLoading(false);
  };

  // Assign work to volunteer
  const assignWorkToVolunteer = async () => {
    if (!selectedVolunteer || !newAssignment.title || !newAssignment.description || !newAssignment.location) {
      setError('Please fill all assignment fields');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('volunteers')
        .update({
          status: 'Assigned',
          current_assignment: newAssignment.title,
          assignment_location: newAssignment.location,
          assignment_priority: newAssignment.priority
        })
        .eq('id', selectedVolunteer.id);

      if (error) throw error;

      setNewAssignment({ title: '', description: '', location: '', due_date: '', priority: 'Medium' });
      setSelectedVolunteer(null);
      setAssignmentModal(false);
      
      await fetchVolunteers();
      setError('');
      
      alert(`Work assigned successfully to ${selectedVolunteer.name}!`);
    } catch (err) {
      setError('Failed to assign work: ' + err.message);
    }
    setLoading(false);
  };

  // Start editing a resource
  const startEditResource = (resource) => {
    setEditingResource(resource.id);
    setEditFormData({
      name: resource.name,
      quantity: resource.quantity.toString(),
      location: resource.location,
      type: resource.type
    });
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingResource(null);
    setEditFormData({});
    setError('');
  };

  // Update resource
  const updateResource = async (resourceId) => {
    if (!editFormData.name || !editFormData.quantity || !editFormData.location) {
      setError('Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const { data: statusData, error: statusError } = await supabase
        .rpc('calculate_resource_status', { resource_quantity: parseInt(editFormData.quantity) });

      if (statusError) throw statusError;

      const { data, error } = await supabase
        .from('resources')
        .update({
          name: editFormData.name,
          quantity: parseInt(editFormData.quantity),
          location: editFormData.location,
          type: editFormData.type,
          status: statusData
        })
        .eq('id', resourceId)
        .select();

      if (error) throw error;

      setEditingResource(null);
      setEditFormData({});
      setError('');
      
      await fetchResources();
      await fetchResourceSummary();
      await refreshResourceAnalytics();
      
    } catch (err) {
      setError('Failed to update resource: ' + err.message);
    }
    setLoading(false);
  };

  // Delete resource with CASCADE effects
  const deleteResource = async (resourceId) => {
    if (!window.confirm('Are you sure you want to delete this resource?')) {
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('resources')
        .delete()
        .eq('id', resourceId);

      if (error) throw error;

      await fetchResources();
      await fetchResourceSummary();
      await refreshResourceAnalytics();
      
    } catch (err) {
      setError('Failed to delete resource: ' + err.message);
    }
    setLoading(false);
  };

  // Load data on component mount
  useEffect(() => {
    fetchResources();
    fetchResourceSummary();
    fetchVolunteers();
    fetchEmergencyNotifications();
    fetchNotificationStats();
  }, []);

  const renderOverview = () => (
    <div className="overview-content">
      <div className="stats-grid">
        {/* Stat cards remain the same */}
        <div className="stat-card">
          <Package className="stat-icon" />
          <div className="stat-info">
            <h3>{resources.length}</h3>
            <p>Total Resources</p>
          </div>
        </div>
        <div className="stat-card">
          <Users className="stat-icon" />
          <div className="stat-info">
            <h3>{volunteers.filter(v => v.status === 'Available').length}</h3>
            <p>Available Volunteers</p>
          </div>
        </div>
        <div className="stat-card">
          <AlertTriangle className="stat-icon" />
          <div className="stat-info">
            <h3>{notificationStats.pending_count || 0}</h3>
            <p>Pending Emergencies</p>
          </div>
        </div>
        <div className="stat-card">
          <MapPin className="stat-icon" />
          <div className="stat-info">
            <h3>{resourceSummary.length}</h3>
            <p>Coverage Areas</p>
          </div>
        </div>
      </div>

      {/* NEW: Tabbed interface for summaries */}
      <div className="summary-container">
        <div className="summary-tabs">
          <button
            className={`summary-tab-btn ${activeSummaryTab === 'emergency' ? 'active' : ''}`}
            onClick={() => setActiveSummaryTab('emergency')}
          >
            <AlertTriangle size={18} /> Emergency Notifications
          </button>
          <button
            className={`summary-tab-btn ${activeSummaryTab === 'resources' ? 'active' : ''}`}
            onClick={() => setActiveSummaryTab('resources')}
          >
            <Truck size={18} /> Resource Summary
          </button>
        </div>

        <div className="summary-content">
          {activeSummaryTab === 'emergency' && (
            <div className="summary-grid">
              <div className="summary-card emergency-stats">
                <h4>Today's Snapshot</h4>
                <p><strong>New:</strong> {notificationStats.today_count || 0}</p>
                <p><strong>High Priority:</strong> {notificationStats.high_priority_count || 0}</p>
                <p><strong>Total:</strong> {notificationStats.total_notifications || 0}</p>
              </div>
              {emergencyNotifications.slice(0, 3).map((notification) => (
                <div key={notification.id} className={`summary-card emergency-notification priority-${notification.priority.toLowerCase()}`}>
                  <h4>{notification.title}</h4>
                  <p><MapPin size={14} /> {notification.location}</p>
                  <p><Clock size={14} /> {new Date(notification.created_at).toLocaleTimeString()}</p>
                  <span className={`priority-badge ${notification.priority.toLowerCase()}`}>
                    {notification.priority}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeSummaryTab === 'resources' && (
            <div className="summary-grid">
              {resourceSummary.length > 0 ? resourceSummary.map((summary, index) => (
                <div key={index} className="summary-card">
                  <h4>{summary.location}</h4>
                  <p><strong>Total Resources:</strong> {summary.total_resources}</p>
                  <p><strong>Total Quantity:</strong> {summary.total_quantity}</p>
                  <p><strong>Available:</strong> {summary.available_resources}</p>
                  <p><strong>Low Stock:</strong> {summary.low_resources}</p>
                </div>
              )) : (
                <div className="empty-message">No resource summary data available.</div>
              )}
            </div>
          )}
        </div>
      </div>
      {/* Quick Actions section remains the same */}
      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="action-buttons">
          <button onClick={() => setActiveTab('notifications')} className="action-btn emergency">
            <AlertTriangle size={20} />
            Emergency Alerts
          </button>
          <button onClick={() => setActiveTab('resources')} className="action-btn">
            <Package size={20} />
            Manage Resources
          </button>
          <button onClick={() => setActiveTab('volunteers')} className="action-btn">
            <Users size={20} />
            View Volunteers
          </button>
        </div>
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="notifications-content">
      <h2>Emergency Notifications</h2>
      
      {/* Statistics Dashboard */}
      <div className="notification-stats">
        <div className="stat-box">
          <h3>{notificationStats.total_notifications || 0}</h3>
          <p>Total Notifications</p>
        </div>
        <div className="stat-box">
          <h3>{notificationStats.pending_count || 0}</h3>
          <p>Pending</p>
        </div>
        <div className="stat-box">
          <h3>{notificationStats.high_priority_count || 0}</h3>
          <p>High Priority</p>
        </div>
        <div className="stat-box">
          <h3>{notificationStats.today_count || 0}</h3>
          <p>Today</p>
        </div>
      </div>

      {/* Emergency Notifications from Officers */}
      <div className="emergency-notifications-section">
        <h3>Emergency Officer Notifications</h3>
        {emergencyNotifications.length === 0 ? (
          <div className="empty-message">No emergency notifications received yet.</div>
        ) : (
          <div className="emergency-notifications-grid">
            {emergencyNotifications.map(notification => (
              <div key={notification.id} className={`emergency-notification-card ${notification.priority.toLowerCase()}`}>
                <div className="notification-header">
                  <div className="notification-title-row">
                    <h4>{notification.title}</h4>
                    <span className={`priority-badge ${notification.priority.toLowerCase()}`}>
                      {notification.priority}
                    </span>
                  </div>
                  <div className="notification-meta">
                    <p><strong>Officer:</strong> {notification.officer_name} ({notification.department})</p>
                    <p><strong>Location:</strong> {notification.location}</p>
                    <p><strong>Time:</strong> {new Date(notification.created_at).toLocaleString()}</p>
                  </div>
                </div>
                
                <div className="notification-description">
                  <p>{notification.description}</p>
                </div>

                <div className="notification-status-row">
                  <span className={`status-badge ${notification.status.toLowerCase().replace(' ', '-')}`}>
                    {notification.status}
                  </span>
                  
                  <div className="notification-actions">
                    {notification.status === 'Pending' && (
                      <button 
                        className="acknowledge-btn"
                        onClick={() => acknowledgeNotification(notification.id)}
                      >
                        <CheckCircle size={16} />
                        Acknowledge
                      </button>
                    )}
                    
                    <select
                      value={notification.status}
                      onChange={(e) => updateNotificationStatus(notification.id, e.target.value)}
                      className="status-select"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Acknowledged">Acknowledged</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                {notification.acknowledged_at && (
                  <div className="acknowledged-info">
                    <small>Acknowledged: {new Date(notification.acknowledged_at).toLocaleString()}</small>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderResources = () => (
    <div className="resources-content">
      <div className="section-header">
        <h2>Resource Management</h2>
        <div className="header-actions">
          <button className="primary-btn" onClick={() => document.getElementById('add-resource-modal').style.display = 'flex'}>
            <Plus size={20} />
            Add Resource
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="resources-grid">
        {loading ? (
          <div className="loading-message">Loading resources...</div>
        ) : resources.length === 0 ? (
          <div className="empty-message">No resources found. Add your first resource!</div>
        ) : (
          resources.map(resource => (
            <div key={resource.id} className="resource-card">
              {editingResource === resource.id ? (
                <div className="edit-resource-form">
                  <div className="resource-header">
                    <h4>Edit Resource</h4>
                    <div className="resource-actions">
                      <button 
                        className="save-btn"
                        onClick={() => updateResource(resource.id)}
                        disabled={loading}
                      >
                        <Save size={16} />
                      </button>
                      <button 
                        className="cancel-btn"
                        onClick={cancelEdit}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  
                  <input
                    type="text"
                    placeholder="Resource Name"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                  />
                  
                  <input
                    type="number"
                    placeholder="Quantity"
                    min="0"
                    value={editFormData.quantity}
                    onChange={(e) => setEditFormData({...editFormData, quantity: e.target.value})}
                  />
                  
                  <select
                    value={editFormData.type}
                    onChange={(e) => setEditFormData({...editFormData, type: e.target.value})}
                  >
                    {resourceTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                  
                  <select
                    value={editFormData.location}
                    onChange={(e) => setEditFormData({...editFormData, location: e.target.value})}
                  >
                    {puneAreas.map(area => (
                      <option key={area} value={area}>{area}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div className="resource-header">
                    <h4>{resource.name}</h4>
                    <div className="resource-actions">
                      <span className={`status-badge ${resource.status.toLowerCase().replace(' ', '-')}`}>
                        {resource.status}
                      </span>
                      <button 
                        className="edit-btn"
                        onClick={() => startEditResource(resource)}
                        disabled={loading}
                      >
                        <Edit3 size={16} />
                      </button>
                      <button 
                        className="delete-btn"
                        onClick={() => deleteResource(resource.id)}
                        disabled={loading}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <p><strong>Type:</strong> {resource.type}</p>
                  <p><strong>Quantity:</strong> {resource.quantity}</p>
                  <p><strong>Location:</strong> {resource.location}</p>
                  <p><strong>Added by:</strong> {resource.coordinators?.name || 'Unknown'}</p>
                  <p><strong>Created:</strong> {new Date(resource.created_at).toLocaleDateString()}</p>
                  {resource.updated_at !== resource.created_at && (
                    <p><strong>Updated:</strong> {new Date(resource.updated_at).toLocaleDateString()}</p>
                  )}
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add Resource Modal */}
      <div id="add-resource-modal" className="modal">
        <div className="modal-content">
          <h3>Add New Resource</h3>
          {error && <div className="error-message">{error}</div>}
          
          <input
            type="text"
            placeholder="Resource Name"
            value={newResource.name}
            onChange={(e) => setNewResource({...newResource, name: e.target.value})}
          />
          
          <input
            type="number"
            placeholder="Quantity"
            min="0"
            value={newResource.quantity}
            onChange={(e) => setNewResource({...newResource, quantity: e.target.value})}
          />
          
          <select
            value={newResource.type}
            onChange={(e) => setNewResource({...newResource, type: e.target.value})}
          >
            {resourceTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          
          <select
            value={newResource.location}
            onChange={(e) => setNewResource({...newResource, location: e.target.value})}
          >
            <option value="">Select Location</option>
            {puneAreas.map(area => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
          
          <div className="modal-actions">
            <button 
              className="primary-btn" 
              onClick={addResource}
              disabled={loading}
            >
              {loading ? 'Adding...' : 'Add Resource'}
            </button>
            <button 
              className="secondary-btn" 
              onClick={() => {
                document.getElementById('add-resource-modal').style.display = 'none';
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderVolunteers = () => (
    <div className="volunteers-content">
      <div className="section-header">
        <h2>Volunteer Management</h2>
        <div className="header-actions">
          <select className="area-filter">
            <option value="">All Areas</option>
            {puneAreas.map(area => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
        </div>
      </div>
      
      <div className="volunteers-grid">
        {loading ? (
          <div className="loading-message">Loading volunteers...</div>
        ) : volunteers.length === 0 ? (
          <div className="empty-message">No volunteers registered yet.</div>
        ) : (
          volunteers.map(volunteer => (
            <div key={volunteer.id} className="volunteer-card">
              <div className="volunteer-header">
                <h4>{volunteer.name}</h4>
                <div className="volunteer-actions">
                  <span className={`status-badge ${volunteer.status.toLowerCase()}`}>
                    {volunteer.status}
                  </span>
                  <span className={`availability-badge ${volunteer.is_available_today ? 'available' : 'unavailable'}`}>
                    {volunteer.is_available_today ? '✓ Available' : '✗ Not Available'}
                  </span>
                </div>
              </div>
              
              <div className="volunteer-info">
                <p><MapPin size={16} /> {volunteer.location}</p>
                <p><Phone size={16} /> {volunteer.phone}</p>
                <p><Clock size={16} /> {volunteer.available_from} - {volunteer.available_to}</p>
                <p><Calendar size={16} /> Age: {volunteer.age} | Experience: {volunteer.experience_years} years</p>
                
                <div className="skills">
                  <strong>Skills:</strong>
                  <div className="skills-tags">
                    {volunteer.skills && Array.isArray(volunteer.skills) ? 
                      volunteer.skills.map(skill => (
                        <span key={skill} className="skill-tag">{skill}</span>
                      )) : 
                      <span className="no-skills">No skills listed</span>
                    }
                  </div>
                </div>

                {volunteer.current_assignment && (
                  <div className="current-assignment">
                    <strong>Current Assignment:</strong>
                    <p>{volunteer.current_assignment} at {volunteer.assignment_location}</p>
                    <span className={`priority-badge ${volunteer.assignment_priority?.toLowerCase()}`}>
                      {volunteer.assignment_priority} Priority
                    </span>
                  </div>
                )}
                
                <div className="volunteer-card-actions">
                  <button 
                    className="assign-btn"
                    onClick={() => {
                      setSelectedVolunteer(volunteer);
                      setAssignmentModal(true);
                    }}
                    disabled={volunteer.status === 'Assigned' || !volunteer.is_available_today}
                  >
                    <Send size={16} />
                    {volunteer.status === 'Assigned' ? 'Already Assigned' : 'Assign Work'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Assignment Modal */}
      {assignmentModal && (
        <div className="modal" style={{display: 'flex'}}>
          <div className="modal-content">
            <h3>Assign Work to {selectedVolunteer?.name}</h3>
            {error && <div className="error-message">{error}</div>}
            
            <input
              type="text"
              placeholder="Assignment Title"
              value={newAssignment.title}
              onChange={(e) => setNewAssignment({...newAssignment, title: e.target.value})}
            />
            
            <textarea
              placeholder="Assignment Description"
              rows="4"
              value={newAssignment.description}
              onChange={(e) => setNewAssignment({...newAssignment, description: e.target.value})}
            />
            
            <select
              value={newAssignment.location}
              onChange={(e) => setNewAssignment({...newAssignment, location: e.target.value})}
            >
              <option value="">Select Location</option>
              {puneAreas.map(area => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
            
            <input
              type="datetime-local"
              placeholder="Due Date"
              value={newAssignment.due_date}
              onChange={(e) => setNewAssignment({...newAssignment, due_date: e.target.value})}
            />
            
            <select
              value={newAssignment.priority}
              onChange={(e) => setNewAssignment({...newAssignment, priority: e.target.value})}
            >
              <option value="Low">Low Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="High">High Priority</option>
            </select>
            
            <div className="modal-actions">
              <button 
                className="primary-btn" 
                onClick={assignWorkToVolunteer}
                disabled={loading}
              >
                {loading ? 'Assigning...' : 'Assign Work'}
              </button>
              <button 
                className="secondary-btn" 
                onClick={() => {
                  setAssignmentModal(false);
                  setSelectedVolunteer(null);
                  setError('');
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderContent = () => {
    switch(activeTab) {
      case 'resources': return renderResources();
      case 'volunteers': return renderVolunteers();
      case 'notifications': return renderNotifications();
      default: return renderOverview();
    }
  };

  return (
    <div className="coordinator-dashboard">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="logo-section">
            <Shield size={32} />
            <h2>RescueConnect</h2>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={20} />
            Overview
          </button>
          <button 
            className={`nav-item ${activeTab === 'resources' ? 'active' : ''}`}
            onClick={() => setActiveTab('resources')}
          >
            <Package size={20} />
            Resources
          </button>
          <button 
            className={`nav-item ${activeTab === 'volunteers' ? 'active' : ''}`}
            onClick={() => setActiveTab('volunteers')}
          >
            <Users size={20} />
            Volunteers
          </button>
          <button 
            className={`nav-item ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <Bell size={20} />
            Emergency Alerts
            {notificationStats.pending_count > 0 && (
              <span className="nav-badge">{notificationStats.pending_count}</span>
            )}
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="nav-item" onClick={onLogout}>
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-dashboard">
        <header className="dashboard-header">
          <h1>Coordinator Dashboard</h1>
          <div className="header-actions">
            <button className="notification-btn" onClick={() => setActiveTab('notifications')}>
              <Bell size={20} />
              <span className="notification-badge">{notificationStats.pending_count || 0}</span>
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default CoordinatorDashboard;