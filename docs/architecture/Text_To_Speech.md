# 🗣️ Text-To-Speech (TTS) Implementation

## Overview
The vocalization layer is the final stage of the pipeline, converting the corrected Arabic text into a natural human voice. The system prioritizes the **Ghaymah (Gaymeh)** engine for its superior Arabic accent synthesis.

## 🎙️ Primary Engine: Ghaymah (Gaymeh)
Ghaymah is a specialized Arabic TTS service that provides high-quality, culturally accurate vocalizations.

- **API Endpoint:** `https://arabic-tts...`
- **Voice Profile:** `AndrewMultilingualNeural` (Optimized for Arabic clarity).
- **Format:** `mp3` (Base64 encoded).
- **Logic:** Receives the fully corrected sentence from the Sentence Service and generates a vocal buffer for immediate playback on the user's device.

## 🔄 Secondary Fallback: Google Translate TTS
To ensure the user is never left "silent," the system includes a robust fallback to Google's public TTS infrastructure.

- **Activation:** Triggered automatically if the Ghaymah API returns an error or exceeds timeout.
- **Language Code:** `ar` (Arabic).
- **Reliability:** 99.9% uptime, serving as the ultimate contingency for vocalization.

## ⚙️ Execution Flow
1. **Trigger:** `ArabicTextService` detects a 5-second silence after a word and finalizes the sentence.
2. **Input:** The corrected Arabic string is passed to `ttsService`.
3. **Ghaymah Request:** The system attempts to fetch high-quality audio.
4. **Fallback:** If Ghaymah fails, a request is sent to Google Translate TTS.
5. **Output:** A Base64 audio string is returned to the Frontend and played via the browser's Audio API.

## 📊 Performance
- **Synthesis Latency:** ~400-900ms.
- **Buffering:** Real-time stream-to-buffer conversion.
- **Output:** Standardized MP3 @ 128kbps.

## 🛡️ Resilience Logic
```mermaid
sequenceDiagram
    participant App as Frontend
    participant Svc as Backend TTS Service
    participant G as Ghaymah API
    participant Fall as Google TTS

    App->>Svc: requestSpeech(text)
    Svc->>G: POST /audio/speech
    alt Ghaymah Success
        G-->>Svc: MP3 Buffer
    else Ghaymah Error
        Svc->>Fall: GET /translate_tts?tl=ar
        Fall-->>Svc: MP3 Buffer
    end
    Svc-->>App: Base64 Audio Data
```
