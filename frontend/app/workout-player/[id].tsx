import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

interface Exercise {
  id: number;
  name: string;
  sets: number;
  reps: number;
  rest_seconds: number;
}

export default function WorkoutPlayerScreen() {
  const { id } = useLocalSearchParams();
  const [workout, setWorkout] = useState<any>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [restTimer, setRestTimer] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [completedSets, setCompletedSets] = useState<{ [key: number]: boolean[] }>({});

  useEffect(() => {
    loadWorkout();
  }, [id]);

  useEffect(() => {
    let interval: any;
    if (isResting && restTimer > 0) {
      interval = setInterval(() => {
        setRestTimer((prev) => prev - 1);
      }, 1000);
    } else if (restTimer === 0 && isResting) {
      setIsResting(false);
    }
    return () => clearInterval(interval);
  }, [isResting, restTimer]);

  const loadWorkout = async () => {
    try {
      const response = await api.get(`/workouts/${id}`);
      if (response.data.success) {
        setWorkout(response.data.workout);
        // Initialize completed sets
        const initialCompleted: { [key: number]: boolean[] } = {};
        response.data.workout.exercises.forEach((ex: Exercise) => {
          initialCompleted[ex.id] = new Array(ex.sets).fill(false);
        });
        setCompletedSets(initialCompleted);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load workout');
      router.back();
    }
  };

  const completeSet = () => {
    const currentExercise = workout?.exercises[currentExerciseIndex];
    if (!currentExercise) return;

    // Mark set as complete
    const newCompleted = { ...completedSets };
    newCompleted[currentExercise.id][currentSet - 1] = true;
    setCompletedSets(newCompleted);

    if (currentSet < currentExercise.sets) {
      // Start rest timer
      setRestTimer(currentExercise.rest_seconds);
      setIsResting(true);
      setCurrentSet(currentSet + 1);
    } else {
      // Move to next exercise
      if (currentExerciseIndex < workout.exercises.length - 1) {
        setCurrentExerciseIndex(currentExerciseIndex + 1);
        setCurrentSet(1);
        setIsResting(false);
        setRestTimer(0);
      } else {
        // Workout complete!
        completeWorkout();
      }
    }
  };

  const completeWorkout = async () => {
    try {
      await api.post('/logs/workout', {
        workout_id: parseInt(id as string),
        duration: workout?.duration || 30,
        calories_burned: Math.round((workout?.duration || 30) * 5), // Simple estimation
      });

      Alert.alert(
        'Workout Complete! 🎉',
        'Great job! Your workout has been logged.',
        [{ text: 'Done', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (error) {
      console.error('Failed to log workout:', error);
      router.replace('/(tabs)');
    }
  };

  if (!workout) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const currentExercise = workout.exercises[currentExerciseIndex];
  const progress = ((currentExerciseIndex + 1) / workout.exercises.length) * 100;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.workoutName}>{workout.name}</Text>
          <Text style={styles.exerciseProgress}>
            Exercise {currentExerciseIndex + 1} of {workout.exercises.length}
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { width: `${progress}%` }]} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Current Exercise */}
        <View style={styles.exerciseCard}>
          <Text style={styles.exerciseName}>{currentExercise.name}</Text>
          
          <View style={styles.setInfo}>
            <Text style={styles.setLabel}>Set</Text>
            <Text style={styles.setValue}>
              {currentSet} / {currentExercise.sets}
            </Text>
          </View>

          <View style={styles.repsInfo}>
            <Ionicons name="repeat" size={32} color="#007AFF" />
            <Text style={styles.repsValue}>{currentExercise.reps}</Text>
            <Text style={styles.repsLabel}>reps</Text>
          </View>

          {/* Set Indicators */}
          <View style={styles.setIndicators}>
            {completedSets[currentExercise.id]?.map((completed, index) => (
              <View
                key={index}
                style={[
                  styles.setIndicator,
                  completed && styles.setIndicatorCompleted,
                  index + 1 === currentSet && styles.setIndicatorCurrent,
                ]}
              >
                <Text
                  style={[
                    styles.setIndicatorText,
                    completed && styles.setIndicatorTextCompleted,
                  ]}
                >
                  {index + 1}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Rest Timer */}
        {isResting && (
          <View style={styles.restCard}>
            <Ionicons name="time" size={48} color="#FF9500" />
            <Text style={styles.restTitle}>Rest Time</Text>
            <Text style={styles.restTimer}>{restTimer}s</Text>
            <Text style={styles.restSubtitle}>Get ready for the next set!</Text>
          </View>
        )}

        {/* Complete Set Button */}
        {!isResting && (
          <TouchableOpacity style={styles.completeButton} onPress={completeSet}>
            <Ionicons name="checkmark-circle" size={28} color="#FFF" />
            <Text style={styles.completeButtonText}>
              {currentSet < currentExercise.sets
                ? 'Complete Set'
                : currentExerciseIndex < workout.exercises.length - 1
                ? 'Next Exercise'
                : 'Finish Workout'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    color: '#FFF',
    fontSize: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  workoutName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  exerciseProgress: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: '#1C1C1E',
    marginHorizontal: 16,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingTop: 32,
  },
  exerciseCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  exerciseName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 24,
  },
  setInfo: {
    alignItems: 'center',
    marginBottom: 32,
  },
  setLabel: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  setValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  repsInfo: {
    alignItems: 'center',
    marginBottom: 32,
  },
  repsValue: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#FFF',
    marginVertical: 8,
  },
  repsLabel: {
    fontSize: 16,
    color: '#999',
  },
  setIndicators: {
    flexDirection: 'row',
    gap: 12,
  },
  setIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#2C2C2E',
  },
  setIndicatorCompleted: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  setIndicatorCurrent: {
    borderColor: '#007AFF',
  },
  setIndicatorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
  },
  setIndicatorTextCompleted: {
    color: '#FFF',
  },
  restCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 24,
    padding: 40,
    alignItems: 'center',
    marginBottom: 24,
  },
  restTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    marginTop: 16,
  },
  restTimer: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#FF9500',
    marginVertical: 16,
  },
  restSubtitle: {
    fontSize: 16,
    color: '#999',
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  completeButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
  },
});
