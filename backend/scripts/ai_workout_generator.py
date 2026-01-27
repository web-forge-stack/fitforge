#!/root/.venv/bin/python3
import sys
import json
import requests

def generate_workout(params):
    fitness_goal = params.get('fitness_goal')
    equipment = params.get('equipment', 'none')
    duration = params.get('duration')
    fitness_level = params.get('fitness_level')
    
    # Use Hugging Face free inference API
    API_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2"
    
    # Create prompt
    prompt = f"""Create a workout plan in JSON format with the following specifications:
Fitness Goal: {fitness_goal}
Available Equipment: {equipment}
Workout Duration: {duration} minutes
Fitness Level: {fitness_level}

Return ONLY valid JSON in this exact format (no markdown, no explanations):
{{
  "name": "Workout Name",
  "type": "strength",
  "difficulty": "{fitness_level}",
  "duration": {duration},
  "description": "Brief description",
  "exercises": [
    {{
      "name": "Exercise Name",
      "sets": 3,
      "reps": 12,
      "rest_seconds": 60,
      "muscle_group": "chest",
      "equipment": "{equipment}",
      "difficulty": "{fitness_level}",
      "instructions": "How to perform"
    }}
  ]
}}"""

    try:
        # Call Hugging Face API (no auth required for public models)
        headers = {"Content-Type": "application/json"}
        payload = {
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": 1500,
                "temperature": 0.7,
                "return_full_text": False
            }
        }
        
        response = requests.post(API_URL, headers=headers, json=payload, timeout=30)
        
        if response.status_code == 200:
            result = response.json()
            if isinstance(result, list) and len(result) > 0:
                generated_text = result[0].get('generated_text', '')
            else:
                generated_text = result.get('generated_text', '')
            
            # Clean response
            generated_text = generated_text.strip()
            if generated_text.startswith('```json'):
                generated_text = generated_text[7:]
            if generated_text.startswith('```'):
                generated_text = generated_text[3:]
            if generated_text.endswith('```'):
                generated_text = generated_text[:-3]
            generated_text = generated_text.strip()
            
            # Try to parse JSON
            try:
                workout_data = json.loads(generated_text)
                return workout_data
            except json.JSONDecodeError:
                # If AI response is not valid JSON, return a template workout
                return generate_template_workout(params)
        else:
            # Fallback to template if API fails
            return generate_template_workout(params)
            
    except Exception as e:
        # Fallback to template on any error
        return generate_template_workout(params)

def generate_template_workout(params):
    """Generate a template workout when AI fails"""
    fitness_goal = params.get('fitness_goal')
    equipment = params.get('equipment', 'none')
    duration = params.get('duration')
    fitness_level = params.get('fitness_level')
    
    # Template exercises based on equipment
    exercises = []
    
    if equipment == 'none' or equipment == 'bodyweight':
        exercises = [
            {
                "name": "Push-ups",
                "sets": 3,
                "reps": 12,
                "rest_seconds": 60,
                "muscle_group": "Chest",
                "equipment": "Bodyweight",
                "difficulty": fitness_level,
                "instructions": "Start in plank position. Lower body until chest nearly touches floor. Push back up."
            },
            {
                "name": "Squats",
                "sets": 3,
                "reps": 15,
                "rest_seconds": 60,
                "muscle_group": "Legs",
                "equipment": "Bodyweight",
                "difficulty": fitness_level,
                "instructions": "Stand with feet shoulder-width apart. Lower down as if sitting. Stand back up."
            },
            {
                "name": "Plank",
                "sets": 3,
                "reps": 30,
                "rest_seconds": 45,
                "muscle_group": "Core",
                "equipment": "Bodyweight",
                "difficulty": fitness_level,
                "instructions": "Hold push-up position on forearms. Keep body straight."
            }
        ]
    else:
        exercises = [
            {
                "name": "Dumbbell Press",
                "sets": 4,
                "reps": 10,
                "rest_seconds": 90,
                "muscle_group": "Chest",
                "equipment": "Dumbbells",
                "difficulty": fitness_level,
                "instructions": "Lie on bench. Press dumbbells up overhead."
            },
            {
                "name": "Dumbbell Rows",
                "sets": 4,
                "reps": 10,
                "rest_seconds": 90,
                "muscle_group": "Back",
                "equipment": "Dumbbells",
                "difficulty": fitness_level,
                "instructions": "Bend at hips. Pull dumbbells to lower chest."
            },
            {
                "name": "Goblet Squats",
                "sets": 3,
                "reps": 12,
                "rest_seconds": 60,
                "muscle_group": "Legs",
                "equipment": "Dumbbells",
                "difficulty": fitness_level,
                "instructions": "Hold dumbbell at chest. Squat down and stand back up."
            }
        ]
    
    workout = {
        "name": f"{fitness_goal} Workout",
        "type": "strength",
        "difficulty": fitness_level,
        "duration": duration,
        "description": f"A {fitness_level} {fitness_goal.lower()} workout using {equipment}",
        "exercises": exercises
    }
    
    return workout

if __name__ == "__main__":
    try:
        # Get input from command line
        if len(sys.argv) > 1:
            input_data = json.loads(sys.argv[1])
        else:
            input_data = json.loads(sys.stdin.read())
        
        # Run function
        result = generate_workout(input_data)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
