-- Seed Data for FitForge
-- Sample exercises and workouts

-- Insert sample exercises
INSERT INTO exercises (name, description, muscle_group, equipment, difficulty, instructions) VALUES
-- Chest Exercises
('Push-ups', 'Classic bodyweight chest exercise', 'Chest', 'Bodyweight', 'beginner', 'Start in plank position. Lower body until chest nearly touches floor. Push back up.'),
('Bench Press', 'Compound chest pressing movement', 'Chest', 'Barbell', 'intermediate', 'Lie on bench. Lower barbell to chest. Press up explosively.'),
('Dumbbell Flyes', 'Isolation chest exercise', 'Chest', 'Dumbbells', 'intermediate', 'Lie on bench with dumbbells. Lower arms out to sides. Bring back together.'),
('Incline Dumbbell Press', 'Upper chest focus', 'Chest', 'Dumbbells', 'intermediate', 'Set bench to 30-45 degrees. Press dumbbells overhead.'),

-- Back Exercises
('Pull-ups', 'Compound back exercise', 'Back', 'Pull-up Bar', 'intermediate', 'Hang from bar. Pull body up until chin over bar. Lower with control.'),
('Bent Over Rows', 'Compound back builder', 'Back', 'Barbell', 'intermediate', 'Bend at hips. Pull barbell to lower chest. Lower with control.'),
('Lat Pulldowns', 'Lat development exercise', 'Back', 'Cable Machine', 'beginner', 'Grab bar overhead. Pull down to upper chest. Return to start.'),
('Deadlifts', 'Full posterior chain exercise', 'Back', 'Barbell', 'advanced', 'Lift barbell from floor to standing. Keep back straight throughout.'),

-- Leg Exercises
('Squats', 'Compound leg exercise', 'Legs', 'Barbell', 'intermediate', 'Bar on upper back. Squat down until thighs parallel. Stand back up.'),
('Lunges', 'Single leg exercise', 'Legs', 'Dumbbells', 'beginner', 'Step forward into lunge. Back knee nearly touches floor. Return to start.'),
('Leg Press', 'Quad focused exercise', 'Legs', 'Machine', 'beginner', 'Push platform away with feet. Lower with control.'),
('Romanian Deadlifts', 'Hamstring developer', 'Legs', 'Barbell', 'intermediate', 'Hinge at hips. Lower barbell down legs. Return to standing.'),
('Calf Raises', 'Calf isolation', 'Legs', 'Bodyweight', 'beginner', 'Rise up on toes. Hold briefly. Lower back down.'),

-- Shoulder Exercises
('Overhead Press', 'Compound shoulder exercise', 'Shoulders', 'Barbell', 'intermediate', 'Press barbell overhead from shoulders. Lower with control.'),
('Lateral Raises', 'Side delt isolation', 'Shoulders', 'Dumbbells', 'beginner', 'Raise dumbbells out to sides. Lower with control.'),
('Front Raises', 'Front delt isolation', 'Shoulders', 'Dumbbells', 'beginner', 'Raise dumbbells forward to eye level. Lower with control.'),

-- Arm Exercises
('Bicep Curls', 'Bicep isolation', 'Arms', 'Dumbbells', 'beginner', 'Curl dumbbells up to shoulders. Lower with control.'),
('Tricep Dips', 'Tricep compound exercise', 'Arms', 'Bodyweight', 'intermediate', 'Lower body by bending elbows. Push back up to start.'),
('Hammer Curls', 'Bicep and forearm exercise', 'Arms', 'Dumbbells', 'beginner', 'Curl dumbbells with neutral grip. Lower with control.'),
('Tricep Pushdowns', 'Tricep isolation', 'Arms', 'Cable Machine', 'beginner', 'Push cable down until arms straight. Return to start.'),

-- Core Exercises
('Planks', 'Core stability exercise', 'Core', 'Bodyweight', 'beginner', 'Hold push-up position on forearms. Keep body straight.'),
('Crunches', 'Ab isolation', 'Core', 'Bodyweight', 'beginner', 'Lie on back. Curl shoulders off floor. Lower with control.'),
('Russian Twists', 'Oblique exercise', 'Core', 'Bodyweight', 'intermediate', 'Sit with feet raised. Rotate torso side to side.'),
('Mountain Climbers', 'Dynamic core exercise', 'Core', 'Bodyweight', 'intermediate', 'From plank, alternate bringing knees to chest rapidly.'),

-- Cardio Exercises
('Jumping Jacks', 'Full body cardio', 'Cardio', 'Bodyweight', 'beginner', 'Jump feet out and arms up. Return to start.'),
('Burpees', 'High intensity cardio', 'Cardio', 'Bodyweight', 'intermediate', 'Drop to push-up. Jump feet forward. Jump up.'),
('High Knees', 'Cardio exercise', 'Cardio', 'Bodyweight', 'beginner', 'Run in place bringing knees high to chest.'),
('Jump Rope', 'Cardio conditioning', 'Cardio', 'Jump Rope', 'beginner', 'Jump over rope as it passes under feet.');

-- Insert pre-defined workouts
INSERT INTO workouts (name, type, difficulty, duration, description, is_custom, is_ai_generated) VALUES
('Beginner Full Body', 'strength', 'beginner', 45, 'Complete full body workout for beginners', false, false),
('Chest and Triceps', 'strength', 'intermediate', 50, 'Upper body push day focusing on chest and triceps', false, false),
('Back and Biceps', 'strength', 'intermediate', 50, 'Upper body pull day for back and biceps', false, false),
('Leg Day Power', 'strength', 'intermediate', 55, 'Comprehensive leg workout', false, false),
('HIIT Cardio Blast', 'cardio', 'intermediate', 30, 'High intensity interval training', false, false),
('Core Crusher', 'strength', 'beginner', 20, 'Targeted core and abs workout', false, false);

-- Link exercises to workouts
-- Beginner Full Body (workout_id = 1)
INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index) VALUES
(1, 1, 3, 12, 60, 0),   -- Push-ups
(1, 10, 3, 12, 60, 1),  -- Lunges
(1, 7, 3, 10, 60, 2),   -- Lat Pulldowns
(1, 14, 3, 12, 60, 3),  -- Overhead Press
(1, 21, 3, 30, 45, 4);  -- Planks

-- Chest and Triceps (workout_id = 2)
INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index) VALUES
(2, 2, 4, 10, 90, 0),   -- Bench Press
(2, 4, 3, 12, 60, 1),   -- Incline Dumbbell Press
(2, 3, 3, 12, 60, 2),   -- Dumbbell Flyes
(2, 18, 3, 12, 60, 3),  -- Tricep Dips
(2, 20, 3, 15, 45, 4);  -- Tricep Pushdowns

-- Back and Biceps (workout_id = 3)
INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index) VALUES
(3, 8, 3, 5, 120, 0),   -- Deadlifts
(3, 5, 3, 10, 90, 1),   -- Pull-ups
(3, 6, 3, 12, 60, 2),   -- Bent Over Rows
(3, 17, 3, 12, 60, 3),  -- Bicep Curls
(3, 19, 3, 12, 60, 4);  -- Hammer Curls

-- Leg Day Power (workout_id = 4)
INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index) VALUES
(4, 9, 4, 10, 120, 0),  -- Squats
(4, 12, 3, 10, 90, 1),  -- Romanian Deadlifts
(4, 11, 3, 12, 60, 2),  -- Leg Press
(4, 10, 3, 12, 60, 3),  -- Lunges
(4, 13, 3, 15, 45, 4);  -- Calf Raises

-- HIIT Cardio Blast (workout_id = 5)
INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index) VALUES
(5, 25, 3, 30, 30, 0),  -- Jumping Jacks
(5, 26, 3, 15, 45, 1),  -- Burpees
(5, 27, 3, 60, 30, 2),  -- High Knees
(5, 24, 3, 20, 30, 3),  -- Mountain Climbers
(5, 28, 3, 120, 60, 4); -- Jump Rope

-- Core Crusher (workout_id = 6)
INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index) VALUES
(6, 21, 3, 60, 45, 0),  -- Planks
(6, 22, 3, 20, 45, 1),  -- Crunches
(6, 23, 3, 30, 45, 2),  -- Russian Twists
(6, 24, 3, 30, 45, 3);  -- Mountain Climbers

-- Display summary
SELECT 'Database seeded successfully!' as status;
SELECT COUNT(*) as total_exercises FROM exercises;
SELECT COUNT(*) as total_workouts FROM workouts;
SELECT COUNT(*) as total_workout_exercises FROM workout_exercises;
