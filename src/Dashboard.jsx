import React, { useState, useEffect } from 'react';
import { Shield, Users, AlertTriangle } from 'lucide-react';
import Login_co from './Login_co';
import CoordinatorDashboard from './CoordinatorDashboard';
import VolunteerSignIn from './VolunteerSignIn';
import EmergencyNotification from './EmergencyNotification';
// Import the new VolunteerDashboard component
import VolunteerDashboard from './VolunteerDashboard';
import './Dashboard.css';

const Dashboard = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // Add state for volunteer login
  const [volunteerLoggedIn, setVolunteerLoggedIn] = useState(false);
  const [currentVolunteer, setCurrentVolunteer] = useState(null);

  // Check local storage for logged-in volunteer on initial load
  useEffect(() => {
    const storedVolunteer = localStorage.getItem('currentVolunteer');
    if (storedVolunteer) {
      setCurrentVolunteer(JSON.parse(storedVolunteer));
      setVolunteerLoggedIn(true);
      setCurrentPage('volunteer-dashboard');
    }
  }, []);

  const handleCardClick = (role) => {
    if (role === 'coordinator') {
      setCurrentPage('coordinator-login');
    } else if (role === 'volunteer') {
      setCurrentPage('volunteer-signin');
    } else if (role === 'emergency') {
      setCurrentPage('emergency-notification');
    }
  };

  const handleBack = () => {
    setCurrentPage('dashboard');
    setIsLoggedIn(false);
    // Also handle volunteer logout
    setVolunteerLoggedIn(false);
    setCurrentVolunteer(null);
    localStorage.removeItem('currentVolunteer');
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    setCurrentPage('coordinator-dashboard');
  };

  // Add a handler for successful volunteer login
  const handleVolunteerLoginSuccess = (volunteerData) => {
    setCurrentVolunteer(volunteerData);
    setVolunteerLoggedIn(true);
    setCurrentPage('volunteer-dashboard');
    // Store volunteer data in local storage for session persistence
    localStorage.setItem('currentVolunteer', JSON.stringify(volunteerData));
  };

  // Routing Logic
  if (currentPage === 'coordinator-login' && !isLoggedIn) {
    return <Login_co onBack={handleBack} onLoginSuccess={handleLoginSuccess} />;
  }

  if (currentPage === 'coordinator-dashboard' && isLoggedIn) {
    return <CoordinatorDashboard onLogout={handleBack} />;
  }

  // Pass the new handler to VolunteerSignIn
  if (currentPage === 'volunteer-signin') {
    return <VolunteerSignIn onBack={handleBack} onLoginSuccess={handleVolunteerLoginSuccess} />;
  }
  
  // Add route for the new volunteer dashboard
  if (currentPage === 'volunteer-dashboard' && volunteerLoggedIn) {
    return <VolunteerDashboard volunteer={currentVolunteer} onLogout={handleBack} />;
  }

  if (currentPage === 'emergency-notification') {
    return <EmergencyNotification onBack={handleBack} />;
  }

  // Main Dashboard
  return (
    <div className="dashboard-container">
      {/* Header with Logo and Title */}
      <header className="header">
        <div className="logo-section">
          <div className="logo">🚨</div>
          <h1 className="title">RescueConnect</h1>
        </div>
      </header>

      {/* Main Content with Cards */}
      <main className="main-content">
        <div className="cards-container">
          <div className="card" onClick={() => handleCardClick('coordinator')}>
            <div className="card-icon">🛡️</div>
            <h3>Coordinator</h3>
            <p>Manage disaster response operations and coordinate resources</p>
          </div>

          <div className="card" onClick={() => handleCardClick('volunteer')}>
            <div className="card-icon">👥</div>
            <h3>Volunteer</h3>
            <p>Register as volunteer and assist in field operations</p>
          </div>

          <div className="card" onClick={() => handleCardClick('emergency')}>
            <div className="card-icon">🚨</div>
            <h3>Emergency Officer</h3>
            <p>Send disaster notifications to coordination center</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;