import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './Home.css';

const Home = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [featuredMovies, setFeaturedMovies] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedMovies();
    fetchTrendingMovies();
  }, []);

  const fetchFeaturedMovies = async () => {
    try {
      // Fetch some popular movies for featured section
      const response = await axios.get('http://localhost:5000/api/movies/search?title=avengers');
      if (response.data.Search) {
        setFeaturedMovies(response.data.Search.slice(0, 6));
      }
    } catch (err) {
      console.error('Error fetching featured movies:', err);
    }
  };

  const fetchTrendingMovies = async () => {
    try {
      // Fetch trending movies
      const response = await axios.get('http://localhost:5000/api/movies/search?title=marvel');
      if (response.data.Search) {
        setTrendingMovies(response.data.Search.slice(0, 8));
      }
    } catch (err) {
      console.error('Error fetching trending movies:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMovieClick = (movieId) => {
    navigate(`/movie/${movieId}`);
  };

  if (loading) {
    return (
      <div className="home-container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="home-container">
      <div className="hero-section">
        <h1>Welcome to MovieReview</h1>
        <p>Discover, rate, and review your favorite movies</p>
        {user ? (
          <div className="user-welcome">
            <h2>Welcome back, {user.name}!</h2>
            <div className="hero-buttons">
              <button onClick={() => navigate('/movies')} className="btn-primary">
                Search Movies
              </button>
              <button onClick={() => navigate('/profile')} className="btn-secondary">
                My Profile
              </button>
            </div>
          </div>
        ) : (
          <div className="hero-buttons">
            <button onClick={() => navigate('/register')} className="btn-primary">
              Get Started
            </button>
            <button onClick={() => navigate('/login')} className="btn-secondary">
              Login
            </button>
          </div>
        )}
      </div>

      <section className="featured-section">
        <h2>Featured Movies</h2>
        <div className="movie-grid">
          {featuredMovies.map((movie) => (
            <div
              key={movie.imdbID}
              className="movie-card"
              onClick={() => handleMovieClick(movie.imdbID)}
            >
              <img src={movie.Poster} alt={movie.Title} />
              <div className="movie-info">
                <h3>{movie.Title}</h3>
                <p>{movie.Year}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="trending-section">
        <h2>Trending Now</h2>
        <div className="movie-grid">
          {trendingMovies.map((movie) => (
            <div
              key={movie.imdbID}
              className="movie-card"
              onClick={() => handleMovieClick(movie.imdbID)}
            >
              <img src={movie.Poster} alt={movie.Title} />
              <div className="movie-info">
                <h3>{movie.Title}</h3>
                <p>{movie.Year}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-section">
        <h2>Ready to Start Reviewing?</h2>
        <p>Join thousands of movie enthusiasts sharing their thoughts</p>
        <button onClick={() => navigate('/movies')} className="btn-primary">
          Explore Movies
        </button>
      </section>
    </div>
  );
};

export default Home;
