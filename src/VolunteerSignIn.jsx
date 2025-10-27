import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import './VolunteerSignIn.css';

// Accept the onLoginSuccess prop
const VolunteerSignIn = ({ onBack, onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    skills: '',
    availability: 'flexible',
    experience: '',
    location: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const puneAreas = [
    'Shivajinagar', 'Kothrud', 'Baner', 'Hadapsar', 'Pune Camp', 'Deccan', 
    'Aundh', 'Viman Nagar', 'Sinhagad Road', 'Karve Road', 'FC Road', 
    'JM Road', 'Koregaon Park', 'Camp', 'Katraj', 'Warje'
  ];

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        // Handle login
        const { data, error } = await supabase
          .from('volunteers')
          .select('*')
          .eq('email', formData.email)
          .eq('password', formData.password)
          .single();

        if (error || !data) {
          setError('Invalid email or password');
        } else {
          // --- MODIFICATION ---
          // Instead of an alert, call the onLoginSuccess function
          // This will trigger the redirect to the volunteer dashboard
          if (onLoginSuccess) {
            onLoginSuccess(data);
          }
          // --- END MODIFICATION ---
        }
      } else {
        // Handle registration
        if (!formData.name || !formData.email || !formData.password || !formData.phone || 
            !formData.skills || !formData.availability || !formData.location) {
          setError('Please fill all required fields');
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from('volunteers')
          .insert([
            {
              name: formData.name,
              email: formData.email,
              password: formData.password,
              phone: formData.phone,
              skills: formData.skills.split(',').map(skill => skill.trim()),
              availability: formData.availability,
              experience: formData.experience || 'No prior experience',
              location: formData.location,
              status: 'Available',
              is_available_today: true,
              available_from: '09:00',
              available_to: '18:00',
              age: 25,
              experience_years: 1
            }
          ])
          .select()
          .single(); // Use .single() to get the new user object back

        if (error) {
          setError('Registration failed: ' + error.message);
        } else {
          alert('Registration successful! Please log in to access your dashboard.');
          // --- MODIFICATION ---
          // After registration, automatically log the user in
          // and redirect them to the dashboard
          if (onLoginSuccess) {
            onLoginSuccess(data);
          }
          // --- END MODIFICATION ---
        }
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="volunteer-signin-container">
      <button className="back-btn" onClick={onBack}>← Back</button>
      
      <div className="volunteer-signin-card">
        <div className="signin-header">
          <div className="signin-icon">👥</div>
          <h2>{isLogin ? 'Volunteer Login' : 'Volunteer Registration'}</h2>
          <p>{isLogin ? 'Access your volunteer dashboard' : 'Join our disaster response team'}</p>
        </div>
        
        <div className="toggle-buttons">
          <button 
            className={isLogin ? 'active' : ''}
            onClick={() => setIsLogin(true)}
          >
            Login
          </button>
          <button 
            className={!isLogin ? 'active' : ''}
            onClick={() => setIsLogin(false)}
          >
            Create Account
          </button>
        </div>

        <form className="volunteer-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="input-group">
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>
          )}

          <div className="input-group">
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="input-group">
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleInputChange}
              required
            />
          </div>

          {!isLogin && (
            <>
              <div className="input-group">
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  value={formData.phone}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="input-group">
                <select
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Your Area</option>
                  {puneAreas.map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <textarea
                  name="skills"
                  placeholder="Skills & Expertise (e.g., Medical, Driving)"
                  value={formData.skills}
                  onChange={handleInputChange}
                  rows="3"
                  required
                />
              </div>

              <div className="input-group">
                <select
                  name="availability"
                  value={formData.availability}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Availability</option>
                  <option value="weekdays_morning">Weekdays - Morning</option>
                  <option value="weekdays_afternoon">Weekdays - Afternoon</option>
                  <option value="weekdays_evening">Weekdays - Evening</option>
                  <option value="weekends_morning">Weekends - Morning</option>
                  <option value="weekends_afternoon">Weekends - Afternoon</option>
                  <option value="weekends_evening">Weekends - Evening</option>
                  <option value="flexible">Flexible - Any time</option>
                  <option value="emergency_only">Emergency situations only</option>
                </select>
              </div>

              <div className="input-group">
                <textarea
                  name="experience"
                  placeholder="Previous Experience (Optional)"
                  value={formData.experience}
                  onChange={handleInputChange}
                  rows="3"
                />
              </div>
            </>
          )}

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="signin-btn" disabled={loading}>
            {loading ? (isLogin ? 'Logging in...' : 'Creating Account...') : (isLogin ? 'Login' : 'Create Account')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default VolunteerSignIn;