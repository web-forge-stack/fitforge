import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import api from '../services/api';

export default function CalorieTrackerScreen() {
  const [summary, setSummary] = useState<any>(null);
  const [foodLogs, setFoodLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddFood, setShowAddFood] = useState(false);
  const [foodForm, setFoodForm] = useState({
    food_name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    serving_size: '',
    meal_type: 'breakfast',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [summaryRes, logsRes] = await Promise.all([
        api.get('/food/summary'),
        api.get(`/food?date=${today}`),
      ]);

      if (summaryRes.data.success) {
        setSummary(summaryRes.data.summary);
      }
      if (logsRes.data.success) {
        setFoodLogs(logsRes.data.logs);
      }
    } catch (error) {
      console.error('Failed to load calorie data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAddFood = async () => {
    if (!foodForm.food_name || !foodForm.calories) {
      Alert.alert('Error', 'Food name and calories are required');
      return;
    }

    try {
      await api.post('/food', {
        food_name: foodForm.food_name,
        calories: parseInt(foodForm.calories),
        protein: foodForm.protein ? parseFloat(foodForm.protein) : null,
        carbs: foodForm.carbs ? parseFloat(foodForm.carbs) : null,
        fat: foodForm.fat ? parseFloat(foodForm.fat) : null,
        serving_size: foodForm.serving_size || null,
        meal_type: foodForm.meal_type,
      });

      Alert.alert('Success', 'Food logged successfully!');
      setShowAddFood(false);
      setFoodForm({
        food_name: '',
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        serving_size: '',
        meal_type: 'breakfast',
      });
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to log food');
    }
  };

  const handleDeleteFood = async (id: number) => {
    try {
      await api.delete(`/food/${id}`);
      Alert.alert('Success', 'Food log deleted');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to delete food log');
    }
  };

  const getMealIcon = (type: string) => {
    switch (type) {
      case 'breakfast': return 'sunny';
      case 'lunch': return 'restaurant';
      case 'dinner': return 'moon';
      case 'snack': return 'fast-food';
      default: return 'nutrition';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const percentConsumed = summary ? (summary.consumed / summary.goal) * 100 : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Calorie Tracker</Text>
        <TouchableOpacity
          style={styles.searchButton}
          onPress={() => router.push('/food-search')}
        >
          <Ionicons name="search" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
      >
        {/* Daily Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.calorieProgress}>
            <View style={styles.calorieNumbers}>
              <Text style={styles.calorieConsumed}>{summary?.consumed || 0}</Text>
              <Text style={styles.calorieLabel}>consumed</Text>
            </View>
            <View style={styles.progressCircle}>
              <View style={[styles.progressFill, { width: `${Math.min(percentConsumed, 100)}%` }]} />
            </View>
            <View style={styles.calorieNumbers}>
              <Text style={styles.calorieGoal}>{summary?.goal || 2000}</Text>
              <Text style={styles.calorieLabel}>goal</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Ionicons name="flame" size={20} color="#FF6B00" />
              <Text style={styles.statValue}>{summary?.burned || 0}</Text>
              <Text style={styles.statLabel}>Burned</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="analytics" size={20} color="#34C759" />
              <Text style={styles.statValue}>{summary?.net || 0}</Text>
              <Text style={styles.statLabel}>Net</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="trending-down" size={20} color="#007AFF" />
              <Text style={styles.statValue}>{summary?.remaining || 0}</Text>
              <Text style={styles.statLabel}>Remaining</Text>
            </View>
          </View>

          {/* Macros */}
          <View style={styles.macrosRow}>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{summary?.protein?.toFixed(0) || 0}g</Text>
              <Text style={styles.macroLabel}>Protein</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{summary?.carbs?.toFixed(0) || 0}g</Text>
              <Text style={styles.macroLabel}>Carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{summary?.fat?.toFixed(0) || 0}g</Text>
              <Text style={styles.macroLabel}>Fat</Text>
            </View>
          </View>
        </View>

        {/* Add Food Button */}
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddFood(true)}>
          <Ionicons name="add-circle" size={24} color="#FFF" />
          <Text style={styles.addButtonText}>Log Food</Text>
        </TouchableOpacity>

        {/* Today's Meals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Meals</Text>
          {foodLogs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="restaurant-outline" size={48} color="#666" />
              <Text style={styles.emptyText}>No meals logged yet</Text>
            </View>
          ) : (
            foodLogs.map((log) => (
              <View key={log.id} style={styles.foodCard}>
                <View style={styles.mealIconContainer}>
                  <Ionicons name={getMealIcon(log.meal_type)} size={24} color="#007AFF" />
                </View>
                <View style={styles.foodInfo}>
                  <Text style={styles.foodName}>{log.food_name}</Text>
                  <Text style={styles.foodDetails}>
                    {log.calories} cal • {log.serving_size || 'serving'}
                  </Text>
                  <Text style={styles.mealType}>{log.meal_type}</Text>
                </View>
                <TouchableOpacity onPress={() => handleDeleteFood(log.id)}>
                  <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Food Modal */}
      <Modal visible={showAddFood} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Food</Text>
              <TouchableOpacity onPress={() => setShowAddFood(false)}>
                <Ionicons name="close" size={28} color="#FFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <TextInput
                style={styles.input}
                placeholder="Food name *"
                placeholderTextColor="#666"
                value={foodForm.food_name}
                onChangeText={(text) => setFoodForm({ ...foodForm, food_name: text })}
              />
              <TextInput
                style={styles.input}
                placeholder="Calories *"
                placeholderTextColor="#666"
                value={foodForm.calories}
                onChangeText={(text) => setFoodForm({ ...foodForm, calories: text })}
                keyboardType="number-pad"
              />
              <TextInput
                style={styles.input}
                placeholder="Protein (g)"
                placeholderTextColor="#666"
                value={foodForm.protein}
                onChangeText={(text) => setFoodForm({ ...foodForm, protein: text })}
                keyboardType="decimal-pad"
              />
              <TextInput
                style={styles.input}
                placeholder="Carbs (g)"
                placeholderTextColor="#666"
                value={foodForm.carbs}
                onChangeText={(text) => setFoodForm({ ...foodForm, carbs: text })}
                keyboardType="decimal-pad"
              />
              <TextInput
                style={styles.input}
                placeholder="Fat (g)"
                placeholderTextColor="#666"
                value={foodForm.fat}
                onChangeText={(text) => setFoodForm({ ...foodForm, fat: text })}
                keyboardType="decimal-pad"
              />
              <TextInput
                style={styles.input}
                placeholder="Serving size"
                placeholderTextColor="#666"
                value={foodForm.serving_size}
                onChangeText={(text) => setFoodForm({ ...foodForm, serving_size: text })}
              />

              <Text style={styles.label}>Meal Type</Text>
              <View style={styles.mealTypeGrid}>
                {['breakfast', 'lunch', 'dinner', 'snack'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.mealTypeChip,
                      foodForm.meal_type === type && styles.mealTypeChipActive,
                    ]}
                    onPress={() => setFoodForm({ ...foodForm, meal_type: type })}
                  >
                    <Text
                      style={[
                        styles.mealTypeText,
                        foodForm.meal_type === type && styles.mealTypeTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.submitButton} onPress={handleAddFood}>
                <Text style={styles.submitButtonText}>Log Food</Text>
              </TouchableOpacity>
            </ScrollView>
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
  loadingText: {
    color: '#FFF',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  scrollView: {
    flex: 1,
  },
  summaryCard: {
    backgroundColor: '#1C1C1E',
    margin: 20,
    borderRadius: 20,
    padding: 24,
  },
  calorieProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  calorieNumbers: {
    alignItems: 'center',
  },
  calorieConsumed: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#34C759',
  },
  calorieGoal: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#999',
  },
  calorieLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  progressCircle: {
    flex: 1,
    height: 8,
    backgroundColor: '#2C2C2E',
    borderRadius: 4,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34C759',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  statLabel: {
    fontSize: 11,
    color: '#999',
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  macroLabel: {
    fontSize: 12,
    color: '#999',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  addButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 12,
  },
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  mealIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  foodDetails: {
    fontSize: 13,
    color: '#999',
    marginBottom: 2,
  },
  mealType: {
    fontSize: 12,
    color: '#666',
    textTransform: 'capitalize',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  modalForm: {
    padding: 20,
  },
  input: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#FFF',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginTop: 8,
    marginBottom: 12,
  },
  mealTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  mealTypeChip: {
    backgroundColor: '#2C2C2E',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  mealTypeChipActive: {
    backgroundColor: '#007AFF',
  },
  mealTypeText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  mealTypeTextActive: {
    color: '#FFF',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
