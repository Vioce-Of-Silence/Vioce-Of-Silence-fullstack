# 🗣️ Text-To-Speech (TTS) Implementation

## Overview

The vocalization layer is the final stage of the pipeline, converting the corrected Arabic text into a natural human voice. The system implements a **3-tier cascading fallback** to ensure the user is never left "silent."

## 🎙️ Tier 1 — Ghaymah (Primary)

Ghaymah is a specialized Arabic TTS service that provides high-quality, culturally accurate vocalizations.

- **Service:** `apps/backend/src/tts/tts.service.ts`
- **Voice Profile:** `AndrewMultilingualNeural` (optimized for Arabic clarity)
- **Output Format:** MP3 (Base64 encoded)
- **Logic:** Receives the fully corrected sentence from the Sentence Service and generates a vocal buffer for immediate playback.

## 🔊 Tier 2 — ElevenLabs (Secondary)

High-quality multilingual TTS with natural voice synthesis. Activated automatically if Ghaymah fails.

- **Service:** `apps/backend/src/tts/elevenlabs.service.ts`
- **Model:** `eleven_multilingual_v2`
- **Voice Settings:**
  - Stability: 0.30 (natural pitch variation)
  - Similarity Boost: 0.80 (voice identity preservation)
  - Style: 0.45 (warm & conversational)
  - Speaker Boost: enabled (clearer presence)
- **Activation:** Triggered when Ghaymah returns an error or exceeds timeout.

## 🔄 Tier 3 — Google Translate TTS (Ultimate Fallback)

The final safety net, using Google's public TTS infrastructure.

- **Language Code:** `ar` (Arabic)
- **Reliability:** 99.9% uptime
- **Quality:** Basic but functional — ensures the user always gets audio output
- **Activation:** Triggered when both Ghaymah and ElevenLabs fail.

## ⚙️ Execution Flow

1. **Trigger:** The frontend dispatches a `POST /api/glove/speak` request with accumulated gesture text.
2. **Correction:** The AI module corrects the Arabic grammar (Groq → Gemini → Trie fallback).
3. **Ghaymah Request:** The TTS service attempts high-quality Arabic synthesis.
4. **ElevenLabs Fallback:** If Ghaymah fails, ElevenLabs is tried with multilingual model.
5. **Google Fallback:** If ElevenLabs also fails, Google Translate TTS is used.
6. **Output:** A Base64 MP3 string is returned to the client and played via the browser's Audio API.

## 📊 Performance

| Metric | Value |
|---|---|
| Synthesis Latency | ~400-900ms |
| Audio Format | MP3 @ 128kbps |
| Encoding | Base64 (inline transport) |
| Buffering | Real-time stream-to-buffer conversion |

## 🛡️ Resilience Logic

```mermaid
sequenceDiagram
    participant App as Frontend
    participant Svc as TtsService
    participant G as Ghaymah API
    participant E as ElevenLabs API
    participant Fall as Google TTS

    App->>Svc: requestSpeech(correctedText)
    Svc->>G: POST /audio/speech
    alt Ghaymah Success
        G-->>Svc: MP3 Buffer ✅
    else Ghaymah Error
        Svc->>E: POST /text-to-speech/{voiceId}
        alt ElevenLabs Success
            E-->>Svc: MP3 Buffer ✅
        else ElevenLabs Error
            Svc->>Fall: GET /translate_tts?tl=ar
            Fall-->>Svc: MP3 Buffer ✅
        end
    end
    Svc-->>App: { audio: { base64, format: "mp3" } }
```

## 🔧 Configuration

Environment variables for TTS services (all optional — system degrades gracefully):

| Variable | Service | Description |
|---|---|---|
| `GHAYMAH_API_URL` | Ghaymah | API endpoint URL |
| `GHAYMAH_API_KEY` | Ghaymah | Authentication key |
| `GHAYMAH_VOICE_ID` | Ghaymah | Voice profile identifier |
| `ELEVENLABS_API_KEY` | ElevenLabs | Authentication key |
| `ELEVENLABS_VOICE_ID` | ElevenLabs | Voice ID (default: `JBFqnCBsd6RMkjVDRZzb`) |
