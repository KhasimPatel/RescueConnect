import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import './Login_co.css';

const Login_co = ({ onBack, onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // SQL: SELECT * FROM coordinators WHERE name = ? AND password = ?
      const { data, error } = await supabase
        .from('coordinators')
        .select('*')
        .eq('name', formData.name)
        .eq('password', formData.password)
        .single();

      if (error || !data) {
        setError('Invalid name or password');
      } else {
        console.log('Login successful:', data);
        alert('Login Successful! Welcome ' + data.name);
        // Call the onLoginSuccess function to redirect
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    }

    setLoading(false);
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <button className="back-btn" onClick={onBack}>← Back</button>
        
        <div className="login-header">
          <div className="login-icon">👨‍💼</div>
          <h2>Coordinator Login</h2>
          <p>Access the disaster management system</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <input
              type="text"
              name="name"
              placeholder="Enter your name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <input
              type="password"
              name="password"
              placeholder="Enter password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login_co;