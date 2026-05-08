# 🧠 AI & Architecture Documentation
 
## Overview

The Voice of Silence project employs a **Multi-Tier AI Architecture** designed for high-fidelity Arabic sign-language-to-speech translation. It uses a hybrid approach of edge computation (fast localized thresholding and lexical fallback) and cloud computation (LLM-based grammar correction and advanced Text-to-Speech).

## 1. Gesture Recognition & Matrix Mapping (Hardware to Character)

- **Components:** `apps/web/src/lib/glove-logic.ts` (Web) / Flutter equivalent (Mobile)
- **Methodology:** Decision trees, Boolean thresholding, and matrix lookups.
- **Metrics & Mechanics:** 
  - **A Sensors (Fingers 0-4):** Normalized against calibrated min/max ranges and discretized to `0` (inactive) or `1` (active) state based on a configurable threshold (default: 0.4).
  - **B Sensors (Position B1 & B2):** Extracted and mapped to multiple states (`0, 1` for B1 and `0, 1, 2` for B2) based on ADC value ranges.
  - **Subgroup Calculation (`md`):** An index is calculated using `md = b1 × 3 + b2` to resolve a single sub-index within the letter group.
  - **Result:** The active finger index and `md` map to a 2D matrix (`LETTER_GROUPS`) containing the Arabic alphabet (defined in `packages/shared/src/constants/index.ts`).

## 2. Text Building & Lexical Fallback (Tier 3)

- **Component:** Local fuzzy matching (offline safety net)
- **Methodology:** Fast O(1) caching, Trie traversal, and Levenshtein Distance (fuzzy match).
- **Flow:**
  - Characters stream in real-time, appended together based on auto-space timing (configurable idle period) or a dedicated SPACE gesture.
  - Words undergo an exact match lookup against an Arabic dictionary corpus.
  - **Fuzzy Fallback:** If a word isn't recognized, a Trie traversal attempts to find the closest valid word within a maximum Levenshtein distance of `2`.
  - **Offline Safety:** This tier runs entirely independent of network state, preventing complete failure of semantic meaning if cloud models disconnect.

## 3. Neural Semantic Correction (Tier 1 & Tier 2)

- **Components:** `apps/backend/src/ai/sentence.service.ts` + `apps/backend/src/ai/groq.service.ts`
- **Goal:** Transform raw, disjointed, or grammatically questionable words into culturally accurate, context-aware Arabic sentences.
- **Failover Hierarchy:**
  - **Tier 1 (Primary Cloud):** Groq API (`groq.service.ts`)
    - **Model:** LLaMA 3 via Groq's high-speed inference API.
    - **Parameters:** Optimized temperature for deterministic Arabic grammar correction.
    - **Advantage:** Sub-200ms inference latency thanks to Groq's custom LPU hardware.
  - **Tier 2 (Secondary Cloud):** Google Gemini
    - **Model:** `gemini-2.0-flash` (with internal fallback to `gemini-pro`).
    - **Logic:** Catches exceptions from the primary tier. Detects specific error strings like `429 Quota Exceeded` and intelligently downgrades.
  - **Tier 3 Execution:** If both cloud tiers fail, the sentence falls back to the Lexical Trie (Section 2), ensuring the user's intent is always preserved.

## 4. Vocal Synthesis (Audio Generation)

- **Components:** `apps/backend/src/tts/tts.service.ts` + `apps/backend/src/tts/elevenlabs.service.ts`
- **Fallback Chain:**
  1. **Ghaymah TTS** (Primary) — Specialized Arabic TTS with `AndrewMultilingualNeural` voice profile. Returns Base64 MP3.
  2. **ElevenLabs** (Secondary) — High-quality multilingual TTS with `eleven_multilingual_v2` model. Activated automatically if Ghaymah fails.
  3. **Google Translate TTS** (Tertiary) — Ultimate fallback with 99.9% uptime. Basic quality but extremely reliable.

## System Performance & Metrics Flow

| Stage | Latency | Location |
|---|---|---|
| Gesture Intake & Discretization | ~1-3ms | Client (local) |
| Lexical Validation | ~5-15ms | Client (local) |
| Cloud Grammar Correction (T1/T2) | ~200-800ms | Groq/Gemini API |
| Vocal Synthesis | ~400-900ms | Ghaymah/ElevenLabs API |
| **Total Glass-to-Glass** | **< 2 seconds** | End-to-end |

- **Availability Rating:** High. Due to the triple-redundancy fallback logic on both text correction and TTS engines, total system collapse risk is extremely low.

## 5. Usage Metrics & Engagement Intelligence

- **Components:** `apps/backend/src/users/` + `apps/backend/src/glove/` + `apps/backend/src/sessions/`
- **Goal:** Provide real-time, authentic usage data without manual session management.
- **Gesture Time Discovery (Clustering Algorithm):**
  - Instead of persistent sessions, the system analyzes the temporal density of gestures.
  - Gestures are grouped into "Practice Clusters" based on a 10-minute maximum gap.
  - This recovers 100% of historic practice data and accurately represents active engagement while filtering out idle time.
- **Unified Communication Tracking:**
  - Every vocalized sentence is mirrored into the database with an `isGloveInput` flag, ensuring the "Messages Sent" metric reflects real-world vocal assistance usage.
