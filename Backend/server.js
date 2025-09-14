const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const axios = require('axios');
const cors = require('cors');
const authMiddleware = require('./middleware/authMiddleware');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// MongoDB Connection
mongoose
  .connect(process.env.MONGODB_SECRET_URL)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));


// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  profilePicture: { type: String, default: '' },
  joinDate: { type: Date, default: Date.now },
  reviews: [
    {
      movieId: { type: String, required: true },
      title: { type: String, required: true },
      rating: { type: Number, required: true },
      review: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
    },
  ],
  watchlist: [
    {
      movieId: { type: String, required: true },
      title: { type: String, required: true },
      poster: { type: String, required: true },
      year: { type: String, required: true },
      dateAdded: { type: Date, default: Date.now },
    },
  ],
});

const User = mongoose.model('User', userSchema);
// mongodb+srv://Hemnath:Hemnathgowri@cluster0.5nsrs.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
// ---------------- Movie Routes ----------------

// Route to Search Movies (OMDb API)
app.get('/api/movies/search', async (req, res) => {
  const { title } = req.query;
  try {
    const response = await axios.get(`${process.env.OMDB_API_URL}&s=${title}`);
    res.json(response.data);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching movies' });
  }
});

// Route to Get All Movies (with pagination and filtering)
app.get('/api/movies', async (req, res) => {
  try {
    const { page = 1, limit = 10, genre, year, rating } = req.query;
    const skip = (page - 1) * limit;
    
    // For now, return popular movies from OMDb API
    // In a real app, you'd store movies in your database
    const response = await axios.get(`${process.env.OMDB_API_URL}&s=movie&page=${page}`);
    res.json({
      movies: response.data.Search || [],
      totalPages: Math.ceil((response.data.totalResults || 0) / limit),
      currentPage: parseInt(page),
      totalResults: response.data.totalResults || 0
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching movies' });
  }
});

// Route to Get Movie Details (OMDb API)
app.get('/api/movies/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const response = await axios.get(`${process.env.OMDB_API_URL}&i=${id}`);
    res.json(response.data);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching movie details' });
  }
});

// Route to Add New Movie (Admin only)
app.post('/api/movies', authMiddleware, async (req, res) => {
  try {
    const { title, year, imdbID, poster, genre, director, cast, synopsis } = req.body;
    
    // In a real app, you'd store this in your database
    // For now, we'll just return success
    res.status(201).json({
      message: 'Movie added successfully',
      movie: {
        title,
        year,
        imdbID,
        poster,
        genre,
        director,
        cast,
        synopsis,
        averageRating: 0,
        totalReviews: 0,
        createdAt: new Date()
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Error adding movie' });
  }
});

// ---------------- Authentication Routes ----------------

// Register Route
app.post(
  '/api/users/register',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password } = req.body;

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new User({ name, email, password: hashedPassword });
      await newUser.save();
      res.json({ message: 'User registered successfully' });
    } catch (err) {
      console.error('Registration error:', err);
      if (err.code === 11000 || err.codeName === 'DuplicateKey') {
        res.status(400).json({ message: 'Email already exists' });
      } else if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map(e => e.message);
        res.status(400).json({ message: 'Validation error', errors });
      } else {
        res.status(500).json({ message: 'Server error', error: err.message });
      }
    }
  }
);

// Login Route
app.post(
  '/api/users/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;

    try {
      const user = await User.findOne({ email });
      if (!user) return res.status(400).json({ message: 'Invalid credentials' });

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

      const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, {
        expiresIn: '1h',
      });

      res.json({ token, user: { id: user._id, name: user.name } });
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// Route to Get Current User
app.get('/api/users/me', authMiddleware, (req, res) => {
  res.json({ id: req.user.id, name: req.user.name });
});

// ---------------- Review Routes ----------------

// Route to handle adding reviews
app.post('/api/movies/:id/review', authMiddleware, async (req, res) => {
  const { id } = req.params; // Movie ID from URL
  const { rating, review, title } = req.body; // Rating and review from the request body

  if (!rating || !review) {
    return res.status(400).json({ message: 'Rating and review are required' });
  }

  try {
    // Find the user in the database
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    // Push the new review to the user's reviews array
    user.reviews.push({
      movieId: id,
      title, // Movie title from request body
      rating,
      review,
    });

    await user.save(); // Save the user with the new review
    res.json({ message: 'Review added successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to get reviews for a movie
app.get('/api/movies/:id/reviews', async (req, res) => {
  const { id } = req.params; // Movie ID from URL

  try {
    const users = await User.find({ 'reviews.movieId': id });
    const reviews = users.flatMap((user) =>
      user.reviews
        .filter((review) => review.movieId === id)
        .map((review) => ({
          id: review._id,
          userId: user._id,
          user: user.name,
          rating: review.rating,
          review: review.review,
          timestamp: review.timestamp,
        }))
    );
    
    // Calculate average rating
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = reviews.length > 0 ? (totalRating / reviews.length).toFixed(1) : 0;
    
    res.json({ reviews, averageRating, totalReviews: reviews.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to update a review
app.put('/api/reviews/:reviewId', authMiddleware, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, review } = req.body;

    if (!rating || !review) {
      return res.status(400).json({ message: 'Rating and review are required' });
    }

    const user = await User.findOne({ 'reviews._id': reviewId });
    if (!user) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user owns this review
    const reviewIndex = user.reviews.findIndex(r => r._id.toString() === reviewId);
    if (reviewIndex === -1) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user is updating their own review
    if (user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this review' });
    }

    // Update the review
    user.reviews[reviewIndex].rating = rating;
    user.reviews[reviewIndex].review = review;
    user.reviews[reviewIndex].timestamp = new Date();

    await user.save();
    res.json({ message: 'Review updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to delete a review
app.delete('/api/reviews/:reviewId', authMiddleware, async (req, res) => {
  try {
    const { reviewId } = req.params;

    const user = await User.findOne({ 'reviews._id': reviewId });
    if (!user) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user owns this review
    const reviewIndex = user.reviews.findIndex(r => r._id.toString() === reviewId);
    if (reviewIndex === -1) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user is deleting their own review
    if (user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this review' });
    }

    // Remove the review
    user.reviews.splice(reviewIndex, 1);
    await user.save();

    res.json({ message: 'Review deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ---------------- User Profile Routes ----------------

// Get user profile and review history
app.get('/api/users/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
app.put('/api/users/:id', authMiddleware, async (req, res) => {
  try {
    const { name, email, profilePicture } = req.body;
    
    // Check if user is updating their own profile
    if (req.user.id !== req.params.id) {
      return res.status(403).json({ message: 'Not authorized to update this profile' });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (profilePicture !== undefined) updateData.profilePicture = profilePicture;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'Profile updated successfully', user });
  } catch (err) {
    console.error(err);
    if (err.code === 11000) {
      res.status(400).json({ message: 'Email already exists' });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
});


// ---------------- Watchlist Routes ----------------

// Get user's watchlist
app.get('/api/users/:id/watchlist', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('watchlist');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.watchlist);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add movie to watchlist
app.post('/api/users/:id/watchlist', authMiddleware, async (req, res) => {
  try {
    const { movieId, title, poster, year } = req.body;
    
    if (!movieId || !title || !poster || !year) {
      return res.status(400).json({ message: 'Movie details are required' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if movie is already in watchlist
    const existingMovie = user.watchlist.find(movie => movie.movieId === movieId);
    if (existingMovie) {
      return res.status(400).json({ message: 'Movie already in watchlist' });
    }

    user.watchlist.push({ movieId, title, poster, year });
    await user.save();
    
    res.json({ message: 'Movie added to watchlist', watchlist: user.watchlist });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove movie from watchlist
app.delete('/api/users/:id/watchlist/:movieId', authMiddleware, async (req, res) => {
  try {
    const { movieId } = req.params;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.watchlist = user.watchlist.filter(movie => movie.movieId !== movieId);
    await user.save();
    
    res.json({ message: 'Movie removed from watchlist', watchlist: user.watchlist });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// ---------------- Start the Server ----------------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
