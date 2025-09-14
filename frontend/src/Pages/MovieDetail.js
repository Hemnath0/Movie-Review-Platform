import React, { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './MovieDetail.css';

const MovieDetail = () => {
  const { id } = useParams();
  const { user, getAuthHeaders } = useContext(AuthContext);

  const [movie, setMovie] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [reviewEditForm, setReviewEditForm] = useState({
    rating: '',
    review: ''
  });

  // Fetch movie details
  useEffect(() => {
    const fetchMovie = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/movies/${id}`);
        setMovie(res.data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchMovie();
  }, [id]);

  // Fetch reviews
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/movies/${id}/reviews`);
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.averageRating || 0);
        setTotalReviews(res.data.totalReviews || 0);
      } catch (err) {
        console.error(err);
      }
    };

    fetchReviews();
  }, [id]);

  // Check if movie is in watchlist
  useEffect(() => {
    const checkWatchlist = async () => {
      if (user && movie) {
        try {
          const res = await axios.get(
            `http://localhost:5000/api/users/${user.id}/watchlist`,
            { headers: getAuthHeaders() }
          );
          const inWatchlist = res.data.some(item => item.movieId === id);
          setIsInWatchlist(inWatchlist);
        } catch (err) {
          console.error('Error checking watchlist:', err);
        }
      }
    };

    checkWatchlist();
  }, [user, movie, id]);

  // Post review
  const handlePostReview = async () => {
    if (!rating || !review) {
      alert('Please provide both a rating and a review');
      return;
    }

    if (!user) {
      alert('Please login to post a review');
      return;
    }

    try {
      await axios.post(
        `http://localhost:5000/api/movies/${id}/review`,
        { title: movie.Title, rating, review },
        { headers: getAuthHeaders() }
      );
      setReview('');
      setRating(0);
      alert('Review added successfully');
      // Refresh reviews
      const res = await axios.get(`http://localhost:5000/api/movies/${id}/reviews`);
      setReviews(res.data.reviews || []);
      setAverageRating(res.data.averageRating || 0);
      setTotalReviews(res.data.totalReviews || 0);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        alert('Please login to post a review');
      } else {
        alert('Error posting review. Please try again.');
      }
    }
  };

  // Toggle watchlist
  const toggleWatchlist = async () => {
    if (!user) {
      alert('Please login to manage your watchlist');
      return;
    }

    try {
      if (isInWatchlist) {
        await axios.delete(
          `http://localhost:5000/api/users/${user.id}/watchlist/${id}`,
          { headers: getAuthHeaders() }
        );
        setIsInWatchlist(false);
        alert('Removed from watchlist');
      } else {
        await axios.post(
          `http://localhost:5000/api/users/${user.id}/watchlist`,
          {
            movieId: id,
            title: movie.Title,
            poster: movie.Poster,
            year: movie.Year
          },
          { headers: getAuthHeaders() }
        );
        setIsInWatchlist(true);
        alert('Added to watchlist');
      }
    } catch (err) {
      if (err.response?.status === 400) {
        alert('Movie already in watchlist');
      } else {
        console.error('Error managing watchlist:', err);
        alert('Error managing watchlist. Please try again.');
      }
    }
  };

  const handleEditReview = (reviewData) => {
    setEditingReview(reviewData.id);
    setReviewEditForm({
      rating: reviewData.rating,
      review: reviewData.review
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
      // Refresh reviews
      const res = await axios.get(`http://localhost:5000/api/movies/${id}/reviews`);
      setReviews(res.data.reviews || []);
      setAverageRating(res.data.averageRating || 0);
      setTotalReviews(res.data.totalReviews || 0);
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
        // Refresh reviews
        const res = await axios.get(`http://localhost:5000/api/movies/${id}/reviews`);
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.averageRating || 0);
        setTotalReviews(res.data.totalReviews || 0);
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

  return (
    <div className="container">
      {movie ? (
        <div className="movie-details">
          <div className="movie-header">
            <div className="movie-poster">
              <img src={movie.Poster} alt={movie.Title} />
            </div>
            <div className="movie-info">
              <h1>
                {movie.Title} ({movie.Year})
              </h1>
              
              <div className="movie-rating">
                <div className="rating-display">
                  <span className="rating-number">{averageRating}</span>
                  <div className="stars">
                    {'★'.repeat(Math.max(0, Math.floor(averageRating)))}
                    {'☆'.repeat(Math.max(0, 5 - Math.floor(averageRating)))}
                  </div>
                  <span className="rating-count">({totalReviews} reviews)</span>
                </div>
              </div>

              <div className="movie-actions">
                {user && (
                  <button 
                    onClick={toggleWatchlist}
                    className={`watchlist-btn ${isInWatchlist ? 'in-watchlist' : ''}`}
                  >
                    {isInWatchlist ? '✓ In Watchlist' : '+ Add to Watchlist'}
                  </button>
                )}
              </div>

              <div className="movie-meta">
                <p><strong>Director:</strong> {movie.Director}</p>
                <p><strong>Actors:</strong> {movie.Actors}</p>
                <p><strong>Genre:</strong> {movie.Genre}</p>
                <p><strong>Runtime:</strong> {movie.Runtime}</p>
                <p><strong>Rated:</strong> {movie.Rated}</p>
              </div>
            </div>
          </div>
          
          <div className="movie-plot">
            <h3>Plot</h3>
            <p>{movie.Plot}</p>
          </div>
        </div>
      ) : (
        <p>Loading...</p>
      )}

      {/* Write a Review */}
      {user && (
        <div className="review-form">
          <h2>Write a Review</h2>
          <input
            type="number"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            placeholder="Rating (1-5)"
            max="5"
            min="1"
          />
          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="Write your review"
          />
          <button onClick={handlePostReview} className="post-review-btn">Post Review</button>
        </div>
      )}

      {/* Display Reviews */}
      <div className="reviews">
        <h2>Reviews</h2>
        {reviews.map((r, index) => (
          <div key={index} className="review-card">
            <div className="review-card-header">
              <h4>{r.user}</h4>
              {user && user.id === r.userId && (
                <div className="review-card-actions">
                  <button 
                    onClick={() => handleEditReview(r)}
                    className="edit-review-btn"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDeleteReview(r.id)}
                    className="delete-review-btn"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
            
            {editingReview === r.id ? (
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
                    onClick={() => handleUpdateReview(r.id)}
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
                <p>Rating: {r.rating} ★</p>
                <p>{r.review}</p>
                <p className="review-timestamp">
                  {new Date(r.timestamp).toLocaleDateString()}
                </p>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MovieDetail;
