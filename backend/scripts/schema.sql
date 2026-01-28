-- FitForge Database Schema
-- PostgreSQL 15+

-- Drop tables if they exist (for fresh start)
DROP TABLE IF EXISTS workout_logs CASCADE;
DROP TABLE IF EXISTS weight_logs CASCADE;
DROP TABLE IF EXISTS streaks CASCADE;
DROP TABLE IF EXISTS workout_exercises CASCADE;
DROP TABLE IF EXISTS exercises CASCADE;
DROP TABLE IF EXISTS workouts CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  google_id VARCHAR(255),
  name VARCHAR(255) NOT NULL,
  age INTEGER,
  height DECIMAL(5, 2),
  weight DECIMAL(6, 2),
  fitness_goal VARCHAR(100),
  daily_calorie_goal INTEGER DEFAULT 2000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Workouts table
CREATE TABLE workouts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50),
  difficulty VARCHAR(50),
  duration INTEGER,
  description TEXT,
  created_by INTEGER,
  is_custom BOOLEAN DEFAULT false,
  is_ai_generated BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Exercises table
CREATE TABLE exercises (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  muscle_group VARCHAR(100),
  equipment VARCHAR(100),
  difficulty VARCHAR(50),
  image_url TEXT,
  demo_gif TEXT,
  instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Workout exercises junction table
CREATE TABLE workout_exercises (
  id SERIAL PRIMARY KEY,
  workout_id INTEGER NOT NULL,
  exercise_id INTEGER NOT NULL,
  sets INTEGER,
  reps INTEGER,
  rest_seconds INTEGER,
  order_index INTEGER DEFAULT 0,
  FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);

-- Workout logs table
CREATE TABLE workout_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  workout_id INTEGER NOT NULL,
  duration INTEGER,
  calories_burned INTEGER,
  notes TEXT,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
);

-- Weight logs table
CREATE TABLE weight_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  weight DECIMAL(6, 2) NOT NULL,
  logged_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Streaks table
CREATE TABLE streaks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_workout_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Food logs table for calorie tracking
CREATE TABLE food_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  food_name VARCHAR(255) NOT NULL,
  calories INTEGER NOT NULL,
  protein DECIMAL(6, 2),
  carbs DECIMAL(6, 2),
  fat DECIMAL(6, 2),
  serving_size VARCHAR(100),
  meal_type VARCHAR(50) DEFAULT 'snack',
  logged_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_workouts_created_by ON workouts(created_by);
CREATE INDEX idx_workout_exercises_workout_id ON workout_exercises(workout_id);
CREATE INDEX idx_workout_exercises_exercise_id ON workout_exercises(exercise_id);
CREATE INDEX idx_workout_logs_user_id ON workout_logs(user_id);
CREATE INDEX idx_workout_logs_completed_at ON workout_logs(completed_at);
CREATE INDEX idx_weight_logs_user_id ON weight_logs(user_id);
CREATE INDEX idx_weight_logs_logged_at ON weight_logs(logged_at);
CREATE INDEX idx_streaks_user_id ON streaks(user_id);
CREATE INDEX idx_food_logs_user_id ON food_logs(user_id);
CREATE INDEX idx_food_logs_logged_at ON food_logs(logged_at);

COMMENT ON TABLE users IS 'User accounts with authentication and profile info';
COMMENT ON TABLE workouts IS 'Pre-defined and custom workout plans';
COMMENT ON TABLE exercises IS 'Exercise library with details';
COMMENT ON TABLE workout_exercises IS 'Junction table linking workouts to exercises';
COMMENT ON TABLE workout_logs IS 'User workout completion history';
COMMENT ON TABLE weight_logs IS 'User weight tracking history';
COMMENT ON TABLE streaks IS 'User workout streaks and gamification data';