# MindMend AI — AI-Powered Mental Wellness Assistant

A hackathon-ready MVP: an empathetic AI chatbot that detects emotion and
stress level from text in real time, gives wellness suggestions, tracks
mood history, and flags potential crisis messages with safety resources.

## What's actually implemented (vs. the original pitch)

| Feature | Status |
|---|---|
| AI Mental Health Chatbot | ✅ Fully working (OpenAI API) |
| Text-based emotion & stress detection | ✅ Fully working (same LLM call, no separate ML model needed) |
| Daily mood & stress tracking | ✅ Fully working (SQLite + chart) |
| Personalized wellness suggestions | ✅ Fully working (part of chatbot response) |
| Emergency risk detection & alert | ✅ Basic keyword-based version working |
| Facial expression / Computer Vision | ❌ Not built — mention as "future scope" in your pitch |
| Speech Emotion Recognition | ❌ Not built — mention as "future scope" |
| Multilingual support | ⚠️ Partial — the LLM will actually reply in Hindi/Hinglish if the user writes in Hindi/Hinglish, since it's not hardcoded to English. Mention this as a bonus. |

Being upfront about this in your demo is **better than overclaiming** —
judges respect a working narrow scope over a broken broad one.

---

## 1. Backend setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file in the `backend/` folder (copy `.env.example`):

```
OPENAI_API_KEY=sk-your-real-key-here
```

Get a key from https://platform.openai.com/api-keys (or swap the code to
use Gemini — see "Using Gemini instead" below).

Run the backend:

```bash
uvicorn main:app --reload --port 8000
```

Test it's alive: open http://localhost:8000 in a browser — you should see
`{"status": "MindMend AI backend is running"}`.

You can also test the chat endpoint directly via the auto-generated docs
at http://localhost:8000/docs (FastAPI gives you this for free).

## 2. Frontend setup

In a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

That's it — chat with it, then click "My patterns" to see the mood chart.

---

## Using Gemini instead of OpenAI

If you'd rather use Gemini (free tier is generous, good backup if OpenAI
costs are a concern at a hackathon):

1. `pip install google-generativeai`
2. In `main.py`, replace the `analyze_with_llm` function's API call with:

```python
import google.generativeai as genai
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

def analyze_with_llm(message: str) -> dict:
    model = genai.GenerativeModel(
        "gemini-1.5-flash",
        system_instruction=SYSTEM_PROMPT,
        generation_config={"response_mime_type": "application/json"},
    )
    response = model.generate_content(message)
    return json.loads(response.text)
```

3. Set `GEMINI_API_KEY` in your `.env` instead.

---

## Project structure

```
mindmend-ai/
├── backend/
│   ├── main.py              # FastAPI app: chat, emotion detection, mood tracking, risk detection
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx          # Shell: header, nav, view switching
        ├── App.css           # All styling (sage/clay calming theme)
        ├── index.css         # Design tokens
        └── components/
            ├── ChatView.jsx      # Main chat interface
            ├── DashboardView.jsx # Mood history chart + summary stats
            ├── EmotionBadge.jsx  # Shows detected emotion + stress per message
            └── BreathOrb.jsx     # Signature pulsing visual, speeds up with stress
```

## How the core AI logic works (for your demo explanation)

Instead of training a separate NLP model for emotion detection (not
feasible solo in a hackathon), **one LLM call does double duty**: the
system prompt asks the model to return structured JSON containing both
the detected emotion/stress level AND the empathetic reply + suggestion.
This is a legitimate, production-realistic pattern (structured output)
and saves enormous build time.

Risk detection is a transparent keyword-based safety net layered ON TOP
of the AI response — if a message contains crisis-related language, the
crisis resources are always shown, regardless of what the LLM says. This
is intentional: safety-critical paths shouldn't depend solely on LLM
judgment.

## Pitch tips

- Open the demo by showing the **breathing orb** in the header — explain
  it visually reflects detected stress in real time (signature feature).
- Show a calm message → low stress detected → orb pulses slowly.
- Show a stressed message → high stress detected → orb pulses faster,
  warmer color, suggestion appears.
- Show the dashboard tab → mood trend chart populated from the conversation.
- Briefly mention the crisis-detection safety layer — judges care about
  responsible AI design in mental health products.
- End with the honest roadmap: voice + facial emotion detection (Computer
  Vision, Speech Emotion Recognition) as Phase 2, since real-time
  multimodal detection needs more time/compute than a hackathon allows.
