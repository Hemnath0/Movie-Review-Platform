import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './Register.css'

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleRegister = async () => {
    // Basic frontend validation
    if (!name.trim() || !email.trim() || !password.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/users/register', { name, email, password });
      toast.success('Registration successful! You can now login.');
      // Clear form after successful registration
      setName('');
      setEmail('');
      setPassword('');
      // Redirect to login page after successful registration
      navigate('/login');
    } catch (err) {
      // Handle validation errors
      if (err.response?.data?.errors) {
        const errorMessages = err.response.data.errors.map(error => error.msg).join(', ');
        toast.error(errorMessages);
      } else {
        // Handle other errors (like duplicate email)
        toast.error(err.response?.data?.message || 'Error registering');
      }
    }
  };

  return (
    <div className="register-container">
      <div className="register-form">
        <h1>Register</h1>
        <input 
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className='register-btn' onClick={handleRegister}>Register</button>
        <p style={{ textAlign: 'center', marginTop: '15px' }}>
          Already have an account? <a href="/login" style={{ color: '#007bff', textDecoration: 'none' }}>Login here</a>
        </p>
      </div>
    </div>
  );
};

export default Register;
