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
  KeyboardAvoidingView,
  Platform,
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
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [newGoal, setNewGoal] = useState('');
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

  const handleDeleteFood = async (id: string) => {
    Alert.alert(
      'Delete Food',
      'Are you sure you want to delete this entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/food/${id}`);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete food log');
            }
          },
        },
      ]
    );
  };

  const handleUpdateGoal = async () => {
    const goalValue = parseInt(newGoal);
    if (!goalValue || goalValue < 500 || goalValue > 10000) {
      Alert.alert('Error', 'Please enter a valid goal between 500 and 10000');
      return;
    }

    try {
      await api.put('/food/goal', { goal: goalValue });
      Alert.alert('Success', 'Calorie goal updated!');
      setShowGoalModal(false);
      setNewGoal('');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to update goal');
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

  const getMealColor = (type: string) => {
    switch (type) {
      case 'breakfast': return '#FF9500';
      case 'lunch': return '#34C759';
      case 'dinner': return '#5E5CE6';
      case 'snack': return '#007AFF';
      default: return '#666';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const percentConsumed = summary ? Math.min((summary.consumed / summary.goal) * 100, 100) : 0;
  const isOverGoal = summary && summary.net > summary.goal;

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
        {/* Daily Summary Card */}
        <View style={styles.summaryCard}>
          <TouchableOpacity style={styles.goalEditButton} onPress={() => {
            setNewGoal(summary?.goal?.toString() || '2000');
            setShowGoalModal(true);
          }}>
            <Ionicons name="settings-outline" size={18} color="#666" />
          </TouchableOpacity>

          {/* Main Calorie Display */}
          <View style={styles.mainCalorieSection}>
            <View style={styles.calorieCircle}>
              <Text style={[styles.netCalories, isOverGoal && styles.overGoal]}>
                {summary?.remaining || 0}
              </Text>
              <Text style={styles.remainingLabel}>remaining</Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${percentConsumed}%` },
                  isOverGoal && styles.progressOverGoal
                ]} 
              />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressText}>0</Text>
              <Text style={styles.progressText}>{summary?.goal || 2000} cal goal</Text>
            </View>
          </View>

          {/* Calories In/Out */}
          <View style={styles.calorieBalanceRow}>
            <View style={styles.calorieBalanceItem}>
              <View style={[styles.balanceIcon, { backgroundColor: 'rgba(52, 199, 89, 0.15)' }]}>
                <Ionicons name="arrow-down" size={20} color="#34C759" />
              </View>
              <View>
                <Text style={styles.balanceValue}>{summary?.consumed || 0}</Text>
                <Text style={styles.balanceLabel}>Consumed</Text>
              </View>
            </View>
            
            <View style={styles.balanceDivider} />
            
            <View style={styles.calorieBalanceItem}>
              <View style={[styles.balanceIcon, { backgroundColor: 'rgba(255, 107, 0, 0.15)' }]}>
                <Ionicons name="flame" size={20} color="#FF6B00" />
              </View>
              <View>
                <Text style={styles.balanceValue}>{summary?.burned || 0}</Text>
                <Text style={styles.balanceLabel}>Burned</Text>
              </View>
            </View>
            
            <View style={styles.balanceDivider} />
            
            <View style={styles.calorieBalanceItem}>
              <View style={[styles.balanceIcon, { backgroundColor: 'rgba(0, 122, 255, 0.15)' }]}>
                <Ionicons name="analytics" size={20} color="#007AFF" />
              </View>
              <View>
                <Text style={[styles.balanceValue, isOverGoal && styles.overGoal]}>
                  {summary?.net || 0}
                </Text>
                <Text style={styles.balanceLabel}>Net</Text>
              </View>
            </View>
          </View>

          {/* Macros */}
          <View style={styles.macrosSection}>
            <Text style={styles.macrosTitle}>Today's Macros</Text>
            <View style={styles.macrosRow}>
              <View style={styles.macroItem}>
                <View style={[styles.macroBar, { backgroundColor: '#FF3B30' }]}>
                  <Text style={styles.macroBarValue}>{summary?.protein?.toFixed(0) || 0}g</Text>
                </View>
                <Text style={styles.macroLabel}>Protein</Text>
              </View>
              <View style={styles.macroItem}>
                <View style={[styles.macroBar, { backgroundColor: '#FF9500' }]}>
                  <Text style={styles.macroBarValue}>{summary?.carbs?.toFixed(0) || 0}g</Text>
                </View>
                <Text style={styles.macroLabel}>Carbs</Text>
              </View>
              <View style={styles.macroItem}>
                <View style={[styles.macroBar, { backgroundColor: '#5E5CE6' }]}>
                  <Text style={styles.macroBarValue}>{summary?.fat?.toFixed(0) || 0}g</Text>
                </View>
                <Text style={styles.macroLabel}>Fat</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddFood(true)}>
            <Ionicons name="add-circle" size={24} color="#FFF" />
            <Text style={styles.addButtonText}>Log Food</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.addButton, styles.aiButton]} 
            onPress={() => router.push('/food-search')}
          >
            <Ionicons name="sparkles" size={24} color="#FFF" />
            <Text style={styles.addButtonText}>AI Search</Text>
          </TouchableOpacity>
        </View>

        {/* Today's Meals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Meals ({foodLogs.length})</Text>
          {foodLogs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="restaurant-outline" size={48} color="#666" />
              <Text style={styles.emptyText}>No meals logged yet</Text>
              <Text style={styles.emptySubtext}>Tap "Log Food" or use AI Search to add meals</Text>
            </View>
          ) : (
            foodLogs.map((log) => (
              <View key={log.id} style={styles.foodCard}>
                <View style={[styles.mealIconContainer, { backgroundColor: `${getMealColor(log.meal_type)}20` }]}>
                  <Ionicons name={getMealIcon(log.meal_type)} size={24} color={getMealColor(log.meal_type)} />
                </View>
                <View style={styles.foodInfo}>
                  <Text style={styles.foodName}>{log.food_name}</Text>
                  <View style={styles.foodMetaRow}>
                    <Text style={styles.mealType}>{log.meal_type}</Text>
                    {log.serving_size && <Text style={styles.foodDetails}> • {log.serving_size}</Text>}
                  </View>
                  <View style={styles.foodNutritionRow}>
                    <Text style={styles.foodCalories}>{log.calories} cal</Text>
                    {log.protein && <Text style={styles.foodMacro}>P: {log.protein}g</Text>}
                    {log.carbs && <Text style={styles.foodMacro}>C: {log.carbs}g</Text>}
                    {log.fat && <Text style={styles.foodMacro}>F: {log.fat}g</Text>}
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={() => handleDeleteFood(log.id)}
                >
                  <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Tips Section */}
        <View style={styles.tipsCard}>
          <Ionicons name="bulb" size={24} color="#FF9500" />
          <View style={styles.tipsContent}>
            <Text style={styles.tipsTitle}>Tip</Text>
            <Text style={styles.tipsText}>
              {summary?.remaining > 500 
                ? "You have plenty of calories left! Consider a protein-rich snack."
                : summary?.remaining > 0
                ? "Almost at your goal! Choose wisely for your remaining calories."
                : "You've reached your calorie goal for today. Great job staying on track!"}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Add Food Modal */}
      <Modal visible={showAddFood} animationType="slide" transparent>
        <KeyboardAvoidingView 
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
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
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf]}
                  placeholder="Protein (g)"
                  placeholderTextColor="#666"
                  value={foodForm.protein}
                  onChangeText={(text) => setFoodForm({ ...foodForm, protein: text })}
                  keyboardType="decimal-pad"
                />
                <TextInput
                  style={[styles.input, styles.inputHalf]}
                  placeholder="Carbs (g)"
                  placeholderTextColor="#666"
                  value={foodForm.carbs}
                  onChangeText={(text) => setFoodForm({ ...foodForm, carbs: text })}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf]}
                  placeholder="Fat (g)"
                  placeholderTextColor="#666"
                  value={foodForm.fat}
                  onChangeText={(text) => setFoodForm({ ...foodForm, fat: text })}
                  keyboardType="decimal-pad"
                />
                <TextInput
                  style={[styles.input, styles.inputHalf]}
                  placeholder="Serving size"
                  placeholderTextColor="#666"
                  value={foodForm.serving_size}
                  onChangeText={(text) => setFoodForm({ ...foodForm, serving_size: text })}
                />
              </View>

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
                    <Ionicons 
                      name={getMealIcon(type)} 
                      size={18} 
                      color={foodForm.meal_type === type ? '#FFF' : '#999'} 
                    />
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
        </KeyboardAvoidingView>
      </Modal>

      {/* Goal Edit Modal */}
      <Modal visible={showGoalModal} animationType="fade" transparent>
        <View style={styles.goalModalOverlay}>
          <View style={styles.goalModalContent}>
            <Text style={styles.goalModalTitle}>Set Daily Calorie Goal</Text>
            <TextInput
              style={styles.goalInput}
              placeholder="Enter calorie goal"
              placeholderTextColor="#666"
              value={newGoal}
              onChangeText={setNewGoal}
              keyboardType="number-pad"
            />
            <View style={styles.goalModalButtons}>
              <TouchableOpacity 
                style={styles.goalCancelButton}
                onPress={() => setShowGoalModal(false)}
              >
                <Text style={styles.goalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.goalSaveButton}
                onPress={handleUpdateGoal}
              >
                <Text style={styles.goalSaveText}>Save</Text>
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
    backgroundColor: '#5E5CE6',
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
    position: 'relative',
  },
  goalEditButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  mainCalorieSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  calorieCircle: {
    alignItems: 'center',
  },
  netCalories: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#34C759',
  },
  overGoal: {
    color: '#FF3B30',
  },
  remainingLabel: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  progressContainer: {
    marginBottom: 24,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#2C2C2E',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 4,
  },
  progressOverGoal: {
    backgroundColor: '#FF3B30',
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
  },
  calorieBalanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#2C2C2E',
  },
  calorieBalanceItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  balanceIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  balanceLabel: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  balanceDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#2C2C2E',
  },
  macrosSection: {
    marginTop: 8,
  },
  macrosTitle: {
    fontSize: 14,
    color: '#999',
    marginBottom: 12,
    textAlign: 'center',
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  macroItem: {
    flex: 1,
    alignItems: 'center',
  },
  macroBar: {
    width: '100%',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  macroBarValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  macroLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  addButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  aiButton: {
    backgroundColor: '#5E5CE6',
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
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#FFF',
    marginTop: 12,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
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
    width: 48,
    height: 48,
    borderRadius: 12,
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
  foodMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  mealType: {
    fontSize: 12,
    color: '#007AFF',
    textTransform: 'capitalize',
    fontWeight: '500',
  },
  foodDetails: {
    fontSize: 12,
    color: '#666',
  },
  foodNutritionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  foodCalories: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34C759',
  },
  foodMacro: {
    fontSize: 12,
    color: '#999',
  },
  deleteButton: {
    padding: 8,
  },
  tipsCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#1C1C1E',
    margin: 20,
    marginTop: 0,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  tipsContent: {
    flex: 1,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9500',
    marginBottom: 4,
  },
  tipsText: {
    fontSize: 14,
    color: '#999',
    lineHeight: 20,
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
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputHalf: {
    flex: 1,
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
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
    marginBottom: 40,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  goalModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  goalModalContent: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 320,
  },
  goalModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  goalInput: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  goalModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  goalCancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2C2C2E',
    alignItems: 'center',
  },
  goalCancelText: {
    color: '#999',
    fontSize: 16,
    fontWeight: '600',
  },
  goalSaveButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  goalSaveText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
