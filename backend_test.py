#!/usr/bin/env python3
"""
FitForge Backend API Test Suite
Tests all core backend functionality including authentication, food tracking, AI features, and user stats.
"""

import requests
import json
import time
from datetime import datetime
import sys

# Configuration
BASE_URL = "https://great-fermat.preview.emergentagent.com/api"
TEST_USER_EMAIL = "testuser@fitforge.com"
TEST_USER_PASSWORD = "TestPassword123!"
TEST_USER_NAME = "Test User"

class FitForgeAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.access_token = None
        self.user_id = None
        self.test_results = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def make_request(self, method, endpoint, data=None, headers=None):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}{endpoint}"
        default_headers = {"Content-Type": "application/json"}
        
        if headers:
            default_headers.update(headers)
            
        if self.access_token and "Authorization" not in default_headers:
            default_headers["Authorization"] = f"Bearer {self.access_token}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=default_headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, json=data, headers=default_headers, timeout=30)
            elif method.upper() == "PUT":
                response = requests.put(url, json=data, headers=default_headers, timeout=30)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=default_headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
                
            return response
        except requests.exceptions.RequestException as e:
            return None, str(e)
    
    def test_health_check(self):
        """Test API health endpoint"""
        response = self.make_request("GET", "/health")
        
        if response is None:
            self.log_result("Health Check", False, "Failed to connect to API", "Connection error")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("status") == "OK":
                self.log_result("Health Check", True, "API is healthy")
                return True
            else:
                self.log_result("Health Check", False, "API returned unhealthy status", data)
                return False
        else:
            self.log_result("Health Check", False, f"Health check failed with status {response.status_code}", response.text)
            return False
    
    def test_user_registration(self):
        """Test user registration"""
        data = {
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD,
            "name": TEST_USER_NAME
        }
        
        response = self.make_request("POST", "/auth/register", data)
        
        if response is None:
            self.log_result("User Registration", False, "Failed to connect to registration endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("accessToken"):
                self.access_token = data["accessToken"]
                self.user_id = data["user"]["id"]
                self.log_result("User Registration", True, "User registered successfully")
                return True
            else:
                self.log_result("User Registration", False, "Registration response missing required fields", data)
                return False
        elif response.status_code == 400:
            # User might already exist, try login instead
            return self.test_user_login()
        else:
            self.log_result("User Registration", False, f"Registration failed with status {response.status_code}", response.text)
            return False
    
    def test_user_login(self):
        """Test user login"""
        data = {
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD
        }
        
        response = self.make_request("POST", "/auth/login", data)
        
        if response is None:
            self.log_result("User Login", False, "Failed to connect to login endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("accessToken"):
                self.access_token = data["accessToken"]
                self.user_id = data["user"]["id"]
                self.log_result("User Login", True, "User logged in successfully")
                return True
            else:
                self.log_result("User Login", False, "Login response missing required fields", data)
                return False
        else:
            self.log_result("User Login", False, f"Login failed with status {response.status_code}", response.text)
            return False
    
    def test_get_user_profile(self):
        """Test getting user profile"""
        if not self.access_token:
            self.log_result("Get User Profile", False, "No access token available")
            return False
            
        response = self.make_request("GET", "/users/profile")
        
        if response is None:
            self.log_result("Get User Profile", False, "Failed to connect to profile endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("user"):
                user = data["user"]
                if user.get("id") and user.get("email") and user.get("name"):
                    self.log_result("Get User Profile", True, "Profile retrieved successfully")
                    return True
                else:
                    self.log_result("Get User Profile", False, "Profile missing required fields", data)
                    return False
            else:
                self.log_result("Get User Profile", False, "Profile response invalid", data)
                return False
        else:
            self.log_result("Get User Profile", False, f"Profile request failed with status {response.status_code}", response.text)
            return False
    
    def test_log_food(self):
        """Test logging food"""
        if not self.access_token:
            self.log_result("Log Food", False, "No access token available")
            return False
            
        data = {
            "food_name": "Grilled Chicken Breast",
            "calories": 165,
            "protein": 31.0,
            "carbs": 0.0,
            "fat": 3.6,
            "serving_size": "100g",
            "meal_type": "lunch"
        }
        
        response = self.make_request("POST", "/food", data)
        
        if response is None:
            self.log_result("Log Food", False, "Failed to connect to food logging endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("log"):
                self.test_food_id = data["log"]["id"]
                self.log_result("Log Food", True, "Food logged successfully")
                return True
            else:
                self.log_result("Log Food", False, "Food logging response invalid", data)
                return False
        else:
            self.log_result("Log Food", False, f"Food logging failed with status {response.status_code}", response.text)
            return False
    
    def test_get_food_logs(self):
        """Test getting food logs"""
        if not self.access_token:
            self.log_result("Get Food Logs", False, "No access token available")
            return False
            
        response = self.make_request("GET", "/food")
        
        if response is None:
            self.log_result("Get Food Logs", False, "Failed to connect to food logs endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and "logs" in data:
                self.log_result("Get Food Logs", True, f"Retrieved {len(data['logs'])} food logs")
                return True
            else:
                self.log_result("Get Food Logs", False, "Food logs response invalid", data)
                return False
        else:
            self.log_result("Get Food Logs", False, f"Get food logs failed with status {response.status_code}", response.text)
            return False
    
    def test_get_calorie_summary(self):
        """Test getting calorie summary"""
        if not self.access_token:
            self.log_result("Get Calorie Summary", False, "No access token available")
            return False
            
        response = self.make_request("GET", "/food/summary")
        
        if response is None:
            self.log_result("Get Calorie Summary", False, "Failed to connect to calorie summary endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("summary"):
                summary = data["summary"]
                required_fields = ["consumed", "burned", "net", "goal", "remaining"]
                if all(field in summary for field in required_fields):
                    self.log_result("Get Calorie Summary", True, f"Summary: {summary['consumed']} consumed, {summary['goal']} goal, {summary['remaining']} remaining")
                    return True
                else:
                    self.log_result("Get Calorie Summary", False, "Summary missing required fields", data)
                    return False
            else:
                self.log_result("Get Calorie Summary", False, "Calorie summary response invalid", data)
                return False
        else:
            self.log_result("Get Calorie Summary", False, f"Calorie summary failed with status {response.status_code}", response.text)
            return False
    
    def test_update_calorie_goal(self):
        """Test updating calorie goal"""
        if not self.access_token:
            self.log_result("Update Calorie Goal", False, "No access token available")
            return False
            
        data = {"goal": 2200}
        
        response = self.make_request("PUT", "/food/goal", data)
        
        if response is None:
            self.log_result("Update Calorie Goal", False, "Failed to connect to calorie goal endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("goal") == 2200:
                self.log_result("Update Calorie Goal", True, "Calorie goal updated successfully")
                return True
            else:
                self.log_result("Update Calorie Goal", False, "Calorie goal update response invalid", data)
                return False
        else:
            self.log_result("Update Calorie Goal", False, f"Calorie goal update failed with status {response.status_code}", response.text)
            return False
    
    def test_ai_food_lookup(self):
        """Test AI food lookup"""
        if not self.access_token:
            self.log_result("AI Food Lookup", False, "No access token available")
            return False
            
        data = {"food_name": "apple"}
        
        response = self.make_request("POST", "/ai/food-lookup", data)
        
        if response is None:
            self.log_result("AI Food Lookup", False, "Failed to connect to AI food lookup endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("nutrition"):
                nutrition = data["nutrition"]
                required_fields = ["name", "calories", "protein", "carbs", "fat"]
                if all(field in nutrition for field in required_fields):
                    self.log_result("AI Food Lookup", True, f"Found nutrition for {nutrition['name']}: {nutrition['calories']} calories")
                    return True
                else:
                    self.log_result("AI Food Lookup", False, "Nutrition data missing required fields", data)
                    return False
            else:
                self.log_result("AI Food Lookup", False, "AI food lookup response invalid", data)
                return False
        else:
            self.log_result("AI Food Lookup", False, f"AI food lookup failed with status {response.status_code}", response.text)
            return False
    
    def test_ai_workout_generation(self):
        """Test AI workout generation"""
        if not self.access_token:
            self.log_result("AI Workout Generation", False, "No access token available")
            return False
            
        data = {
            "name": "Morning Strength Training",
            "fitness_goal": "Build Muscle",
            "equipment": "none",
            "duration": 30,
            "fitness_level": "intermediate"
        }
        
        response = self.make_request("POST", "/ai/generate-workout", data)
        
        if response is None:
            self.log_result("AI Workout Generation", False, "Failed to connect to AI workout generation endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("workout"):
                workout = data["workout"]
                if workout.get("id") and workout.get("exercises"):
                    self.test_workout_id = workout["id"]
                    self.log_result("AI Workout Generation", True, f"Generated workout with {len(workout['exercises'])} exercises")
                    return True
                else:
                    self.log_result("AI Workout Generation", False, "Workout missing required fields", data)
                    return False
            else:
                self.log_result("AI Workout Generation", False, "AI workout generation response invalid", data)
                return False
        else:
            self.log_result("AI Workout Generation", False, f"AI workout generation failed with status {response.status_code}", response.text)
            return False
    
    def test_get_user_ai_workouts(self):
        """Test getting user's AI generated workouts"""
        if not self.access_token:
            self.log_result("Get User AI Workouts", False, "No access token available")
            return False
            
        response = self.make_request("GET", "/workouts/user/ai")
        
        if response is None:
            self.log_result("Get User AI Workouts", False, "Failed to connect to user AI workouts endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and "workouts" in data:
                self.log_result("Get User AI Workouts", True, f"Retrieved {len(data['workouts'])} AI workouts")
                return True
            else:
                self.log_result("Get User AI Workouts", False, "User AI workouts response invalid", data)
                return False
        else:
            self.log_result("Get User AI Workouts", False, f"Get user AI workouts failed with status {response.status_code}", response.text)
            return False
    
    def test_get_user_stats(self):
        """Test getting user stats"""
        if not self.access_token:
            self.log_result("Get User Stats", False, "No access token available")
            return False
            
        response = self.make_request("GET", "/users/stats")
        
        if response is None:
            self.log_result("Get User Stats", False, "Failed to connect to user stats endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("stats"):
                stats = data["stats"]
                required_fields = ["currentStreak", "totalWorkouts", "workoutsThisWeek", "totalCalories"]
                if all(field in stats for field in required_fields):
                    self.log_result("Get User Stats", True, f"Stats: {stats['currentStreak']} streak, {stats['totalWorkouts']} total workouts")
                    return True
                else:
                    self.log_result("Get User Stats", False, "Stats missing required fields", data)
                    return False
            else:
                self.log_result("Get User Stats", False, "User stats response invalid", data)
                return False
        else:
            self.log_result("Get User Stats", False, f"Get user stats failed with status {response.status_code}", response.text)
            return False
    
    def test_delete_food_log(self):
        """Test deleting a food log"""
        if not self.access_token:
            self.log_result("Delete Food Log", False, "No access token available")
            return False
            
        if not hasattr(self, 'test_food_id'):
            self.log_result("Delete Food Log", False, "No food log ID available for deletion")
            return False
            
        response = self.make_request("DELETE", f"/food/{self.test_food_id}")
        
        if response is None:
            self.log_result("Delete Food Log", False, "Failed to connect to delete food log endpoint")
            return False
            
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                self.log_result("Delete Food Log", True, "Food log deleted successfully")
                return True
            else:
                self.log_result("Delete Food Log", False, "Delete food log response invalid", data)
                return False
        else:
            self.log_result("Delete Food Log", False, f"Delete food log failed with status {response.status_code}", response.text)
            return False
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting FitForge Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test sequence
        tests = [
            self.test_health_check,
            self.test_user_registration,
            self.test_get_user_profile,
            self.test_log_food,
            self.test_get_food_logs,
            self.test_get_calorie_summary,
            self.test_update_calorie_goal,
            self.test_ai_food_lookup,
            self.test_ai_workout_generation,
            self.test_get_user_ai_workouts,
            self.test_get_user_stats,
            self.test_delete_food_log,
        ]
        
        passed = 0
        failed = 0
        
        for test in tests:
            try:
                if test():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                self.log_result(test.__name__, False, f"Test threw exception: {str(e)}")
                failed += 1
            
            # Small delay between tests
            time.sleep(0.5)
        
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {passed} passed, {failed} failed")
        
        if failed > 0:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"   - {result['test']}: {result['message']}")
        
        return failed == 0

def main():
    """Main test runner"""
    tester = FitForgeAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_results_detailed.json', 'w') as f:
        json.dump(tester.test_results, f, indent=2)
    
    print(f"\n📝 Detailed results saved to: /app/test_results_detailed.json")
    
    if success:
        print("🎉 All tests passed!")
        sys.exit(0)
    else:
        print("💥 Some tests failed!")
        sys.exit(1)

if __name__ == "__main__":
    main()