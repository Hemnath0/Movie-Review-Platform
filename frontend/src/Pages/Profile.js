import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './Profile.css';

const Profile = () => {
  const { user, getAuthHeaders } = useContext(AuthContext);
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('reviews');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    profilePicture: ''
  });
  const [editingReview, setEditingReview] = useState(null);
  const [reviewEditForm, setReviewEditForm] = useState({
    rating: '',
    review: ''
  });

  useEffect(() => {
    if (user) {
      fetchUserProfile();
      fetchWatchlist();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/users/${user.id}`,
        { headers: getAuthHeaders() }
      );
      setProfile(response.data);
      setEditForm({
        name: response.data.name,
        email: response.data.email,
        profilePicture: response.data.profilePicture || ''
      });
    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  const handleUpdateProfile = async () => {
    // Basic validation
    if (!editForm.name.trim() || !editForm.email.trim()) {
      alert('Name and email are required');
      return;
    }

    if (!editForm.email.includes('@')) {
      alert('Please enter a valid email address');
      return;
    }

    try {
      const response = await axios.put(
        `http://localhost:5000/api/users/${user.id}`,
        editForm,
        { headers: getAuthHeaders() }
      );
      setProfile(response.data.user);
      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (err) {
      console.error('Error updating profile:', err);
      if (err.response?.status === 400) {
        alert(err.response.data.message || 'Invalid data provided');
      } else if (err.response?.status === 403) {
        alert('You are not authorized to update this profile');
      } else {
        alert(err.response?.data?.message || 'Error updating profile');
      }
    }
  };

  const handleEditReview = (review) => {
    setEditingReview(review._id);
    setReviewEditForm({
      rating: review.rating,
      review: review.review
    });
  };

  const handleUpdateReview = async (reviewId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/reviews/${reviewId}`,
        reviewEditForm,
        { headers: getAuthHeaders() }
      );
      setEditingReview(null);
      fetchUserProfile(); // Refresh the profile to show updated review
      alert('Review updated successfully!');
    } catch (err) {
      console.error('Error updating review:', err);
      alert(err.response?.data?.message || 'Error updating review');
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (window.confirm('Are you sure you want to delete this review?')) {
      try {
        await axios.delete(
          `http://localhost:5000/api/reviews/${reviewId}`,
          { headers: getAuthHeaders() }
        );
        fetchUserProfile(); // Refresh the profile to remove deleted review
        alert('Review deleted successfully!');
      } catch (err) {
        console.error('Error deleting review:', err);
        if (err.response?.status === 403) {
          alert('You are not authorized to delete this review');
        } else if (err.response?.status === 404) {
          alert('Review not found');
        } else {
          alert(err.response?.data?.message || 'Error deleting review');
        }
      }
    }
  };

  const fetchWatchlist = async () => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/users/${user.id}/watchlist`,
        { headers: getAuthHeaders() }
      );
      setWatchlist(response.data);
    } catch (err) {
      console.error('Error fetching watchlist:', err);
    } finally {
      setLoading(false);
    }
  };

  const removeFromWatchlist = async (movieId) => {
    try {
      await axios.delete(
        `http://localhost:5000/api/users/${user.id}/watchlist/${movieId}`,
        { headers: getAuthHeaders() }
      );
      setWatchlist(watchlist.filter(movie => movie.movieId !== movieId));
    } catch (err) {
      console.error('Error removing from watchlist:', err);
    }
  };

  const handleMovieClick = (movieId) => {
    navigate(`/movie/${movieId}`);
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-container">
        <div className="error">Error loading profile</div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div className="profile-info">
          <div className="profile-avatar">
            {profile.profilePicture ? (
              <img src={profile.profilePicture} alt="Profile" />
            ) : (
              <div className="avatar-placeholder">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="profile-details">
            {isEditing ? (
              <div className="edit-form">
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  placeholder="Name"
                  className="edit-input"
                />
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                  placeholder="Email"
                  className="edit-input"
                />
                <input
                  type="url"
                  value={editForm.profilePicture}
                  onChange={(e) => setEditForm({...editForm, profilePicture: e.target.value})}
                  placeholder="Profile Picture URL (optional)"
                  className="edit-input"
                />
                <div className="edit-actions">
                  <button onClick={handleUpdateProfile} className="save-btn">
                    Save
                  </button>
                  <button onClick={() => setIsEditing(false)} className="cancel-btn">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1>{profile.name}</h1>
                <p className="profile-email">{profile.email}</p>
                <p className="join-date">
                  Member since {new Date(profile.joinDate).toLocaleDateString()}
                </p>
                <button 
                  onClick={() => setIsEditing(true)} 
                  className="edit-profile-btn"
                >
                  Edit Profile
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="profile-tabs">
        <button
          className={activeTab === 'reviews' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('reviews')}
        >
          My Reviews ({profile.reviews.length})
        </button>
        <button
          className={activeTab === 'watchlist' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('watchlist')}
        >
          Watchlist ({watchlist.length})
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'reviews' && (
          <div className="reviews-section">
            <h2>My Reviews</h2>
            {profile.reviews.length === 0 ? (
              <div className="empty-state">
                <p>You haven't written any reviews yet.</p>
                <button onClick={() => navigate('/search')} className="btn-primary">
                  Find Movies to Review
                </button>
              </div>
            ) : (
              <div className="reviews-list">
                {profile.reviews.map((review, index) => (
                  <div key={index} className="review-item">
                    <div className="review-header">
                      <h3 
                        className="movie-title"
                        onClick={() => handleMovieClick(review.movieId)}
                      >
                        {review.title}
                      </h3>
                      <div className="review-actions">
                        <div className="review-rating">
                          {'★'.repeat(Math.max(0, review.rating))}{'☆'.repeat(Math.max(0, 5 - review.rating))}
                        </div>
                        <div className="review-buttons">
                          <button 
                            onClick={() => handleEditReview(review)}
                            className="edit-review-btn"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteReview(review._id)}
                            className="delete-review-btn"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    {editingReview === review._id ? (
                      <div className="review-edit-form">
                        <div className="edit-rating">
                          <label>Rating:</label>
                          <select
                            value={reviewEditForm.rating}
                            onChange={(e) => setReviewEditForm({...reviewEditForm, rating: parseInt(e.target.value)})}
                            className="rating-select"
                          >
                            <option value="">Select Rating</option>
                            <option value="1">1 ★</option>
                            <option value="2">2 ★</option>
                            <option value="3">3 ★</option>
                            <option value="4">4 ★</option>
                            <option value="5">5 ★</option>
                          </select>
                        </div>
                        <textarea
                          value={reviewEditForm.review}
                          onChange={(e) => setReviewEditForm({...reviewEditForm, review: e.target.value})}
                          placeholder="Write your review"
                          className="review-textarea"
                        />
                        <div className="review-edit-actions">
                          <button 
                            onClick={() => handleUpdateReview(review._id)}
                            className="save-review-btn"
                          >
                            Save
                          </button>
                          <button 
                            onClick={() => setEditingReview(null)}
                            className="cancel-review-btn"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="review-text">{review.review}</p>
                        <p className="review-date">
                          {new Date(review.timestamp).toLocaleDateString()}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'watchlist' && (
          <div className="watchlist-section">
            <h2>My Watchlist</h2>
            {watchlist.length === 0 ? (
              <div className="empty-state">
                <p>Your watchlist is empty.</p>
                <button onClick={() => navigate('/search')} className="btn-primary">
                  Add Movies to Watchlist
                </button>
              </div>
            ) : (
              <div className="watchlist-grid">
                {watchlist.map((movie) => (
                  <div key={movie.movieId} className="watchlist-item">
                    <img 
                      src={movie.poster} 
                      alt={movie.title}
                      onClick={() => handleMovieClick(movie.movieId)}
                    />
                    <div className="movie-details">
                      <h3 
                        className="movie-title"
                        onClick={() => handleMovieClick(movie.movieId)}
                      >
                        {movie.title}
                      </h3>
                      <p>{movie.year}</p>
                      <button 
                        className="remove-btn"
                        onClick={() => removeFromWatchlist(movie.movieId)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default Profile;
