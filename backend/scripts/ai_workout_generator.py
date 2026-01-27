#!/usr/bin/env python3
import sys
import json
import os
import asyncio
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Import emergentintegrations
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
except ImportError:
    print(json.dumps({"error": "emergentintegrations not installed"}))
    sys.exit(1)

async def generate_workout(params):
    fitness_goal = params.get('fitness_goal')
    equipment = params.get('equipment', 'none')
    duration = params.get('duration')
    fitness_level = params.get('fitness_level')
    
    # Initialize LLM chat
    api_key = os.getenv('EMERGENT_LLM_KEY')
    if not api_key:
        return {"error": "EMERGENT_LLM_KEY not found in environment"}
    
    chat = LlmChat(
        api_key=api_key,
        session_id="fitforge_ai_workout",
        system_message="You are a professional fitness coach specializing in creating personalized workout plans. Generate workout plans in valid JSON format only."
    )
    
    chat.with_model("openai", "gpt-5.2")
    
    # Create prompt
    prompt = f"""
Create a detailed workout plan with the following specifications:

Fitness Goal: {fitness_goal}
Available Equipment: {equipment}
Workout Duration: {duration} minutes
Fitness Level: {fitness_level}

Generate a workout plan in the following JSON format only (no markdown, no explanations, just valid JSON):

{{
  "name": "Workout Name",
  "type": "strength/cardio/hiit/etc",
  "difficulty": "beginner/intermediate/advanced",
  "duration": {duration},
  "description": "Brief description",
  "exercises": [
    {{
      "name": "Exercise Name",
      "sets": 3,
      "reps": 12,
      "rest_seconds": 60,
      "muscle_group": "chest/back/legs/etc",
      "equipment": "dumbbells/barbell/bodyweight/etc",
      "difficulty": "beginner/intermediate/advanced",
      "instructions": "How to perform the exercise"
    }}
  ]
}}

Ensure the total workout duration matches approximately {duration} minutes including rest periods.
"""
    
    try:
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Clean response - remove markdown code blocks if present
        response_text = response.strip()
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        # Parse JSON response
        workout_data = json.loads(response_text)
        return workout_data
    except json.JSONDecodeError as e:
        return {
            "error": "Failed to parse AI response",
            "details": str(e),
            "response": response[:200] if 'response' in locals() else "No response"
        }
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    try:
        # Get input from command line
        if len(sys.argv) > 1:
            input_data = json.loads(sys.argv[1])
        else:
            input_data = json.loads(sys.stdin.read())
        
        # Run async function
        result = asyncio.run(generate_workout(input_data))
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)