import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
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
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      const [weightResponse, workoutResponse] = await Promise.all([
        api.get('/logs/weight'),
        api.get('/logs/workout'),
      ]);

      if (weightResponse.data.success) {
        setWeightLogs(weightResponse.data.logs);
      }
      if (workoutResponse.data.success) {
        setWorkoutLogs(workoutResponse.data.logs);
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
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
      >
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
              height={200}
              spacing={50}
              color="#007AFF"
              thickness={3}
              startFillColor="rgba(0, 122, 255, 0.3)"
              endFillColor="rgba(0, 122, 255, 0.01)"
              startOpacity={0.9}
              endOpacity={0.2}
              initialSpacing={10}
              noOfSections={5}
              yAxisColor="#333"
              xAxisColor="#333"
              yAxisTextStyle={{ color: '#999' }}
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
            <Text style={styles.emptySubtext}>Start tracking your weight in Profile</Text>
          </View>
        )}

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
                    {log.duration} min • {log.calories_burned} cal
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
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#FFF',
  },
  scrollView: {
    flex: 1,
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
});