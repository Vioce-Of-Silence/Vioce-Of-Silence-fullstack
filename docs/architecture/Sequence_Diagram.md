# Sequence Diagram: Gesture to Speech

This diagram illustrates the real-time communication flow, from the moment a user performs a gesture with the hardware glove to the final synthesized audio output heard by a recipient.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#00d2ff',
    'primaryTextColor': '#fff',
    'secondaryColor': '#003459',
    'tertiaryColor': '#007ea7',
    'mainBkg': '#0a192f',
    'actorBkg': '#003459',
    'actorBorder': '#00d2ff',
    'actorTextColor': '#fff',
    'signalColor': '#00d2ff',
    'signalTextColor': '#fff'
  }
} }%%
sequenceDiagram
    autonumber

    actor User as 👩‍💼 Deaf/Mute User
    participant Glove as 🧤 Glove (HW)
    participant App as 📱 Web/Flutter App
    participant API as 🌐 Backend API
    participant AI as 🧠 AI Correction (Cohere/Gemini)
    participant TTS as 🔊 TTS Service (Ghaymah)
    actor Recipient as 👂 Hearing Person

    Note over User, Glove: 1. Input Phase
    User->>Glove: Performs Gestures using gloves
    Glove->>App: Sends Sensor Telemetry (Raw Values)
    
    rect rgb(0, 52, 89)
        Note over App: 2. Local Processing
        App->>App: Local Prediction (predictGloveLetter)
        App->>App: Accumulate Letters into Sentence
    end

    App->>API: POST /api/glove/speak (Raw Text)
    
    activate API
    rect rgb(10, 25, 47)
        Note over API, AI: 3. Semantic Correction Layer
        API->>AI: processSentence(rawText)
        AI-->>API: Returns Corrected Grammatical Arabic
    end

    rect rgb(10, 25, 47)
        Note over API, TTS: 4. Speech Synthesis Layer
        API->>TTS: textToSpeech(correctedText)
        TTS-->>API: Returns Audio (Base64 MP3)
    end

    API->>API: Log to Chat History & Stats
    API-->>App: Returns { audio, correctedText }
    deactivate API

    App->>App: Play Synthesized Voice
    App-->>User: Visual Feedback (HUD)
    App->>Recipient: 🔊 Synthesized Speech Output
```

### Flow Breakdown

1.  **Gesture Input**: The hardware captures finger flex and orientation.
2.  **Edge Prediction**: The **Frontend** performs immediate local prediction to ensure a responsive UI.
3.  **Neural Semantic Layer**: The **Backend** uses AI (Cohere/Gemini) to fix grammar and context.
4.  **TTS Synthesis**: The text is converted into a voice via Ghaymah/Google Services.
5.  **Output**: Real-time audio is delivered to the recipient.
