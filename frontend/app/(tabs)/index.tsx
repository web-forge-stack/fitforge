import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import api from '../../services/api';

export default function HomeScreen() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/users/stats');
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>{user?.name}! 💪</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Ionicons name="notifications-outline" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.streakCard]}>
            <Ionicons name="flame" size={32} color="#FF6B00" />
            <Text style={styles.statValue}>{stats?.currentStreak || 0}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="barbell" size={28} color="#007AFF" />
            <Text style={styles.statValue}>{stats?.totalWorkouts || 0}</Text>
            <Text style={styles.statLabel}>Total Workouts</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="calendar" size={28} color="#34C759" />
            <Text style={styles.statValue}>{stats?.workoutsThisWeek || 0}</Text>
            <Text style={styles.statLabel}>This Week</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="flame" size={28} color="#FF9500" />
            <Text style={styles.statValue}>{stats?.totalCalories || 0}</Text>
            <Text style={styles.statLabel}>Total Calories</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/calorie-tracker')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#FF9500' }]}>
              <Ionicons name="nutrition" size={24} color="#FFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Calorie Tracker</Text>
              <Text style={styles.actionSubtitle}>Track food & calories</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/workouts')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="play" size={24} color="#FFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Start Workout</Text>
              <Text style={styles.actionSubtitle}>Choose from library</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/my-ai-workouts')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#5E5CE6' }]}>
              <Ionicons name="folder-open" size={24} color="#FFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>My AI Workouts</Text>
              <Text style={styles.actionSubtitle}>View saved workouts</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/ai-workout')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#5E5CE6' }]}>
              <Ionicons name="sparkles" size={24} color="#FFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>AI Workout Generator</Text>
              <Text style={styles.actionSubtitle}>Create custom workout</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/ai-diet')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#34C759' }]}>
              <Ionicons name="nutrition" size={24} color="#FFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>AI Diet Planner</Text>
              <Text style={styles.actionSubtitle}>Personalized meal plans</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/progress')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#34C759' }]}>
              <Ionicons name="trending-up" size={24} color="#FFF" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>View Progress</Text>
              <Text style={styles.actionSubtitle}>Track your journey</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Motivation */}
        <View style={styles.motivationCard}>
          <Text style={styles.motivationText}>
            {stats?.currentStreak >= 7
              ? "🔥 You're on fire! Keep that streak going!"
              : stats?.currentStreak >= 3
              ? "💪 Great consistency! You're building a habit!"
              : "🚀 Every workout counts. Let's get started!"}
          </Text>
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
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 16,
    color: '#999',
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 4,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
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
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  streakCard: {
    backgroundColor: '#2C1A0A',
    borderWidth: 1,
    borderColor: '#FF6B00',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
  },
  statLabel: {
    fontSize: 13,
    color: '#999',
  },
  section: {
    padding: 20,
    paddingTop: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 16,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#999',
  },
  motivationCard: {
    margin: 20,
    marginTop: 0,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  motivationText: {
    fontSize: 16,
    color: '#FFF',
    textAlign: 'center',
    lineHeight: 24,
  },
});