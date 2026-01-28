import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-gifted-charts';
import api from '../../services/api';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

const screenWidth = Dimensions.get('window').width;

export default function ProgressScreen() {
  const [weightLogs, setWeightLogs] = useState<any[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [calorieSummary, setCalorieSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      const [weightRes, workoutRes, statsRes, calorieRes] = await Promise.all([
        api.get('/logs/weight'),
        api.get('/logs/workout'),
        api.get('/users/stats'),
        api.get('/food/summary'),
      ]);

      if (weightRes.data.success) {
        setWeightLogs(weightRes.data.logs);
      }
      if (workoutRes.data.success) {
        setWorkoutLogs(workoutRes.data.logs);
      }
      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
      }
      if (calorieRes.data.success) {
        setCalorieSummary(calorieRes.data.summary);
      }
    } catch (error) {
      console.error('Failed to load progress:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProgress();
  };

  const handleLogWeight = async () => {
    const weight = parseFloat(newWeight);
    if (!weight || weight < 20 || weight > 500) {
      Alert.alert('Error', 'Please enter a valid weight (20-500 kg)');
      return;
    }

    try {
      await api.post('/logs/weight', { weight });
      Alert.alert('Success', 'Weight logged successfully!');
      setShowWeightModal(false);
      setNewWeight('');
      loadProgress();
    } catch (error) {
      Alert.alert('Error', 'Failed to log weight');
    }
  };

  const weightChartData = weightLogs
    .slice(0, 30)
    .reverse()
    .map((log, index) => ({
      value: parseFloat(log.weight),
      label: index % 5 === 0 ? format(new Date(log.logged_at), 'MM/dd') : '',
    }));

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Progress</Text>
        <TouchableOpacity 
          style={styles.addWeightBtn}
          onPress={() => setShowWeightModal(true)}
        >
          <Ionicons name="add" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
      >
        {/* Stats Summary */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.streakCard]}>
            <Ionicons name="flame" size={28} color="#FF6B00" />
            <Text style={styles.statValue}>{stats?.currentStreak || 0}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="barbell" size={24} color="#007AFF" />
            <Text style={styles.statValue}>{stats?.totalWorkouts || 0}</Text>
            <Text style={styles.statLabel}>Total Workouts</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="calendar" size={24} color="#34C759" />
            <Text style={styles.statValue}>{stats?.workoutsThisWeek || 0}</Text>
            <Text style={styles.statLabel}>This Week</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="flame" size={24} color="#FF9500" />
            <Text style={styles.statValue}>{stats?.totalCalories || 0}</Text>
            <Text style={styles.statLabel}>Calories Burned</Text>
          </View>
        </View>

        {/* Today's Nutrition */}
        {calorieSummary && (
          <View style={styles.nutritionCard}>
            <Text style={styles.cardTitle}>Today's Nutrition</Text>
            <View style={styles.nutritionGrid}>
              <View style={styles.nutritionItem}>
                <Text style={[styles.nutritionValue, { color: '#34C759' }]}>
                  {calorieSummary.consumed}
                </Text>
                <Text style={styles.nutritionLabel}>Consumed</Text>
              </View>
              <View style={styles.nutritionItem}>
                <Text style={[styles.nutritionValue, { color: '#FF6B00' }]}>
                  {calorieSummary.burned}
                </Text>
                <Text style={styles.nutritionLabel}>Burned</Text>
              </View>
              <View style={styles.nutritionItem}>
                <Text style={[styles.nutritionValue, { color: '#007AFF' }]}>
                  {calorieSummary.net}
                </Text>
                <Text style={styles.nutritionLabel}>Net</Text>
              </View>
              <View style={styles.nutritionItem}>
                <Text style={[styles.nutritionValue, { color: '#5E5CE6' }]}>
                  {calorieSummary.remaining}
                </Text>
                <Text style={styles.nutritionLabel}>Remaining</Text>
              </View>
            </View>
            
            {/* Protein Progress */}
            <View style={styles.proteinSection}>
              <View style={styles.proteinHeader}>
                <Text style={styles.proteinTitle}>Protein Intake</Text>
                <Text style={styles.proteinValue}>
                  {calorieSummary.protein?.toFixed(0) || 0}g
                </Text>
              </View>
              <View style={styles.proteinBar}>
                <View 
                  style={[
                    styles.proteinFill, 
                    { width: `${Math.min((calorieSummary.protein || 0) / 150 * 100, 100)}%` }
                  ]} 
                />
              </View>
              <Text style={styles.proteinTarget}>Target: 150g daily</Text>
            </View>
          </View>
        )}

        {/* Weight Chart */}
        {weightLogs.length > 0 ? (
          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Weight Progress</Text>
              <View style={styles.currentWeight}>
                <Text style={styles.currentWeightValue}>
                  {parseFloat(weightLogs[0]?.weight).toFixed(1)} kg
                </Text>
                <Text style={styles.currentWeightLabel}>Current</Text>
              </View>
            </View>
            <LineChart
              data={weightChartData}
              width={screenWidth - 80}
              height={180}
              spacing={40}
              color="#007AFF"
              thickness={3}
              startFillColor="rgba(0, 122, 255, 0.3)"
              endFillColor="rgba(0, 122, 255, 0.01)"
              startOpacity={0.9}
              endOpacity={0.2}
              initialSpacing={10}
              noOfSections={4}
              yAxisColor="#333"
              xAxisColor="#333"
              yAxisTextStyle={{ color: '#999', fontSize: 10 }}
              xAxisLabelTextStyle={{ color: '#999', fontSize: 10 }}
              hideDataPoints={false}
              dataPointsColor="#007AFF"
              dataPointsRadius={4}
              curved
            />
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="scale-outline" size={48} color="#666" />
            <Text style={styles.emptyText}>No weight data yet</Text>
            <Text style={styles.emptySubtext}>Tap + to log your weight</Text>
          </View>
        )}

        {/* Achievements */}
        <View style={styles.achievementsCard}>
          <Text style={styles.cardTitle}>Achievements</Text>
          <View style={styles.achievementsList}>
            {stats?.currentStreak >= 7 && (
              <View style={styles.achievementItem}>
                <View style={[styles.achievementIcon, { backgroundColor: '#FF6B00' }]}>
                  <Ionicons name="flame" size={20} color="#FFF" />
                </View>
                <Text style={styles.achievementText}>🔥 7-Day Streak!</Text>
              </View>
            )}
            {stats?.totalWorkouts >= 10 && (
              <View style={styles.achievementItem}>
                <View style={[styles.achievementIcon, { backgroundColor: '#007AFF' }]}>
                  <Ionicons name="trophy" size={20} color="#FFF" />
                </View>
                <Text style={styles.achievementText}>💪 10+ Workouts Completed</Text>
              </View>
            )}
            {stats?.totalCalories >= 1000 && (
              <View style={styles.achievementItem}>
                <View style={[styles.achievementIcon, { backgroundColor: '#FF9500' }]}>
                  <Ionicons name="flame" size={20} color="#FFF" />
                </View>
                <Text style={styles.achievementText}>🏆 1000+ Calories Burned</Text>
              </View>
            )}
            {stats?.currentStreak === 0 && stats?.totalWorkouts === 0 && (
              <Text style={styles.noAchievements}>
                Complete workouts to unlock achievements!
              </Text>
            )}
          </View>
        </View>

        {/* Recent Workouts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Workouts</Text>
          {workoutLogs.length > 0 ? (
            workoutLogs.slice(0, 10).map((log) => (
              <View key={log.id} style={styles.workoutLogCard}>
                <View style={styles.workoutLogIcon}>
                  <Ionicons name="barbell" size={20} color="#007AFF" />
                </View>
                <View style={styles.workoutLogContent}>
                  <Text style={styles.workoutLogName}>{log.workout_name}</Text>
                  <Text style={styles.workoutLogMeta}>
                    {log.duration} min • {log.calories_burned} cal burned
                  </Text>
                </View>
                <Text style={styles.workoutLogDate}>
                  {format(new Date(log.completed_at), 'MMM dd')}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Ionicons name="fitness-outline" size={48} color="#666" />
              <Text style={styles.emptyText}>No workouts logged yet</Text>
              <Text style={styles.emptySubtext}>Complete a workout to see it here</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Log Weight Modal */}
      <Modal visible={showWeightModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Log Weight</Text>
            <TextInput
              style={styles.weightInput}
              placeholder="Enter weight (kg)"
              placeholderTextColor="#666"
              keyboardType="decimal-pad"
              value={newWeight}
              onChangeText={setNewWeight}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setShowWeightModal(false);
                  setNewWeight('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleLogWeight}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#FFF',
  },
  addWeightBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  streakCard: {
    backgroundColor: '#2C1A0A',
    borderWidth: 1,
    borderColor: '#FF6B00',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
  },
  nutritionCard: {
    backgroundColor: '#1C1C1E',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
  },
  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  nutritionItem: {
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  nutritionLabel: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  proteinSection: {
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
    paddingTop: 16,
  },
  proteinHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  proteinTitle: {
    fontSize: 14,
    color: '#999',
  },
  proteinValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
  proteinBar: {
    height: 8,
    backgroundColor: '#2C2C2E',
    borderRadius: 4,
    overflow: 'hidden',
  },
  proteinFill: {
    height: '100%',
    backgroundColor: '#FF3B30',
    borderRadius: 4,
  },
  proteinTarget: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
    textAlign: 'right',
  },
  chartCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  currentWeight: {
    alignItems: 'flex-end',
  },
  currentWeightValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  currentWeightLabel: {
    fontSize: 12,
    color: '#999',
  },
  achievementsCard: {
    backgroundColor: '#1C1C1E',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
  },
  achievementsList: {
    gap: 12,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  achievementIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  achievementText: {
    fontSize: 15,
    color: '#FFF',
  },
  noAchievements: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    paddingVertical: 12,
  },
  section: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
  },
  workoutLogCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    gap: 12,
  },
  workoutLogIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutLogContent: {
    flex: 1,
  },
  workoutLogName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  workoutLogMeta: {
    fontSize: 13,
    color: '#999',
  },
  workoutLogDate: {
    fontSize: 13,
    color: '#999',
  },
  emptyCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 40,
    marginHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 320,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  weightInput: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2C2C2E',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#999',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
