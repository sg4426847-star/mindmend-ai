"""
MindMend AI - Backend
A FastAPI server that powers an AI mental wellness chatbot.

Features implemented:
1. AI Chatbot with empathetic responses
2. Text-based emotion & stress level detection (via LLM, no separate ML model needed)
3. Mood history tracking (SQLite)
4. Basic crisis/risk keyword detection with safety resources

Run with: uvicorn main:app --reload --port 8000
"""

import os
import json
import sqlite3
from datetime import datetime
from contextlib import contextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

# -------------------------------------------------------------------
# Setup
# -------------------------------------------------------------------

app = FastAPI(title="MindMend AI Backend")

# Allow the React frontend (running on a different port) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # for hackathon demo; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Gemini client (reads GEMINI_API_KEY from environment / .env file)
# Uses a placeholder if missing so the server can still START without crashing;
# actual chat calls will fail gracefully via the try/except in analyze_with_llm().
_api_key = os.getenv("GEMINI_API_KEY", "placeholder-set-real-key-in-env")
client = genai.Client(api_key=_api_key)

DB_PATH = os.path.join(os.path.dirname(__file__), "mindmend.db")


# -------------------------------------------------------------------
# Database helpers
# -------------------------------------------------------------------

@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS mood_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                message TEXT NOT NULL,
                emotion TEXT NOT NULL,
                stress_level INTEGER NOT NULL,
                is_risk INTEGER DEFAULT 0,
                timestamp TEXT NOT NULL
            )
        """)
        conn.commit()


init_db()


# -------------------------------------------------------------------
# Risk / crisis keyword detection
# -------------------------------------------------------------------
# NOTE: This is a simple, transparent keyword-based safety net for the demo.
# It is NOT a substitute for a real clinical risk-detection system.

RISK_KEYWORDS = [
    "suicide", "kill myself", "end my life", "end it all",
    "no reason to live", "want to die", "self harm", "self-harm",
    "hurt myself", "cant go on", "can't go on", "better off dead",
]

CRISIS_MESSAGE = (
    "I'm really concerned about what you shared, and I want you to know "
    "you don't have to go through this alone. Please reach out to a "
    "crisis helpline right now:\n\n"
    "🇮🇳 India: AASRA — 91-9820466726 (24/7)\n"
    "🇮🇳 iCall — 9152987821\n"
    "🌍 International: https://findahelpline.com\n\n"
    "If you're in immediate danger, please contact local emergency services "
    "or go to the nearest hospital."
)


def detect_risk(message: str) -> bool:
    text = message.lower()
    return any(keyword in text for keyword in RISK_KEYWORDS)


# -------------------------------------------------------------------
# LLM call: one call does emotion detection + empathetic reply + suggestion
# -------------------------------------------------------------------

SYSTEM_PROMPT = """You are MindMend AI, a warm, empathetic mental wellness assistant.
You are NOT a licensed therapist and must never diagnose conditions.

For every user message, you must:
1. Detect the dominant emotion (one word: e.g. happy, sad, anxious, stressed, angry, calm, lonely, overwhelmed, neutral)
2. Estimate a stress_level from 0 (completely calm) to 10 (extreme distress)
3. Write an empathetic, validating reply (2-4 sentences, warm and human, not clinical)
4. Give ONE short, practical wellness suggestion (breathing exercise, journaling prompt, short walk, grounding technique, etc.)

Respond ONLY with valid JSON in this exact format, nothing else, no markdown:
{"emotion": "...", "stress_level": 0, "reply": "...", "suggestion": "..."}
"""


def analyze_with_llm(message: str) -> dict:
    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=message,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.7,
                response_mime_type="application/json",
            ),
        )
        return json.loads(response.text)
    except Exception as e:
        # Fallback so the demo never crashes even if the API call fails
        print(f"LLM error: {e}")
        return {
            "emotion": "neutral",
            "stress_level": 5,
            "reply": "I'm here with you, though I'm having a little trouble "
                     "processing that right now. Could you tell me more about "
                     "how you're feeling?",
            "suggestion": "Try taking 3 slow, deep breaths before continuing.",
        }


# -------------------------------------------------------------------
# Request / response models
# -------------------------------------------------------------------

class ChatRequest(BaseModel):
    user_id: str = "guest"
    message: str


class ChatResponse(BaseModel):
    reply: str
    emotion: str
    stress_level: int
    suggestion: str
    is_risk: bool
    crisis_message: str | None = None


# -------------------------------------------------------------------
# Routes
# -------------------------------------------------------------------

@app.get("/")
def root():
    return {"status": "MindMend AI backend is running"}


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    is_risk = detect_risk(req.message)

    # Even in a risk scenario, we still run the empathetic analysis,
    # but we PREPEND the crisis resources so they are never missed.
    analysis = analyze_with_llm(req.message)

    with get_db() as conn:
        conn.execute(
            """INSERT INTO mood_logs (user_id, message, emotion, stress_level, is_risk, timestamp)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                req.user_id,
                req.message,
                analysis.get("emotion", "neutral"),
                int(analysis.get("stress_level", 5)),
                int(is_risk),
                datetime.utcnow().isoformat(),
            ),
        )
        conn.commit()

    return ChatResponse(
        reply=analysis.get("reply", ""),
        emotion=analysis.get("emotion", "neutral"),
        stress_level=int(analysis.get("stress_level", 5)),
        suggestion=analysis.get("suggestion", ""),
        is_risk=is_risk,
        crisis_message=CRISIS_MESSAGE if is_risk else None,
    )


@app.get("/mood-history/{user_id}")
def mood_history(user_id: str, limit: int = 30):
    with get_db() as conn:
        rows = conn.execute(
            """SELECT emotion, stress_level, timestamp, is_risk
               FROM mood_logs WHERE user_id = ?
               ORDER BY timestamp DESC LIMIT ?""",
            (user_id, limit),
        ).fetchall()

    history = [dict(row) for row in rows]
    history.reverse()  # chronological order for charting
    return {"user_id": user_id, "history": history}


@app.get("/mood-summary/{user_id}")
def mood_summary(user_id: str):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT emotion, stress_level FROM mood_logs WHERE user_id = ?",
            (user_id,),
        ).fetchall()

    if not rows:
        return {"average_stress": 0, "most_common_emotion": "neutral", "total_entries": 0}

    stress_values = [row["stress_level"] for row in rows]
    emotions = [row["emotion"] for row in rows]
    most_common = max(set(emotions), key=emotions.count)

    return {
        "average_stress": round(sum(stress_values) / len(stress_values), 1),
        "most_common_emotion": most_common,
        "total_entries": len(rows),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)