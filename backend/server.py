from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import bcrypt
import jwt
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'fitforge_db')]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'fitforge_jwt_secret_key_2025')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="FitForge API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============= MODELS =============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfile(BaseModel):
    id: str
    email: str
    name: str
    age: Optional[int] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    fitness_goal: Optional[str] = None
    daily_calorie_goal: int = 2000
    created_at: datetime

class FoodLogCreate(BaseModel):
    food_name: str
    calories: int
    protein: Optional[float] = None
    carbs: Optional[float] = None
    fat: Optional[float] = None
    serving_size: Optional[str] = None
    meal_type: str = "snack"

class FoodLog(BaseModel):
    id: str
    user_id: str
    food_name: str
    calories: int
    protein: Optional[float] = None
    carbs: Optional[float] = None
    fat: Optional[float] = None
    serving_size: Optional[str] = None
    meal_type: str
    logged_at: datetime

class WorkoutLogCreate(BaseModel):
    workout_id: str
    workout_name: str
    duration: int
    calories_burned: int
    notes: Optional[str] = None

class WorkoutLog(BaseModel):
    id: str
    user_id: str
    workout_id: str
    workout_name: str
    duration: int
    calories_burned: int
    notes: Optional[str] = None
    completed_at: datetime

class AIWorkoutRequest(BaseModel):
    name: str
    fitness_goal: str
    equipment: str = "none"
    duration: int
    fitness_level: str

class AIFoodLookupRequest(BaseModel):
    food_name: str

class CalorieGoalUpdate(BaseModel):
    goal: int

class WeightLogCreate(BaseModel):
    weight: float
    notes: Optional[str] = None

class DietPreference(BaseModel):
    diet_type: str  # "vegetarian", "non-vegetarian", "vegan"
    protein_goal: Optional[float] = None  # grams per day

class AIDietRequest(BaseModel):
    diet_type: str = "non-vegetarian"  # vegetarian, non-vegetarian, vegan
    meals_per_day: int = 3

# ============= HELPER FUNCTIONS =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============= AUTH ROUTES =============

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "daily_calorie_goal": 2000,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    await db.users.insert_one(user)
    
    # Create initial streak
    await db.streaks.insert_one({
        "user_id": user_id,
        "current_streak": 0,
        "longest_streak": 0,
        "last_workout_date": None
    })
    
    token = create_token(user_id)
    refresh_token = create_token(user_id)  # In production, use different secret
    return {
        "success": True,
        "message": "Registration successful",
        "accessToken": token,
        "refreshToken": refresh_token,
        "user": {"id": user_id, "email": user_data.email, "name": user_data.name}
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    refresh_token = create_token(user["id"])  # In production, use different secret
    return {
        "success": True,
        "accessToken": token,
        "refreshToken": refresh_token,
        "user": {"id": user["id"], "email": user["email"], "name": user["name"]}
    }

# ============= USER ROUTES =============

@api_router.get("/users/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    return {
        "success": True,
        "user": {
            "id": current_user["id"],
            "email": current_user["email"],
            "name": current_user["name"],
            "age": current_user.get("age"),
            "height": current_user.get("height"),
            "weight": current_user.get("weight"),
            "fitness_goal": current_user.get("fitness_goal"),
            "daily_calorie_goal": current_user.get("daily_calorie_goal", 2000)
        }
    }

@api_router.put("/users/profile")
async def update_profile(updates: dict, current_user: dict = Depends(get_current_user)):
    allowed_fields = ["name", "age", "height", "weight", "fitness_goal", "daily_calorie_goal"]
    update_data = {k: v for k, v in updates.items() if k in allowed_fields}
    update_data["updated_at"] = datetime.utcnow()
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    return {"success": True, "message": "Profile updated"}

class OnboardingData(BaseModel):
    age: int
    height: float
    weight: float
    fitness_goal: str

@api_router.post("/users/onboarding")
async def complete_onboarding(data: OnboardingData, current_user: dict = Depends(get_current_user)):
    update_data = {
        "age": data.age,
        "height": data.height,
        "weight": data.weight,
        "fitness_goal": data.fitness_goal,
        "updated_at": datetime.utcnow()
    }
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    
    # Return updated user
    updated_user = await db.users.find_one({"id": current_user["id"]})
    return {
        "success": True,
        "message": "Onboarding completed",
        "user": {
            "id": updated_user["id"],
            "email": updated_user["email"],
            "name": updated_user["name"],
            "age": updated_user.get("age"),
            "height": updated_user.get("height"),
            "weight": updated_user.get("weight"),
            "fitness_goal": updated_user.get("fitness_goal"),
            "daily_calorie_goal": updated_user.get("daily_calorie_goal", 2000)
        }
    }

@api_router.get("/users/stats")
async def get_user_stats(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    
    # Get streak
    streak = await db.streaks.find_one({"user_id": user_id})
    
    # Get total workouts
    total_workouts = await db.workout_logs.count_documents({"user_id": user_id})
    
    # Get workouts this week
    week_ago = datetime.utcnow() - timedelta(days=7)
    workouts_this_week = await db.workout_logs.count_documents({
        "user_id": user_id,
        "completed_at": {"$gte": week_ago}
    })
    
    # Get total calories burned
    pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": None, "total": {"$sum": "$calories_burned"}}}
    ]
    result = await db.workout_logs.aggregate(pipeline).to_list(1)
    total_calories = result[0]["total"] if result else 0
    
    return {
        "success": True,
        "stats": {
            "currentStreak": streak.get("current_streak", 0) if streak else 0,
            "longestStreak": streak.get("longest_streak", 0) if streak else 0,
            "totalWorkouts": total_workouts,
            "workoutsThisWeek": workouts_this_week,
            "totalCalories": total_calories
        }
    }

# ============= FOOD/CALORIE ROUTES =============

@api_router.post("/food")
async def log_food(food_data: FoodLogCreate, current_user: dict = Depends(get_current_user)):
    food_log = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "food_name": food_data.food_name,
        "calories": food_data.calories,
        "protein": food_data.protein,
        "carbs": food_data.carbs,
        "fat": food_data.fat,
        "serving_size": food_data.serving_size,
        "meal_type": food_data.meal_type,
        "logged_at": datetime.utcnow()
    }
    await db.food_logs.insert_one(food_log)
    # Remove MongoDB _id field before returning
    food_log.pop("_id", None)
    return {"success": True, "message": "Food logged successfully", "log": food_log}

@api_router.get("/food")
async def get_food_logs(date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    
    if date:
        # Parse date and get logs for that day
        try:
            target_date = datetime.strptime(date, "%Y-%m-%d")
            next_day = target_date + timedelta(days=1)
            query = {
                "user_id": user_id,
                "logged_at": {"$gte": target_date, "$lt": next_day}
            }
        except ValueError:
            query = {"user_id": user_id}
    else:
        # Get last 30 days
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        query = {"user_id": user_id, "logged_at": {"$gte": thirty_days_ago}}
    
    logs = await db.food_logs.find(query, {"_id": 0}).sort("logged_at", -1).to_list(100)
    return {"success": True, "logs": logs}

@api_router.get("/food/summary")
async def get_calorie_summary(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    tomorrow = today + timedelta(days=1)
    
    # Get food consumed today
    food_pipeline = [
        {"$match": {"user_id": user_id, "logged_at": {"$gte": today, "$lt": tomorrow}}},
        {"$group": {
            "_id": None,
            "total_calories": {"$sum": "$calories"},
            "total_protein": {"$sum": {"$ifNull": ["$protein", 0]}},
            "total_carbs": {"$sum": {"$ifNull": ["$carbs", 0]}},
            "total_fat": {"$sum": {"$ifNull": ["$fat", 0]}},
            "meal_count": {"$sum": 1}
        }}
    ]
    food_result = await db.food_logs.aggregate(food_pipeline).to_list(1)
    
    # Get calories burned today
    workout_pipeline = [
        {"$match": {"user_id": user_id, "completed_at": {"$gte": today, "$lt": tomorrow}}},
        {"$group": {"_id": None, "total_burned": {"$sum": "$calories_burned"}}}
    ]
    workout_result = await db.workout_logs.aggregate(workout_pipeline).to_list(1)
    
    consumed = food_result[0]["total_calories"] if food_result else 0
    protein = food_result[0]["total_protein"] if food_result else 0
    carbs = food_result[0]["total_carbs"] if food_result else 0
    fat = food_result[0]["total_fat"] if food_result else 0
    meal_count = food_result[0]["meal_count"] if food_result else 0
    burned = workout_result[0]["total_burned"] if workout_result else 0
    
    goal = current_user.get("daily_calorie_goal", 2000)
    net = consumed - burned
    remaining = goal - net
    
    return {
        "success": True,
        "summary": {
            "consumed": consumed,
            "burned": burned,
            "net": net,
            "goal": goal,
            "remaining": remaining,
            "protein": protein,
            "carbs": carbs,
            "fat": fat,
            "meal_count": meal_count
        }
    }

@api_router.delete("/food/{food_id}")
async def delete_food_log(food_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.food_logs.delete_one({"id": food_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Food log not found")
    return {"success": True, "message": "Food log deleted"}

@api_router.put("/food/goal")
async def update_calorie_goal(goal_data: CalorieGoalUpdate, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"daily_calorie_goal": goal_data.goal}}
    )
    return {"success": True, "message": "Calorie goal updated", "goal": goal_data.goal}

# ============= WEIGHT LOGGING =============

@api_router.post("/logs/weight")
async def log_weight(weight_data: WeightLogCreate, current_user: dict = Depends(get_current_user)):
    log_id = str(uuid.uuid4())
    weight_log = {
        "id": log_id,
        "user_id": current_user["id"],
        "weight": weight_data.weight,
        "notes": weight_data.notes,
        "logged_at": datetime.utcnow()
    }
    await db.weight_logs.insert_one(weight_log)
    
    # Also update user's current weight
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"weight": weight_data.weight, "updated_at": datetime.utcnow()}}
    )
    
    return {
        "success": True, 
        "message": "Weight logged successfully", 
        "log": {
            "id": log_id,
            "user_id": current_user["id"],
            "weight": weight_data.weight,
            "notes": weight_data.notes,
            "logged_at": weight_log["logged_at"].isoformat()
        }
    }

@api_router.get("/logs/weight")
async def get_weight_logs(current_user: dict = Depends(get_current_user)):
    logs = await db.weight_logs.find(
        {"user_id": current_user["id"]}, 
        {"_id": 0}
    ).sort("logged_at", -1).to_list(100)
    return {"success": True, "logs": logs}

# ============= USER DIET PREFERENCE =============

@api_router.put("/users/diet-preference")
async def update_diet_preference(pref: DietPreference, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {
            "diet_type": pref.diet_type,
            "protein_goal": pref.protein_goal,
            "updated_at": datetime.utcnow()
        }}
    )
    return {"success": True, "message": "Diet preference updated"}

# ============= AI DIET GENERATOR =============

@api_router.post("/ai/generate-diet")
async def generate_ai_diet(request: AIDietRequest, current_user: dict = Depends(get_current_user)):
    """Generate personalized diet plan based on user's profile"""
    
    # Get user data
    user = current_user
    weight = user.get("weight", 70)
    height = user.get("height", 170)
    age = user.get("age", 25)
    fitness_goal = user.get("fitness_goal", "General Fitness")
    calorie_goal = user.get("daily_calorie_goal", 2000)
    
    # Calculate BMI
    height_m = height / 100
    bmi = weight / (height_m * height_m) if height_m > 0 else 22
    
    # Calculate protein needs (based on fitness goal)
    if "Muscle" in fitness_goal or "Stronger" in fitness_goal:
        protein_per_kg = 1.8  # Higher for muscle building
    elif "Weight" in fitness_goal:
        protein_per_kg = 1.5  # Moderate for weight loss
    else:
        protein_per_kg = 1.2  # Standard
    
    daily_protein = int(weight * protein_per_kg)
    daily_carbs = int((calorie_goal * 0.45) / 4)  # 45% of calories from carbs
    daily_fat = int((calorie_goal * 0.25) / 9)  # 25% of calories from fat
    
    # Food databases by diet type
    veg_proteins = [
        {"name": "Paneer", "protein": 18, "calories": 265, "serving": "100g"},
        {"name": "Greek Yogurt", "protein": 10, "calories": 59, "serving": "100g"},
        {"name": "Lentils (Dal)", "protein": 9, "calories": 116, "serving": "100g cooked"},
        {"name": "Chickpeas", "protein": 9, "calories": 164, "serving": "100g"},
        {"name": "Tofu", "protein": 8, "calories": 76, "serving": "100g"},
        {"name": "Cottage Cheese", "protein": 11, "calories": 98, "serving": "100g"},
        {"name": "Quinoa", "protein": 4, "calories": 120, "serving": "100g cooked"},
        {"name": "Eggs", "protein": 13, "calories": 155, "serving": "2 large"},
        {"name": "Milk", "protein": 3.4, "calories": 42, "serving": "100ml"},
        {"name": "Almonds", "protein": 21, "calories": 579, "serving": "100g"},
    ]
    
    nonveg_proteins = [
        {"name": "Chicken Breast", "protein": 31, "calories": 165, "serving": "100g"},
        {"name": "Salmon", "protein": 20, "calories": 208, "serving": "100g"},
        {"name": "Eggs", "protein": 13, "calories": 155, "serving": "2 large"},
        {"name": "Tuna", "protein": 29, "calories": 132, "serving": "100g"},
        {"name": "Lean Beef", "protein": 26, "calories": 250, "serving": "100g"},
        {"name": "Turkey Breast", "protein": 29, "calories": 135, "serving": "100g"},
        {"name": "Shrimp", "protein": 24, "calories": 99, "serving": "100g"},
        {"name": "Greek Yogurt", "protein": 10, "calories": 59, "serving": "100g"},
        {"name": "Cottage Cheese", "protein": 11, "calories": 98, "serving": "100g"},
    ]
    
    vegan_proteins = [
        {"name": "Tofu", "protein": 8, "calories": 76, "serving": "100g"},
        {"name": "Tempeh", "protein": 19, "calories": 193, "serving": "100g"},
        {"name": "Lentils", "protein": 9, "calories": 116, "serving": "100g cooked"},
        {"name": "Chickpeas", "protein": 9, "calories": 164, "serving": "100g"},
        {"name": "Black Beans", "protein": 9, "calories": 132, "serving": "100g"},
        {"name": "Quinoa", "protein": 4, "calories": 120, "serving": "100g cooked"},
        {"name": "Edamame", "protein": 11, "calories": 121, "serving": "100g"},
        {"name": "Peanut Butter", "protein": 25, "calories": 588, "serving": "100g"},
        {"name": "Seitan", "protein": 25, "calories": 370, "serving": "100g"},
    ]
    
    carb_sources = [
        {"name": "Brown Rice", "carbs": 23, "calories": 111, "serving": "100g cooked"},
        {"name": "Oatmeal", "carbs": 27, "calories": 158, "serving": "100g cooked"},
        {"name": "Sweet Potato", "carbs": 20, "calories": 86, "serving": "100g"},
        {"name": "Whole Wheat Bread", "carbs": 41, "calories": 247, "serving": "100g"},
        {"name": "Banana", "carbs": 23, "calories": 89, "serving": "1 medium"},
        {"name": "Quinoa", "carbs": 21, "calories": 120, "serving": "100g cooked"},
    ]
    
    healthy_fats = [
        {"name": "Avocado", "fat": 15, "calories": 160, "serving": "100g"},
        {"name": "Olive Oil", "fat": 14, "calories": 119, "serving": "1 tbsp"},
        {"name": "Almonds", "fat": 50, "calories": 579, "serving": "100g"},
        {"name": "Chia Seeds", "fat": 31, "calories": 486, "serving": "100g"},
        {"name": "Peanut Butter", "fat": 50, "calories": 588, "serving": "100g"},
    ]
    
    # Select protein sources based on diet type
    if request.diet_type == "vegetarian":
        proteins = veg_proteins
    elif request.diet_type == "vegan":
        proteins = vegan_proteins
    else:
        proteins = nonveg_proteins
    
    # Generate meal plan
    meals_per_day = request.meals_per_day
    calories_per_meal = calorie_goal // meals_per_day
    protein_per_meal = daily_protein // meals_per_day
    
    import random
    
    meal_plan = []
    meal_names = ["Breakfast", "Lunch", "Dinner", "Snack 1", "Snack 2"]
    
    for i in range(meals_per_day):
        meal_name = meal_names[i] if i < len(meal_names) else f"Meal {i+1}"
        
        # Select foods for this meal
        protein_food = random.choice(proteins)
        carb_food = random.choice(carb_sources)
        fat_food = random.choice(healthy_fats)
        
        meal = {
            "meal": meal_name,
            "foods": [
                {**protein_food, "category": "protein"},
                {**carb_food, "category": "carbs"},
            ],
            "estimated_calories": protein_food["calories"] + carb_food["calories"],
            "estimated_protein": protein_food["protein"] + carb_food.get("protein", 0),
        }
        
        # Add fat source to some meals
        if i < 2:  # Breakfast and Lunch
            meal["foods"].append({**fat_food, "category": "fat"})
            meal["estimated_calories"] += fat_food["calories"]
        
        meal_plan.append(meal)
    
    # Save diet plan to database
    diet_plan = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "diet_type": request.diet_type,
        "bmi": round(bmi, 1),
        "daily_targets": {
            "calories": calorie_goal,
            "protein": daily_protein,
            "carbs": daily_carbs,
            "fat": daily_fat
        },
        "meals": meal_plan,
        "tips": [
            f"Aim for {daily_protein}g protein daily to meet your {fitness_goal} goal",
            "Drink at least 8 glasses of water daily",
            "Eat protein with every meal to maintain muscle mass",
            f"Your BMI is {round(bmi, 1)} - {'keep maintaining!' if 18.5 <= bmi <= 24.9 else 'adjust portions based on goal'}",
        ],
        "created_at": datetime.utcnow()
    }
    
    await db.diet_plans.insert_one(diet_plan)
    
    # Remove _id before returning
    diet_plan.pop("_id", None)
    
    return {
        "success": True,
        "message": "Diet plan generated successfully",
        "diet_plan": diet_plan
    }

@api_router.get("/ai/diet-plan")
async def get_diet_plan(current_user: dict = Depends(get_current_user)):
    """Get user's latest diet plan"""
    plan = await db.diet_plans.find_one(
        {"user_id": current_user["id"]},
        {"_id": 0},
        sort=[("created_at", -1)]
    )
    
    if not plan:
        return {"success": False, "message": "No diet plan found. Generate one first."}
    
    return {"success": True, "diet_plan": plan}

@api_router.post("/ai/food-lookup")
async def ai_food_lookup(request: AIFoodLookupRequest, current_user: dict = Depends(get_current_user)):
    """Get nutrition info for food using free Hugging Face AI"""
    food_name = request.food_name
    
    # Use Hugging Face Inference API (free tier)
    API_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2"
    
    prompt = f"""<s>[INST] Provide nutritional information for "{food_name}" per standard serving. 
Return ONLY a JSON object with no other text:
{{"name": "food name", "calories": number, "protein": number, "carbs": number, "fat": number, "serving": "serving size"}}
[/INST]"""

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                API_URL,
                json={
                    "inputs": prompt,
                    "parameters": {"max_new_tokens": 200, "temperature": 0.3, "return_full_text": False}
                },
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                result = response.json()
                if isinstance(result, list) and len(result) > 0:
                    text = result[0].get("generated_text", "")
                    # Try to extract JSON from response
                    import json
                    import re
                    
                    # Find JSON in response
                    json_match = re.search(r'\{[^}]+\}', text)
                    if json_match:
                        try:
                            nutrition_data = json.loads(json_match.group())
                            return {"success": True, "nutrition": nutrition_data}
                        except json.JSONDecodeError:
                            pass
    except Exception as e:
        logger.error(f"AI food lookup error: {e}")
    
    # Fallback to common food database
    common_foods = {
        "apple": {"name": "Apple", "calories": 95, "protein": 0.5, "carbs": 25, "fat": 0.3, "serving": "1 medium"},
        "banana": {"name": "Banana", "calories": 105, "protein": 1.3, "carbs": 27, "fat": 0.4, "serving": "1 medium"},
        "chicken breast": {"name": "Chicken Breast", "calories": 165, "protein": 31, "carbs": 0, "fat": 3.6, "serving": "100g"},
        "rice": {"name": "White Rice", "calories": 206, "protein": 4.3, "carbs": 45, "fat": 0.4, "serving": "1 cup cooked"},
        "egg": {"name": "Egg", "calories": 78, "protein": 6, "carbs": 0.6, "fat": 5, "serving": "1 large"},
        "bread": {"name": "Bread", "calories": 79, "protein": 2.7, "carbs": 15, "fat": 1, "serving": "1 slice"},
        "milk": {"name": "Milk", "calories": 103, "protein": 8, "carbs": 12, "fat": 2.4, "serving": "1 cup"},
        "salmon": {"name": "Salmon", "calories": 208, "protein": 20, "carbs": 0, "fat": 13, "serving": "100g"},
        "pasta": {"name": "Pasta", "calories": 220, "protein": 8, "carbs": 43, "fat": 1.3, "serving": "1 cup cooked"},
        "pizza": {"name": "Pizza", "calories": 285, "protein": 12, "carbs": 36, "fat": 10, "serving": "1 slice"},
        "burger": {"name": "Burger", "calories": 354, "protein": 20, "carbs": 29, "fat": 17, "serving": "1 burger"},
        "salad": {"name": "Garden Salad", "calories": 35, "protein": 2, "carbs": 7, "fat": 0.3, "serving": "1 cup"},
        "orange": {"name": "Orange", "calories": 62, "protein": 1.2, "carbs": 15, "fat": 0.2, "serving": "1 medium"},
        "yogurt": {"name": "Greek Yogurt", "calories": 100, "protein": 17, "carbs": 6, "fat": 0.7, "serving": "170g"},
        "oatmeal": {"name": "Oatmeal", "calories": 158, "protein": 6, "carbs": 27, "fat": 3, "serving": "1 cup cooked"},
    }
    
    search_key = food_name.lower()
    for key, data in common_foods.items():
        if key in search_key or search_key in key:
            return {"success": True, "nutrition": data, "source": "database"}
    
    # Default estimation
    return {
        "success": True,
        "nutrition": {
            "name": food_name.title(),
            "calories": 150,
            "protein": 5,
            "carbs": 20,
            "fat": 5,
            "serving": "1 serving"
        },
        "source": "estimated",
        "message": "Nutrition values are estimated. Please verify."
    }

# ============= WORKOUT ROUTES =============

@api_router.get("/workouts")
async def get_workouts(current_user: dict = Depends(get_current_user)):
    # Get pre-defined workouts (exclude _id)
    predefined = await db.workouts.find({"is_custom": {"$ne": True}}, {"_id": 0}).to_list(50)
    # Get user's custom workouts
    custom = await db.workouts.find({
        "created_by": current_user["id"],
        "is_custom": True
    }, {"_id": 0}).to_list(50)
    
    return {"success": True, "workouts": predefined + custom}

@api_router.get("/workouts/{workout_id}")
async def get_workout(workout_id: str, current_user: dict = Depends(get_current_user)):
    workout = await db.workouts.find_one({"id": workout_id}, {"_id": 0})
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")
    
    # Get exercises for this workout (exclude _id)
    exercises = await db.workout_exercises.find({"workout_id": workout_id}, {"_id": 0}).sort("order_index", 1).to_list(50)
    workout["exercises"] = exercises if exercises else workout.get("exercises", [])
    
    return {"success": True, "workout": workout}

@api_router.get("/workouts/user/ai")
async def get_user_ai_workouts(current_user: dict = Depends(get_current_user)):
    workouts = await db.workouts.find({
        "created_by": current_user["id"],
        "is_ai_generated": True
    }, {"_id": 0}).sort("created_at", -1).to_list(50)
    
    return {"success": True, "workouts": workouts}

# ============= WORKOUT LOGS =============

@api_router.post("/logs/workout")
async def log_workout(log_data: WorkoutLogCreate, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    
    workout_log = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "workout_id": log_data.workout_id,
        "workout_name": log_data.workout_name,
        "duration": log_data.duration,
        "calories_burned": log_data.calories_burned,
        "notes": log_data.notes,
        "completed_at": datetime.utcnow()
    }
    await db.workout_logs.insert_one(workout_log)
    
    # Update streak
    today = datetime.utcnow().date()
    streak = await db.streaks.find_one({"user_id": user_id})
    
    if streak:
        last_workout = streak.get("last_workout_date")
        current_streak = streak.get("current_streak", 0)
        longest_streak = streak.get("longest_streak", 0)
        
        if last_workout:
            if isinstance(last_workout, datetime):
                last_workout = last_workout.date()
            days_diff = (today - last_workout).days
            
            if days_diff == 1:
                current_streak += 1
            elif days_diff > 1:
                current_streak = 1
            # Same day - no change
        else:
            current_streak = 1
        
        longest_streak = max(longest_streak, current_streak)
        
        await db.streaks.update_one(
            {"user_id": user_id},
            {"$set": {
                "current_streak": current_streak,
                "longest_streak": longest_streak,
                "last_workout_date": datetime.utcnow()
            }}
        )
    
    return {"success": True, "message": "Workout logged", "log": workout_log}

@api_router.get("/logs/workout")
async def get_workout_logs(current_user: dict = Depends(get_current_user)):
    logs = await db.workout_logs.find({"user_id": current_user["id"]}).sort("completed_at", -1).to_list(100)
    return {"success": True, "logs": logs}

# ============= AI WORKOUT GENERATION =============

@api_router.post("/ai/generate-workout")
async def generate_ai_workout(request: AIWorkoutRequest, current_user: dict = Depends(get_current_user)):
    """Generate a workout using free Hugging Face AI"""
    
    # Template exercises based on equipment and goal
    exercises_db = {
        "none": {
            "Build Muscle": [
                {"name": "Push-ups", "sets": 4, "reps": 15, "rest_seconds": 60, "muscle_group": "Chest", "instructions": "Start in plank. Lower chest to ground. Push back up."},
                {"name": "Diamond Push-ups", "sets": 3, "reps": 12, "rest_seconds": 60, "muscle_group": "Triceps", "instructions": "Hands together forming diamond. Lower and push up."},
                {"name": "Pike Push-ups", "sets": 3, "reps": 10, "rest_seconds": 60, "muscle_group": "Shoulders", "instructions": "Hips high, lower head toward ground."},
                {"name": "Bodyweight Squats", "sets": 4, "reps": 20, "rest_seconds": 60, "muscle_group": "Legs", "instructions": "Feet shoulder-width. Squat down, drive up."},
                {"name": "Lunges", "sets": 3, "reps": 12, "rest_seconds": 60, "muscle_group": "Legs", "instructions": "Step forward, lower back knee, return."},
                {"name": "Plank", "sets": 3, "reps": 45, "rest_seconds": 45, "muscle_group": "Core", "instructions": "Hold plank position. Keep body straight."},
            ],
            "Lose Weight": [
                {"name": "Burpees", "sets": 4, "reps": 10, "rest_seconds": 45, "muscle_group": "Full Body", "instructions": "Drop, push-up, jump up. Repeat quickly."},
                {"name": "Mountain Climbers", "sets": 4, "reps": 30, "rest_seconds": 30, "muscle_group": "Core", "instructions": "Plank position, alternate bringing knees to chest."},
                {"name": "Jump Squats", "sets": 3, "reps": 15, "rest_seconds": 45, "muscle_group": "Legs", "instructions": "Squat down, explode up into jump."},
                {"name": "High Knees", "sets": 3, "reps": 40, "rest_seconds": 30, "muscle_group": "Cardio", "instructions": "Run in place, knees high."},
                {"name": "Jumping Jacks", "sets": 3, "reps": 30, "rest_seconds": 30, "muscle_group": "Cardio", "instructions": "Jump feet out, arms up. Return."},
                {"name": "Plank Jacks", "sets": 3, "reps": 20, "rest_seconds": 45, "muscle_group": "Core", "instructions": "Plank position, jump feet out and in."},
            ],
            "Get Stronger": [
                {"name": "Archer Push-ups", "sets": 4, "reps": 8, "rest_seconds": 90, "muscle_group": "Chest", "instructions": "Wide push-up, shift weight to one arm."},
                {"name": "Pistol Squat Progression", "sets": 4, "reps": 6, "rest_seconds": 90, "muscle_group": "Legs", "instructions": "Single leg squat with support."},
                {"name": "Pull-up Negatives", "sets": 4, "reps": 5, "rest_seconds": 90, "muscle_group": "Back", "instructions": "Jump up, lower slowly over 5 seconds."},
                {"name": "Handstand Hold", "sets": 3, "reps": 20, "rest_seconds": 60, "muscle_group": "Shoulders", "instructions": "Against wall, hold handstand position."},
                {"name": "L-Sit Hold", "sets": 3, "reps": 15, "rest_seconds": 60, "muscle_group": "Core", "instructions": "Support body, legs straight out."},
            ],
            "Improve Endurance": [
                {"name": "Burpees", "sets": 5, "reps": 15, "rest_seconds": 30, "muscle_group": "Full Body", "instructions": "Drop, push-up, jump up. Maintain pace."},
                {"name": "Mountain Climbers", "sets": 5, "reps": 40, "rest_seconds": 20, "muscle_group": "Core", "instructions": "Fast pace, keep going."},
                {"name": "Jump Rope (imaginary)", "sets": 5, "reps": 60, "rest_seconds": 20, "muscle_group": "Cardio", "instructions": "Jump continuously for count."},
                {"name": "Squat Jumps", "sets": 4, "reps": 20, "rest_seconds": 30, "muscle_group": "Legs", "instructions": "Continuous jumping squats."},
                {"name": "Push-up to Plank", "sets": 4, "reps": 15, "rest_seconds": 30, "muscle_group": "Core", "instructions": "Push-up, then plank, alternate."},
            ],
        },
        "dumbbells": {
            "Build Muscle": [
                {"name": "Dumbbell Bench Press", "sets": 4, "reps": 10, "rest_seconds": 90, "muscle_group": "Chest", "instructions": "Lie on bench, press dumbbells up."},
                {"name": "Dumbbell Rows", "sets": 4, "reps": 10, "rest_seconds": 90, "muscle_group": "Back", "instructions": "Bend over, row dumbbell to hip."},
                {"name": "Dumbbell Shoulder Press", "sets": 4, "reps": 10, "rest_seconds": 90, "muscle_group": "Shoulders", "instructions": "Press dumbbells overhead."},
                {"name": "Goblet Squats", "sets": 4, "reps": 12, "rest_seconds": 90, "muscle_group": "Legs", "instructions": "Hold dumbbell at chest, squat."},
                {"name": "Dumbbell Lunges", "sets": 3, "reps": 10, "rest_seconds": 60, "muscle_group": "Legs", "instructions": "Hold dumbbells, lunge forward."},
                {"name": "Bicep Curls", "sets": 3, "reps": 12, "rest_seconds": 60, "muscle_group": "Arms", "instructions": "Curl dumbbells to shoulders."},
            ],
            "Lose Weight": [
                {"name": "Dumbbell Thrusters", "sets": 4, "reps": 12, "rest_seconds": 45, "muscle_group": "Full Body", "instructions": "Squat with dumbbells, press overhead."},
                {"name": "Dumbbell Swings", "sets": 4, "reps": 15, "rest_seconds": 45, "muscle_group": "Full Body", "instructions": "Swing dumbbell between legs, up to chest."},
                {"name": "Renegade Rows", "sets": 3, "reps": 10, "rest_seconds": 45, "muscle_group": "Back", "instructions": "Plank with dumbbells, row alternating."},
                {"name": "Dumbbell Burpees", "sets": 3, "reps": 10, "rest_seconds": 60, "muscle_group": "Full Body", "instructions": "Burpee holding dumbbells."},
                {"name": "Walking Lunges", "sets": 3, "reps": 20, "rest_seconds": 45, "muscle_group": "Legs", "instructions": "Lunge forward, walking motion."},
            ],
            "Get Stronger": [
                {"name": "Heavy Goblet Squats", "sets": 5, "reps": 6, "rest_seconds": 120, "muscle_group": "Legs", "instructions": "Heavy dumbbell, deep squat."},
                {"name": "Single Arm Dumbbell Press", "sets": 4, "reps": 6, "rest_seconds": 90, "muscle_group": "Chest", "instructions": "One arm press, heavy weight."},
                {"name": "Romanian Deadlifts", "sets": 4, "reps": 8, "rest_seconds": 90, "muscle_group": "Hamstrings", "instructions": "Hinge at hips, lower dumbbells."},
                {"name": "Weighted Pull-ups", "sets": 4, "reps": 5, "rest_seconds": 120, "muscle_group": "Back", "instructions": "Hold dumbbell between feet, pull up."},
            ],
            "Improve Endurance": [
                {"name": "Dumbbell Complex", "sets": 5, "reps": 10, "rest_seconds": 30, "muscle_group": "Full Body", "instructions": "Deadlift, row, clean, press, squat."},
                {"name": "Farmers Walk", "sets": 4, "reps": 40, "rest_seconds": 45, "muscle_group": "Full Body", "instructions": "Walk with heavy dumbbells."},
                {"name": "Dumbbell Step-ups", "sets": 4, "reps": 15, "rest_seconds": 30, "muscle_group": "Legs", "instructions": "Step up onto platform."},
            ],
        }
    }
    
    # Get appropriate exercises
    equipment_key = "none" if request.equipment in ["none", "bodyweight"] else "dumbbells"
    goal_key = request.fitness_goal if request.fitness_goal in exercises_db[equipment_key] else "Build Muscle"
    
    exercises = exercises_db.get(equipment_key, {}).get(goal_key, exercises_db["none"]["Build Muscle"])
    
    # Adjust for fitness level
    if request.fitness_level == "beginner":
        for ex in exercises:
            ex["sets"] = max(2, ex["sets"] - 1)
            ex["reps"] = int(ex["reps"] * 0.7)
    elif request.fitness_level == "advanced":
        for ex in exercises:
            ex["sets"] = ex["sets"] + 1
            ex["reps"] = int(ex["reps"] * 1.2)
    
    # Limit exercises based on duration
    max_exercises = min(len(exercises), request.duration // 8)
    selected_exercises = exercises[:max_exercises]
    
    # Create workout
    workout_id = str(uuid.uuid4())
    workout = {
        "id": workout_id,
        "name": request.name,
        "type": "strength" if "Muscle" in request.fitness_goal or "Stronger" in request.fitness_goal else "cardio",
        "difficulty": request.fitness_level,
        "duration": request.duration,
        "description": f"AI-generated {request.fitness_level} {request.fitness_goal.lower()} workout using {request.equipment}",
        "created_by": current_user["id"],
        "is_custom": True,
        "is_ai_generated": True,
        "exercises": selected_exercises,
        "created_at": datetime.utcnow()
    }
    
    await db.workouts.insert_one(workout)
    # Remove MongoDB _id field before returning
    workout.pop("_id", None)
    
    return {
        "success": True,
        "message": "Workout generated successfully",
        "workout": workout
    }

# ============= EXERCISES =============

@api_router.get("/exercises")
async def get_exercises():
    exercises = await db.exercises.find().to_list(100)
    return {"success": True, "exercises": exercises}

# ============= HEALTH CHECK =============

@api_router.get("/health")
async def health_check():
    return {"status": "OK", "service": "FitForge API", "timestamp": datetime.utcnow().isoformat()}

@app.get("/health")
async def root_health():
    return {"status": "OK", "service": "FitForge API", "timestamp": datetime.utcnow().isoformat()}

# Include the router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    # Seed default exercises if empty
    count = await db.exercises.count_documents({})
    if count == 0:
        default_exercises = [
            {"id": str(uuid.uuid4()), "name": "Push-ups", "muscle_group": "Chest", "equipment": "Bodyweight", "difficulty": "beginner", "instructions": "Start in plank position. Lower body until chest nearly touches floor. Push back up."},
            {"id": str(uuid.uuid4()), "name": "Squats", "muscle_group": "Legs", "equipment": "Bodyweight", "difficulty": "beginner", "instructions": "Stand with feet shoulder-width apart. Lower down as if sitting. Stand back up."},
            {"id": str(uuid.uuid4()), "name": "Plank", "muscle_group": "Core", "equipment": "Bodyweight", "difficulty": "beginner", "instructions": "Hold push-up position on forearms. Keep body straight."},
            {"id": str(uuid.uuid4()), "name": "Lunges", "muscle_group": "Legs", "equipment": "Bodyweight", "difficulty": "beginner", "instructions": "Step forward into lunge. Back knee nearly touches floor. Return to start."},
            {"id": str(uuid.uuid4()), "name": "Burpees", "muscle_group": "Full Body", "equipment": "Bodyweight", "difficulty": "intermediate", "instructions": "Drop to push-up. Jump feet forward. Jump up."},
        ]
        await db.exercises.insert_many(default_exercises)
        logger.info("Seeded default exercises")
    
    # Seed default workouts if empty
    workout_count = await db.workouts.count_documents({"is_custom": {"$ne": True}})
    if workout_count == 0:
        default_workouts = [
            {
                "id": str(uuid.uuid4()),
                "name": "Beginner Full Body",
                "type": "strength",
                "difficulty": "beginner",
                "duration": 30,
                "description": "Complete full body workout for beginners",
                "is_custom": False,
                "is_ai_generated": False,
                "exercises": [
                    {"name": "Push-ups", "sets": 3, "reps": 10, "rest_seconds": 60},
                    {"name": "Squats", "sets": 3, "reps": 15, "rest_seconds": 60},
                    {"name": "Plank", "sets": 3, "reps": 30, "rest_seconds": 45},
                    {"name": "Lunges", "sets": 3, "reps": 10, "rest_seconds": 60},
                ],
                "created_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "HIIT Cardio Blast",
                "type": "cardio",
                "difficulty": "intermediate",
                "duration": 25,
                "description": "High intensity interval training",
                "is_custom": False,
                "is_ai_generated": False,
                "exercises": [
                    {"name": "Burpees", "sets": 4, "reps": 10, "rest_seconds": 30},
                    {"name": "Mountain Climbers", "sets": 4, "reps": 30, "rest_seconds": 30},
                    {"name": "Jump Squats", "sets": 4, "reps": 15, "rest_seconds": 30},
                    {"name": "High Knees", "sets": 4, "reps": 40, "rest_seconds": 30},
                ],
                "created_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Core Crusher",
                "type": "strength",
                "difficulty": "beginner",
                "duration": 20,
                "description": "Targeted core and abs workout",
                "is_custom": False,
                "is_ai_generated": False,
                "exercises": [
                    {"name": "Plank", "sets": 3, "reps": 45, "rest_seconds": 45},
                    {"name": "Crunches", "sets": 3, "reps": 20, "rest_seconds": 45},
                    {"name": "Russian Twists", "sets": 3, "reps": 20, "rest_seconds": 45},
                    {"name": "Mountain Climbers", "sets": 3, "reps": 20, "rest_seconds": 45},
                ],
                "created_at": datetime.utcnow()
            },
        ]
        await db.workouts.insert_many(default_workouts)
        logger.info("Seeded default workouts")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
