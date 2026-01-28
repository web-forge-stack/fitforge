import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import api from '../services/api';

interface FoodItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving: string;
}

export default function FoodSearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<FoodItem[]>([]);
  const [aiResult, setAiResult] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState('snack');

  // Common foods database (offline fallback)
  const commonFoods: FoodItem[] = [
    { name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6, serving: '100g' },
    { name: 'Brown Rice', calories: 111, protein: 2.6, carbs: 23, fat: 0.9, serving: '100g' },
    { name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, serving: '1 medium' },
    { name: 'Apple', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, serving: '1 medium' },
    { name: 'Egg', calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3, serving: '1 large' },
    { name: 'Oatmeal', calories: 71, protein: 2.5, carbs: 12, fat: 1.5, serving: '100g' },
    { name: 'Salmon', calories: 208, protein: 20, carbs: 0, fat: 13, serving: '100g' },
    { name: 'Broccoli', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, serving: '100g' },
    { name: 'Sweet Potato', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, serving: '100g' },
    { name: 'Greek Yogurt', calories: 59, protein: 10, carbs: 3.6, fat: 0.4, serving: '100g' },
    { name: 'Almonds', calories: 579, protein: 21, carbs: 22, fat: 50, serving: '100g' },
    { name: 'Avocado', calories: 160, protein: 2, carbs: 9, fat: 15, serving: '100g' },
    { name: 'Pasta', calories: 131, protein: 5, carbs: 25, fat: 1.1, serving: '100g cooked' },
    { name: 'Bread (Whole Wheat)', calories: 247, protein: 13, carbs: 41, fat: 3.4, serving: '100g' },
    { name: 'Milk', calories: 42, protein: 3.4, carbs: 5, fat: 1, serving: '100ml' },
    { name: 'Pizza', calories: 285, protein: 12, carbs: 36, fat: 10, serving: '1 slice' },
    { name: 'Burger', calories: 354, protein: 20, carbs: 29, fat: 17, serving: '1 burger' },
    { name: 'Orange', calories: 62, protein: 1.2, carbs: 15, fat: 0.2, serving: '1 medium' },
    { name: 'Steak', calories: 271, protein: 26, carbs: 0, fat: 18, serving: '100g' },
    { name: 'Tofu', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, serving: '100g' },
  ];

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      Alert.alert('Error', 'Please enter a food name');
      return;
    }

    setLoading(true);
    setAiResult(null);
    
    // Filter common foods based on search query
    const filtered = commonFoods.filter((food) =>
      food.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setResults(filtered);
    setLoading(false);
  };

  const handleAILookup = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Error', 'Please enter a food name');
      return;
    }

    setAiLoading(true);
    setAiResult(null);
    
    try {
      const response = await api.post('/ai/food-lookup', {
        food_name: searchQuery,
      });

      if (response.data.success && response.data.nutrition) {
        setAiResult(response.data.nutrition);
        if (response.data.source === 'estimated') {
          Alert.alert('Note', 'Nutrition values are estimated. Please verify for accuracy.');
        }
      }
    } catch (error: any) {
      console.error('AI lookup error:', error);
      Alert.alert('Error', 'Failed to get nutrition info. Try searching from database.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSelectFood = async (food: FoodItem) => {
    try {
      await api.post('/food', {
        food_name: food.name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        serving_size: food.serving,
        meal_type: selectedMeal,
      });

      Alert.alert('Success', `${food.name} logged successfully!`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to log food');
    }
  };

  const renderFoodCard = (food: FoodItem, index: number, isAI: boolean = false) => (
    <TouchableOpacity
      key={isAI ? 'ai-result' : index}
      style={[styles.foodCard, isAI && styles.aiFoodCard]}
      onPress={() => handleSelectFood(food)}
    >
      <View style={[styles.foodIcon, isAI && styles.aiFoodIcon]}>
        <Ionicons name={isAI ? 'sparkles' : 'nutrition'} size={24} color={isAI ? '#5E5CE6' : '#007AFF'} />
      </View>
      <View style={styles.foodInfo}>
        <View style={styles.foodNameRow}>
          <Text style={styles.foodName}>{food.name}</Text>
          {isAI && <Text style={styles.aiLabel}>AI</Text>}
        </View>
        <Text style={styles.foodServing}>{food.serving}</Text>
        <View style={styles.nutritionRow}>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{food.calories}</Text>
            <Text style={styles.nutritionLabel}>cal</Text>
          </View>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{food.protein}g</Text>
            <Text style={styles.nutritionLabel}>protein</Text>
          </View>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{food.carbs}g</Text>
            <Text style={styles.nutritionLabel}>carbs</Text>
          </View>
          <View style={styles.nutritionItem}>
            <Text style={styles.nutritionValue}>{food.fat}g</Text>
            <Text style={styles.nutritionLabel}>fat</Text>
          </View>
        </View>
      </View>
      <Ionicons name="add-circle" size={28} color={isAI ? '#5E5CE6' : '#007AFF'} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        style={styles.flex} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Search Food</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color="#999" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for food..."
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#666" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Search Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Ionicons name="search" size={18} color="#FFF" />
            <Text style={styles.searchButtonText}>Database</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.searchButton, styles.aiButton]} 
            onPress={handleAILookup}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color="#FFF" />
                <Text style={styles.searchButtonText}>AI Lookup</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Meal Type Selector */}
        <View style={styles.mealSelector}>
          <Text style={styles.mealLabel}>Log as:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['breakfast', 'lunch', 'dinner', 'snack'].map((meal) => (
              <TouchableOpacity
                key={meal}
                style={[
                  styles.mealChip,
                  selectedMeal === meal && styles.mealChipActive,
                ]}
                onPress={() => setSelectedMeal(meal)}
              >
                <Text
                  style={[
                    styles.mealChipText,
                    selectedMeal === meal && styles.mealChipTextActive,
                  ]}
                >
                  {meal}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView style={styles.scrollView}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
            </View>
          ) : (
            <>
              {/* AI Result */}
              {aiResult && (
                <View style={styles.resultsSection}>
                  <Text style={styles.resultsTitle}>
                    <Ionicons name="sparkles" size={16} color="#5E5CE6" /> AI Result
                  </Text>
                  {renderFoodCard(aiResult, 0, true)}
                </View>
              )}

              {/* Database Results */}
              {results.length > 0 ? (
                <View style={styles.resultsSection}>
                  <Text style={styles.resultsTitle}>Database Results</Text>
                  {results.map((food, index) => renderFoodCard(food, index))}
                </View>
              ) : !aiResult && (
                <View style={styles.emptyState}>
                  <Ionicons name="nutrition-outline" size={64} color="#666" />
                  <Text style={styles.emptyTitle}>Search for Food</Text>
                  <Text style={styles.emptyText}>
                    Search our database or use AI to find{'\n'}nutrition information for any food
                  </Text>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  flex: {
    flex: 1,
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
  placeholder: {
    width: 44,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFF',
    paddingVertical: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  searchButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  aiButton: {
    backgroundColor: '#5E5CE6',
  },
  searchButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  mealSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 12,
  },
  mealLabel: {
    color: '#999',
    fontSize: 14,
  },
  mealChip: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  mealChipActive: {
    backgroundColor: '#007AFF',
  },
  mealChipText: {
    color: '#999',
    fontSize: 14,
    textTransform: 'capitalize',
  },
  mealChipTextActive: {
    color: '#FFF',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  resultsSection: {
    padding: 20,
    paddingTop: 0,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
    marginBottom: 12,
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
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 16,
  },
  aiFoodCard: {
    borderWidth: 1,
    borderColor: '#5E5CE6',
    backgroundColor: '#1A1A2E',
  },
  foodIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiFoodIcon: {
    backgroundColor: 'rgba(94, 92, 230, 0.15)',
  },
  foodInfo: {
    flex: 1,
  },
  foodNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  aiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#5E5CE6',
    backgroundColor: 'rgba(94, 92, 230, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  foodServing: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
    marginBottom: 8,
  },
  nutritionRow: {
    flexDirection: 'row',
    gap: 16,
  },
  nutritionItem: {
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  nutritionLabel: {
    fontSize: 10,
    color: '#666',
  },
});
