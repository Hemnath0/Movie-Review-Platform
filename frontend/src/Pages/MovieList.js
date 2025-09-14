import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './MovieList.css';

const MovieList = () => {
  const { user, getAuthHeaders } = useContext(AuthContext);
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    year: '',
    genre: '',
    minRating: ''
  });
  const [watchlist, setWatchlist] = useState([]);

  useEffect(() => {
    if (user) {
      fetchWatchlist();
    }
  }, [user]);

  const fetchMovies = async (searchQuery = '') => {
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:5000/api/movies/search?title=${searchQuery || 'movie'}`
      );
      if (response.data.Search) {
        setMovies(response.data.Search);
      }
    } catch (err) {
      console.error('Error fetching movies:', err);
    } finally {
      setLoading(false);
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
    }
  };

  const addToWatchlist = async (movie) => {
    if (!user) {
      alert('Please login to add movies to watchlist');
      return;
    }

    try {
      await axios.post(
        `http://localhost:5000/api/users/${user.id}/watchlist`,
        {
          movieId: movie.imdbID,
          title: movie.Title,
          poster: movie.Poster,
          year: movie.Year
        },
        { headers: getAuthHeaders() }
      );
      setWatchlist([...watchlist, {
        movieId: movie.imdbID,
        title: movie.Title,
        poster: movie.Poster,
        year: movie.Year
      }]);
    } catch (err) {
      if (err.response?.status === 400) {
        alert('Movie already in watchlist');
      } else {
        console.error('Error adding to watchlist:', err);
      }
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

  const isInWatchlist = (movieId) => {
    return watchlist.some(movie => movie.movieId === movieId);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchMovies(searchTerm);
  };

  const handleMovieClick = (movieId) => {
    navigate(`/movie/${movieId}`);
  };

  const filteredMovies = movies.filter(movie => {
    if (filters.year && movie.Year !== filters.year) return false;
    if (filters.genre && movie.Genre && !movie.Genre.includes(filters.genre)) return false;
    return true;
  });

  useEffect(() => {
    fetchMovies();
  }, []);

  return (
    <div className="movie-list-container">
      <div className="search-section">
        <h1>Discover Movies</h1>
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-group">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for movies..."
              className="search-input"
            />
            <button type="submit" className="search-btn">
              Search
            </button>
          </div>
        </form>

        <div className="filters">
          <div className="filter-group">
            <label>Year:</label>
            <select
              value={filters.year}
              onChange={(e) => setFilters({...filters, year: e.target.value})}
              className="filter-select"
            >
              <option value="">All Years</option>
              {Array.from({length: 30}, (_, i) => new Date().getFullYear() - i).map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Genre:</label>
            <select
              value={filters.genre}
              onChange={(e) => setFilters({...filters, genre: e.target.value})}
              className="filter-select"
            >
              <option value="">All Genres</option>
              <option value="Action">Action</option>
              <option value="Adventure">Adventure</option>
              <option value="Animation">Animation</option>
              <option value="Biography">Biography</option>
              <option value="Comedy">Comedy</option>
              <option value="Crime">Crime</option>
              <option value="Documentary">Documentary</option>
              <option value="Drama">Drama</option>
              <option value="Family">Family</option>
              <option value="Fantasy">Fantasy</option>
              <option value="Film-Noir">Film-Noir</option>
              <option value="History">History</option>
              <option value="Horror">Horror</option>
              <option value="Music">Music</option>
              <option value="Musical">Musical</option>
              <option value="Mystery">Mystery</option>
              <option value="Romance">Romance</option>
              <option value="Sci-Fi">Sci-Fi</option>
              <option value="Sport">Sport</option>
              <option value="Thriller">Thriller</option>
              <option value="War">War</option>
              <option value="Western">Western</option>
            </select>
          </div>

          <button 
            onClick={() => setFilters({year: '', genre: '', minRating: ''})}
            className="clear-filters-btn"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <div className="movies-section">
        {loading ? (
          <div className="loading">Loading movies...</div>
        ) : (
          <>
            <div className="results-header">
              <h2>
                {searchTerm ? `Results for "${searchTerm}"` : 'Popular Movies'}
                <span className="results-count">({filteredMovies.length} movies)</span>
              </h2>
            </div>

            <div className="movies-grid">
              {filteredMovies.map((movie) => (
                <div key={movie.imdbID} className="movie-card">
                  <div className="movie-poster" onClick={() => handleMovieClick(movie.imdbID)}>
                    <img src={movie.Poster} alt={movie.Title} />
                    <div className="movie-overlay">
                      <span className="movie-year">{movie.Year}</span>
                    </div>
                  </div>
                  
                  <div className="movie-info">
                    <h3 
                      className="movie-title"
                      onClick={() => handleMovieClick(movie.imdbID)}
                    >
                      {movie.Title}
                    </h3>
                    <p className="movie-type">{movie.Type}</p>
                    
                    <div className="movie-actions">
                      <button
                        onClick={() => handleMovieClick(movie.imdbID)}
                        className="view-btn"
                      >
                        View Details
                      </button>
                      
                      {user && (
                        <button
                          onClick={() => 
                            isInWatchlist(movie.imdbID) 
                              ? removeFromWatchlist(movie.imdbID)
                              : addToWatchlist(movie)
                          }
                          className={`watchlist-btn ${isInWatchlist(movie.imdbID) ? 'in-watchlist' : ''}`}
                        >
                          {isInWatchlist(movie.imdbID) ? '✓ In Watchlist' : '+ Add to Watchlist'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredMovies.length === 0 && !loading && (
              <div className="no-results">
                <h3>No movies found</h3>
                <p>Try adjusting your search terms or filters</p>
                <button onClick={() => {
                  setSearchTerm('');
                  setFilters({year: '', genre: '', minRating: ''});
                  fetchMovies();
                }} className="btn-primary">
                  Show All Movies
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MovieList;
