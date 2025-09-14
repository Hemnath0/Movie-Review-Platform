# Movie Review Platform

A modern full-stack movie review platform where users can discover, rate, and review movies while managing their personal watchlist.

## Features

- **Search & Browse** - Find movies by title, genre, or year
- **Rate & Review** - Write detailed reviews and rate movies 1-5 stars
- **Watchlist** - Save movies you want to watch later
- **User Profiles** - Track your review history and preferences
- **Responsive Design** - Works perfectly on all devices
- **Secure Authentication** - JWT-based login system

## Tech Stack

**Frontend:** React, React Router, Axios, CSS3  
**Backend:** Node.js, Express, MongoDB, JWT  
**External API:** OMDb API for movie data

---

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd Movie
```

### 2. Backend Setup

```bash
cd Backend
npm install
```

Create `.env` file in `Backend` folder:

```env
MONGODB_SECRET_URL=mongodb://localhost:27017/movieapp
OMDB_API_URL=http://www.omdbapi.com/?apikey=9eeadb8c
JWT_SECRET=s7vhfkFH26zUXCWCN5imZJzCLUVKAmub
PORT=5000
```

**Get OMDb API Key:**
1. Go to [OMDb API](http://www.omdbapi.com/apikey.aspx)
2. Sign up for free
3. Replace `YOUR_API_KEY` in `.env` file

Start backend:
```bash
npm start
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

### 4. Access the App

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000

---

**MongoDB Atlas (Cloud)**
1. Create account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create cluster
3. Get connection string
4. Update `MONGODB_SECRET_URL` in `.env`

---

## 🎯 How to Use

1. **Register** - Create your account
2. **Search Movies** - Find movies you want to review
3. **Rate & Review** - Share your thoughts and ratings
4. **Add to Watchlist** - Save movies for later
5. **Manage Profile** - View your reviews and watchlist

