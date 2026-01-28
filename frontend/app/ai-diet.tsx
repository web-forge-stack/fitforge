import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import api from '../services/api';

interface Food {
  name: string;
  protein?: number;
  carbs?: number;
  fat?: number;
  calories: number;
  serving: string;
  category: string;
}

interface Meal {
  meal: string;
  foods: Food[];
  estimated_calories: number;
  estimated_protein: number;
}

interface DietPlan {
  id: string;
  diet_type: string;
  bmi: number;
  daily_targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  meals: Meal[];
  tips: string[];
  created_at: string;
}

export default function AIDietScreen() {
  const [dietPlan, setDietPlan] = useState<DietPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDietType, setSelectedDietType] = useState('non-vegetarian');
  const [mealsPerDay, setMealsPerDay] = useState(3);
  const [loggedFoods, setLoggedFoods] = useState<Set<string>>(new Set());
  const [loggingFood, setLoggingFood] = useState<string | null>(null);

  useEffect(() => {
    loadDietPlan();
  }, []);

  const loadDietPlan = async () => {
    try {
      const response = await api.get('/ai/diet-plan');
      if (response.data.success && response.data.diet_plan) {
        setDietPlan(response.data.diet_plan);
      }
    } catch (error) {
      console.error('Failed to load diet plan:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const generateDietPlan = async () => {
    setGenerating(true);
    setLoggedFoods(new Set()); // Reset logged foods on new plan
    try {
      const response = await api.post('/ai/generate-diet', {
        diet_type: selectedDietType,
        meals_per_day: mealsPerDay,
      });

      if (response.data.success) {
        setDietPlan(response.data.diet_plan);
        Alert.alert('Success! 🎉', 'Your personalized diet plan has been created!');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to generate diet plan');
    } finally {
      setGenerating(false);
    }
  };

  const logFoodItem = async (food: Food, mealType: string) => {
    const foodKey = `${mealType}-${food.name}`;
    
    if (loggedFoods.has(foodKey)) {
      Alert.alert('Already Logged', `${food.name} has already been logged for ${mealType.toLowerCase()}`);
      return;
    }

    setLoggingFood(foodKey);
    
    try {
      await api.post('/food', {
        food_name: food.name,
        calories: food.calories,
        protein: food.protein || 0,
        carbs: food.carbs || 0,
        fat: food.fat || 0,
        serving_size: food.serving,
        meal_type: mealType.toLowerCase(),
      });

      setLoggedFoods(prev => new Set([...prev, foodKey]));
      Alert.alert('Logged! ✅', `${food.name} added to your ${mealType.toLowerCase()}`);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to log food');
    } finally {
      setLoggingFood(null);
    }
  };

  const logEntireMeal = async (meal: Meal) => {
    const mealType = meal.meal.toLowerCase().includes('snack') ? 'snack' : meal.meal.toLowerCase();
    
    setLoggingFood(meal.meal);
    
    try {
      let loggedCount = 0;
      for (const food of meal.foods) {
        const foodKey = `${meal.meal}-${food.name}`;
        if (!loggedFoods.has(foodKey)) {
          await api.post('/food', {
            food_name: food.name,
            calories: food.calories,
            protein: food.protein || 0,
            carbs: food.carbs || 0,
            fat: food.fat || 0,
            serving_size: food.serving,
            meal_type: mealType,
          });
          setLoggedFoods(prev => new Set([...prev, foodKey]));
          loggedCount++;
        }
      }

      if (loggedCount > 0) {
        Alert.alert('Meal Logged! 🍽️', `${loggedCount} item(s) from ${meal.meal} added to your food diary`);
      } else {
        Alert.alert('Already Logged', `All items from ${meal.meal} have already been logged`);
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to log meal');
    } finally {
      setLoggingFood(null);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDietPlan();
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'protein': return '#FF3B30';
      case 'carbs': return '#FF9500';
      case 'fat': return '#5E5CE6';
      default: return '#007AFF';
    }
  };

  const getMealType = (mealName: string): string => {
    if (mealName.toLowerCase().includes('breakfast')) return 'breakfast';
    if (mealName.toLowerCase().includes('lunch')) return 'lunch';
    if (mealName.toLowerCase().includes('dinner')) return 'dinner';
    return 'snack';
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
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Diet Plan</Text>
        <TouchableOpacity 
          style={styles.calorieTrackerBtn}
          onPress={() => router.push('/calorie-tracker')}
        >
          <Ionicons name="analytics" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
      >
        {/* Diet Type Selector */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Diet Preference</Text>
          <View style={styles.dietTypeGrid}>
            {[
              { id: 'non-vegetarian', label: 'Non-Veg', icon: 'fish' },
              { id: 'vegetarian', label: 'Vegetarian', icon: 'leaf' },
              { id: 'vegan', label: 'Vegan', icon: 'flower' },
            ].map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.dietTypeCard,
                  selectedDietType === type.id && styles.dietTypeCardActive,
                ]}
                onPress={() => setSelectedDietType(type.id)}
              >
                <Ionicons
                  name={type.icon as any}
                  size={28}
                  color={selectedDietType === type.id ? '#FFF' : '#999'}
                />
                <Text
                  style={[
                    styles.dietTypeLabel,
                    selectedDietType === type.id && styles.dietTypeLabelActive,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Meals Per Day */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Meals Per Day</Text>
          <View style={styles.mealsRow}>
            {[3, 4, 5].map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.mealCountBtn,
                  mealsPerDay === num && styles.mealCountBtnActive,
                ]}
                onPress={() => setMealsPerDay(num)}
              >
                <Text
                  style={[
                    styles.mealCountText,
                    mealsPerDay === num && styles.mealCountTextActive,
                  ]}
                >
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Generate Button */}
        <TouchableOpacity
          style={[styles.generateButton, generating && styles.generateButtonDisabled]}
          onPress={generateDietPlan}
          disabled={generating}
        >
          {generating ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Ionicons name="sparkles" size={24} color="#FFF" />
              <Text style={styles.generateButtonText}>
                {dietPlan ? 'Regenerate Diet Plan' : 'Generate Diet Plan'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Current Diet Plan */}
        {dietPlan && (
          <>
            {/* Daily Targets */}
            <View style={styles.targetsCard}>
              <Text style={styles.targetsTitle}>Daily Nutrition Targets</Text>
              <View style={styles.bmiRow}>
                <Text style={styles.bmiLabel}>Your BMI:</Text>
                <Text style={[
                  styles.bmiValue,
                  dietPlan.bmi < 18.5 ? styles.bmiUnder :
                  dietPlan.bmi > 24.9 ? styles.bmiOver : styles.bmiNormal
                ]}>
                  {dietPlan.bmi}
                </Text>
              </View>
              <View style={styles.targetsGrid}>
                <View style={styles.targetItem}>
                  <Text style={styles.targetValue}>{dietPlan.daily_targets.calories}</Text>
                  <Text style={styles.targetLabel}>Calories</Text>
                </View>
                <View style={styles.targetItem}>
                  <Text style={[styles.targetValue, { color: '#FF3B30' }]}>
                    {dietPlan.daily_targets.protein}g
                  </Text>
                  <Text style={styles.targetLabel}>Protein</Text>
                </View>
                <View style={styles.targetItem}>
                  <Text style={[styles.targetValue, { color: '#FF9500' }]}>
                    {dietPlan.daily_targets.carbs}g
                  </Text>
                  <Text style={styles.targetLabel}>Carbs</Text>
                </View>
                <View style={styles.targetItem}>
                  <Text style={[styles.targetValue, { color: '#5E5CE6' }]}>
                    {dietPlan.daily_targets.fat}g
                  </Text>
                  <Text style={styles.targetLabel}>Fat</Text>
                </View>
              </View>
            </View>

            {/* Info Banner */}
            <View style={styles.infoBanner}>
              <Ionicons name="information-circle" size={20} color="#007AFF" />
              <Text style={styles.infoBannerText}>
                Tap on any food item to log it, or use "Log Meal" to log all items at once
              </Text>
            </View>

            {/* Meal Plan */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Meal Plan</Text>
              {dietPlan.meals.map((meal, index) => {
                const mealType = getMealType(meal.meal);
                const allMealFoodsLogged = meal.foods.every(
                  food => loggedFoods.has(`${meal.meal}-${food.name}`)
                );

                return (
                  <View key={index} style={styles.mealCard}>
                    <View style={styles.mealHeader}>
                      <View style={styles.mealIconContainer}>
                        <Ionicons
                          name={
                            meal.meal === 'Breakfast' ? 'sunny' :
                            meal.meal === 'Lunch' ? 'restaurant' :
                            meal.meal === 'Dinner' ? 'moon' : 'cafe'
                          }
                          size={24}
                          color="#007AFF"
                        />
                      </View>
                      <View style={styles.mealInfo}>
                        <Text style={styles.mealName}>{meal.meal}</Text>
                        <Text style={styles.mealMeta}>
                          ~{meal.estimated_calories} cal • {meal.estimated_protein}g protein
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[
                          styles.logMealButton,
                          allMealFoodsLogged && styles.logMealButtonLogged,
                          loggingFood === meal.meal && styles.logMealButtonLoading,
                        ]}
                        onPress={() => logEntireMeal(meal)}
                        disabled={loggingFood === meal.meal || allMealFoodsLogged}
                      >
                        {loggingFood === meal.meal ? (
                          <ActivityIndicator size="small" color="#FFF" />
                        ) : allMealFoodsLogged ? (
                          <>
                            <Ionicons name="checkmark-circle" size={16} color="#FFF" />
                            <Text style={styles.logMealButtonText}>Logged</Text>
                          </>
                        ) : (
                          <>
                            <Ionicons name="add-circle" size={16} color="#FFF" />
                            <Text style={styles.logMealButtonText}>Log Meal</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                    <View style={styles.foodList}>
                      {meal.foods.map((food, foodIndex) => {
                        const foodKey = `${meal.meal}-${food.name}`;
                        const isLogged = loggedFoods.has(foodKey);
                        const isLogging = loggingFood === foodKey;

                        return (
                          <TouchableOpacity
                            key={foodIndex}
                            style={[
                              styles.foodItem,
                              isLogged && styles.foodItemLogged,
                            ]}
                            onPress={() => logFoodItem(food, meal.meal)}
                            disabled={isLogging || isLogged}
                          >
                            <View style={[
                              styles.foodCategoryDot,
                              { backgroundColor: getCategoryColor(food.category) }
                            ]} />
                            <View style={styles.foodDetails}>
                              <Text style={[
                                styles.foodName,
                                isLogged && styles.foodNameLogged,
                              ]}>
                                {food.name}
                              </Text>
                              <Text style={styles.foodServing}>{food.serving}</Text>
                            </View>
                            <View style={styles.foodNutrition}>
                              <Text style={styles.foodCalories}>{food.calories} cal</Text>
                              {food.protein && (
                                <Text style={styles.foodProtein}>{food.protein}g P</Text>
                              )}
                            </View>
                            <View style={styles.foodAction}>
                              {isLogging ? (
                                <ActivityIndicator size="small" color="#34C759" />
                              ) : isLogged ? (
                                <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                              ) : (
                                <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
                              )}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Tips */}
            <View style={styles.tipsCard}>
              <View style={styles.tipsHeader}>
                <Ionicons name="bulb" size={24} color="#FF9500" />
                <Text style={styles.tipsTitle}>Nutrition Tips</Text>
              </View>
              {dietPlan.tips.map((tip, index) => (
                <View key={index} style={styles.tipItem}>
                  <Text style={styles.tipBullet}>•</Text>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActions}>
              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => router.push('/calorie-tracker')}
              >
                <Ionicons name="analytics" size={24} color="#FFF" />
                <Text style={styles.quickActionText}>View Calorie Tracker</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickActionBtn, styles.quickActionBtnSecondary]}
                onPress={() => router.push('/food-search')}
              >
                <Ionicons name="search" size={24} color="#007AFF" />
                <Text style={[styles.quickActionText, styles.quickActionTextSecondary]}>
                  Search More Foods
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {!dietPlan && !generating && (
          <View style={styles.emptyState}>
            <Ionicons name="nutrition-outline" size={80} color="#666" />
            <Text style={styles.emptyTitle}>No Diet Plan Yet</Text>
            <Text style={styles.emptyText}>
              Generate a personalized diet plan based on your{'\n'}BMI, weight, and fitness goals
            </Text>
          </View>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  calorieTrackerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#34C759',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
  },
  dietTypeGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  dietTypeCard: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dietTypeCardActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dietTypeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
  },
  dietTypeLabelActive: {
    color: '#FFF',
  },
  mealsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  mealCountBtn: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  mealCountBtnActive: {
    borderColor: '#007AFF',
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
  },
  mealCountText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#999',
  },
  mealCountTextActive: {
    color: '#007AFF',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#5E5CE6',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
  targetsCard: {
    backgroundColor: '#1C1C1E',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
  },
  targetsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  bmiRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  bmiLabel: {
    fontSize: 14,
    color: '#999',
  },
  bmiValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  bmiNormal: {
    color: '#34C759',
  },
  bmiUnder: {
    color: '#FF9500',
  },
  bmiOver: {
    color: '#FF3B30',
  },
  targetsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  targetItem: {
    alignItems: 'center',
  },
  targetValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  targetLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#007AFF',
    lineHeight: 18,
  },
  mealCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  mealIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mealInfo: {
    flex: 1,
  },
  mealName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  mealMeta: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  logMealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 4,
  },
  logMealButtonLogged: {
    backgroundColor: '#34C759',
  },
  logMealButtonLoading: {
    backgroundColor: '#666',
  },
  logMealButtonText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  foodList: {
    gap: 8,
  },
  foodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  foodItemLogged: {
    backgroundColor: 'rgba(52, 199, 89, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.3)',
  },
  foodCategoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  foodDetails: {
    flex: 1,
  },
  foodName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#FFF',
  },
  foodNameLogged: {
    color: '#34C759',
  },
  foodServing: {
    fontSize: 12,
    color: '#666',
  },
  foodNutrition: {
    alignItems: 'flex-end',
  },
  foodCalories: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  foodProtein: {
    fontSize: 11,
    color: '#FF3B30',
  },
  foodAction: {
    width: 28,
    alignItems: 'center',
  },
  tipsCard: {
    backgroundColor: '#1C1C1E',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF9500',
  },
  tipItem: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tipBullet: {
    color: '#999',
    fontSize: 14,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#999',
    lineHeight: 20,
  },
  quickActions: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#34C759',
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  quickActionBtnSecondary: {
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  quickActionText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  quickActionTextSecondary: {
    color: '#007AFF',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 24,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 24,
  },
});
