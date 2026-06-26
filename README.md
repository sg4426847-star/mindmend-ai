# MindMend AI — AI-Powered Mental Wellness Assistant

An empathetic AI chatbot that detects emotion and stress level from text in real time, gives wellness suggestions, tracks mood history, flags potential crisis messages with safety resources, and supports voice input.

## Features

| Feature | Status |
|---|---|
| AI Mental Health Chatbot | ✅ Fully working (Google Gemini API) |
| Text-based emotion & stress detection | ✅ Fully working (same LLM call, no separate ML model needed) |
| Daily mood & stress tracking | ✅ Fully working (SQLite + chart) |
| Personalized wellness suggestions | ✅ Fully working (part of chatbot response) |
| Emergency risk detection & alert | ✅ Basic keyword-based version working |
| Voice input | ✅ Browser-based speech-to-text (Web Speech API) |
| Facial expression / Computer Vision | ❌ Future scope |
| Speech Emotion Recognition | ❌ Future scope |
| Multilingual support | ⚠️ Partial — Gemini replies in Hindi/Hinglish if the user writes in Hindi/Hinglish |

## 1. Backend setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file in the `backend/` folder (copy `.env.example`):
```
GEMINI_API_KEY=your-real-gemini-key-here
```

Get a free key from [Google AI Studio](https://aistudio.google.com/app/apikey).

Run the backend:

```bash
uvicorn main:app --reload --port 8000
```

Test it's alive: open `http://localhost:8000` — you should see `{"status": "MindMend AI backend is running"}`.

## 2. Frontend setup

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`).

Chat with it, then click "My patterns" to see the mood chart. Click the 🎤 mic icon to use voice input.

## Project structure

```
mindmend-ai/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        ├── index.css
        └── components/
            ├── ChatView.jsx
            ├── DashboardView.jsx
            ├── EmotionBadge.jsx
            └── BreathOrb.jsx
```

## How the core AI logic works

Instead of training a separate NLP model for emotion detection, one Gemini API call does double duty: the system prompt asks the model to return structured JSON containing both the detected emotion/stress level AND the empathetic reply + suggestion.

Risk detection is a transparent keyword-based safety net layered ON TOP of the AI response — if a message contains crisis-related language, crisis resources are always shown, regardless of what the LLM says.

## Disclaimer

MindMend AI is a supportive companion, not a replacement for professional mental health care.