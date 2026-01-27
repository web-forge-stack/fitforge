# FitForge - Complete Mobile Fitness Application 💪

A modern, full-stack mobile fitness application built with React Native (Expo) and Node.js + PostgreSQL. FitForge helps users track workouts, build custom fitness plans, monitor progress, and stay motivated with streaks and AI-powered workout generation.

## 🎯 Features

### ✅ Complete Authentication System
- **Email/Password Registration & Login** with JWT tokens
- **Emergent Google OAuth Integration** for social login
- Secure token management with refresh tokens
- User onboarding flow (age, height, weight, fitness goals)

### ✅ Workout Management
- **Pre-loaded Workout Library**: 6 professional workout programs
  - Beginner Full Body
  - Chest & Triceps
  - Back & Biceps
  - Leg Day Power
  - HIIT Cardio Blast
  - Core Crusher
- **28 Exercises** across all muscle groups with detailed instructions
- Workout filtering by type (strength, cardio, HIIT)
- Detailed workout views with exercise breakdowns

### ✅ Interactive Workout Player
- Step-by-step exercise guidance
- Set and rep tracking
- Built-in rest timer
- Progress indicators
- Automatic workout logging

### ✅ AI Workout Generator
- Powered by OpenAI GPT-5.2 (Emergent Universal Key)
- Personalized workouts based on:
  - Fitness goals (Build Muscle, Lose Weight, Get Stronger, etc.)
  - Available equipment (none, dumbbells, barbell, full gym)
  - Workout duration
  - Fitness level (beginner, intermediate, advanced)

### ✅ Progress Tracking & Analytics
- Weight tracking with visual charts
- Workout history logs
- Calories burned tracking
- Workout frequency analytics

### ✅ Gamification & Motivation
- **Daily Workout Streaks** with fire emoji indicators
- Badge system (7-day, 30-day, 100-day streaks)
- Personalized motivational messages
- Real-time stats dashboard

### ✅ Beautiful Modern UI
- Dark theme optimized for mobile
- Smooth animations
- Bottom tab navigation
- Pull-to-refresh functionality
- Empty states and loading indicators
- Native-feeling interactions

## 🏗️ Tech Stack

### Backend
- **Runtime**: Node.js v20
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Authentication**: JWT + bcryptjs
- **AI Integration**: OpenAI GPT-5.2 via emergentintegrations
- **Python Bridge**: For AI workout generation

### Frontend
- **Framework**: React Native (Expo SDK 54)
- **Routing**: Expo Router (file-based)
- **State Management**: React Context API
- **UI Components**: Custom components with Ionicons
- **Charts**: react-native-gifted-charts
- **Storage**: expo-secure-store
- **HTTP Client**: axios
- **Date Utils**: date-fns

### Database Schema
```sql
- users (auth, profile data)
- workouts (pre-defined & custom workouts)
- exercises (exercise library)
- workout_exercises (junction table)
- workout_logs (completion history)
- weight_logs (weight tracking)
- streaks (gamification data)
```

## 📦 Installation & Setup

### Prerequisites
- Node.js v20+
- PostgreSQL 15+
- Python 3.11+ (for AI features)
- Expo CLI

### Backend Setup
```bash
cd /app/backend

# Install Node.js dependencies
npm install

# Set up PostgreSQL database
sudo -u postgres psql
CREATE DATABASE fitforge_db;
CREATE USER fitforge_user WITH PASSWORD 'fitforge_pass123';
GRANT ALL PRIVILEGES ON DATABASE fitforge_db TO fitforge_user;
\q

# Initialize database schema
psql -U fitforge_user -d fitforge_db -f scripts/schema.sql

# Seed initial data
psql -U fitforge_user -d fitforge_db -f scripts/seed_data.sql

# Install Python dependencies for AI
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

# Start server
npm start
# Server runs on http://0.0.0.0:8001
```

### Frontend Setup
```bash
cd /app/frontend

# Install dependencies
yarn install

# Start Expo
yarn start
# or expo start --tunnel
```

## 🚀 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/google` - Google OAuth login (Emergent)
- `POST /api/auth/refresh-token` - Refresh access token

### User Management
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/onboarding` - Complete onboarding
- `GET /api/users/stats` - Get user statistics

### Workouts
- `GET /api/workouts` - Get all workouts
- `GET /api/workouts/:id` - Get workout details
- `GET /api/workouts/user/custom` - Get user's custom workouts
- `POST /api/workouts` - Create custom workout
- `DELETE /api/workouts/:id` - Delete custom workout

### Exercises
- `GET /api/exercises` - Get all exercises
- `GET /api/exercises/muscle/:muscle` - Get exercises by muscle group

### Workout Logs
- `POST /api/logs/workout` - Log completed workout
- `GET /api/logs/workout` - Get workout history
- `POST /api/logs/weight` - Log weight entry
- `GET /api/logs/weight` - Get weight history

### AI
- `POST /api/ai/generate-workout` - Generate AI workout

## 📱 App Structure

```
/app/frontend/app/
├── (tabs)/                  # Main tab navigation
│   ├── index.tsx           # Home/Dashboard
│   ├── workouts.tsx        # Workout Library
│   ├── progress.tsx        # Progress & Analytics
│   └── profile.tsx         # User Profile
├── workout/
│   └── [id].tsx           # Workout Detail Screen
├── workout-player/
│   └── [id].tsx           # Interactive Workout Player
├── ai-workout.tsx         # AI Workout Generator
├── login.tsx              # Login Screen
├── register.tsx           # Registration Screen
├── onboarding.tsx         # Onboarding Flow
├── index.tsx              # Root (Auth Check)
└── _layout.tsx            # Root Layout
```

## 🔐 Environment Variables

### Backend (.env)
```env
NODE_ENV=development
PORT=8001
SERVER_HOST=0.0.0.0

PGUSER=fitforge_user
PGPASSWORD=fitforge_pass123
PGHOST=localhost
PGPORT=5432
PGDATABASE=fitforge_db

JWT_SECRET=your_jwt_secret_here
JWT_EXPIRATION=24h
REFRESH_TOKEN_SECRET=your_refresh_secret_here
REFRESH_TOKEN_EXPIRATION=7d

EMERGENT_LLM_KEY=sk-emergent-8DaF44b0fAd8d380cD
```

### Frontend (.env)
```env
EXPO_PUBLIC_BACKEND_URL=https://your-backend-url.com
```

## 🎨 Key Features Implementation

### Streak Tracking Algorithm
```javascript
- Checks last workout date
- If today: maintains streak
- If yesterday: increments streak
- Otherwise: resets to 1
- Tracks longest streak separately
```

### Workout Player Logic
```javascript
- Tracks current exercise index
- Monitors sets completion per exercise
- Automatic rest timer between sets
- Progress calculation
- Logs completion to database
```

### AI Workout Generation
```javascript
- Uses OpenAI GPT-5.2 model
- Generates JSON-formatted workout plans
- Includes exercises, sets, reps, rest times
- Customized based on user parameters
```

## 📊 Database Highlights

### Seeded Data
- **28 Exercises** covering:
  - Chest (4 exercises)
  - Back (4 exercises)
  - Legs (5 exercises)
  - Shoulders (3 exercises)
  - Arms (4 exercises)
  - Core (4 exercises)
  - Cardio (4 exercises)

- **6 Pre-defined Workouts** with complete exercise programming

## 🧪 Testing

```bash
# Test backend API
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test12345","name":"Test User"}'

# Check workouts
curl http://localhost:8001/api/workouts

# Check exercises
curl http://localhost:8001/api/exercises
```

## 🚀 Deployment Notes

### Backend Deployment
- Set `NODE_ENV=production`
- Use strong JWT secrets (generate with crypto.randomBytes)
- Configure PostgreSQL connection pooling
- Set up HTTPS/SSL
- Enable rate limiting
- Configure CORS for production domain

### Frontend Deployment
- Update `EXPO_PUBLIC_BACKEND_URL` to production API
- Build with `eas build`
- Configure app.json for app store submission
- Set up deep linking with custom scheme

## 📱 Mobile Testing

### Expo Go
1. Install Expo Go on your device
2. Scan QR code from `expo start`
3. App will load on your device

### Web Testing
- Access at `http://localhost:3000`
- Full responsive design

## 🎯 Future Enhancements

- [ ] Social features (friend challenges)
- [ ] Workout video demonstrations
- [ ] Nutrition tracking
- [ ] Custom exercise creation
- [ ] Workout sharing
- [ ] Apple Health / Google Fit integration
- [ ] Dark/Light mode toggle
- [ ] Workout reminders/notifications
- [ ] Exercise form tips and safety warnings
- [ ] Progressive overload tracking

## 📄 License

This project is built for portfolio demonstration purposes.

## 👨‍💻 Developer

Built with ❤️ using Emergent AI Platform

---

**FitForge** - Transform Your Fitness Journey 💪
