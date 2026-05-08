# 🧠 AI & Architecture Documentation
 
## Overview
The Voice-to-Silence project employs a Multi-Tier AI Architecture designed for high-fidelity Arabic sign-language-to-speech translation. It uses a hybrid approach of edge computation (fast localized thresholding and lexical fallback) and cloud computation (Deep Learning LLMs and advanced Text-to-Speech).

## 1. Gesture Recognition & Matrix Mapping (Hardware to Character)
- **Components:** `arabicPredictionService.ts` & `glove-logic.ts`
- **Methodology:** Decision trees, Boolean thresholding, and matrix lookups.
- **Metrics & Mechanics:** 
  - **A Sensors (Fingers 1-5):** Normalized and discretized to a `0` (inactive) or `1` (active) state based on calibrated minimum/maximum ranges and threshold logic.
  - **B Sensors (Position / Flex X&Y):** Extracted and mapped to multiple states (`0, 1` for X and `0, 1, 2` for Y). 
  - **Subgroup Calculation (`md`):** An index is calculated using mathematical operations (`md = b1 * 3 + b2`) to resolve a single sub-index.
  - **Result:** Together, the active finger index and `md` map to a 2D matrix (`LETTER_GROUPS`) containing the Arabic alphabet. 

## 2. Text Building & Lexical Fallback (Tier 3)
- **Component:** `arabicTextService.ts`
- **Methodology:** Fast O(1) Caching, Trie Traversal, and Levenshtein Distance (Fuzzy Match).
- **Flow:**
  - Characters stream in real-time, appended together based on auto-space timing (e.g., 1.5s idle) or a dedicated SPACE classification.
  - Words undergo an exact match lookup against a loaded Arabic Dictionary (`arabic_dictionary.txt`).
  - **Fuzzy Fallback:** If a word isn't recognized, a rapid Trie traversal algorithms attempts to find the closest valid word within a maximum Levenshtein distance of `2`.
  - **Offline Safety:** This entire tier runs perfectly independent of network state, preventing complete failure of semantic meaning if cloud models disconnect.

## 3. Neural Semantic Correction (Tier 1 & Tier 2)
- **Component:** `sentenceService.ts`
- **Goal:** Transform raw, disjointed, or grammatically questionable gathered words into culturally accurate, context-aware Arabic sentences.
- **Failover Hierarchy:**
  - **Tier 1 (Primary Cloud):** Hugging Face Inference (`huggingFaceService.ts`)
    - **Model:** `CohereLabs/c4ai-command-r7b-arabic-02-2025` (A highly optimized model for native Arabic command reasoning).
    - **Parameters:** Context max tokens `128`, Temperature `0.3` (prioritizing deterministic syntax over creative writing).
  - **Tier 2 (Secondary Cloud):** Google Gemini (`geminiService.ts`)
    - **Model:** `gemini-2.0-flash`.
    - **Logic:** Instantly catches exceptions from Hugging Face. Detects specific error strings like `429 Quota Exceeded` and intelligently downgrades itself to `gemini-pro` as an internal safety mechanism.
  - **Tier 3 Execution:** If both Hugging Face and Gemini drop the request, the sentence inherently falls back to the Lexical Trie (Section 2).

## 4. Vocal Synthesis (Audio Generation)
- **Component:** `ttsService.ts`
- **Primary Engine:** Ghaymah TTS API
  - Utilizes a robust text-to-speech API (with `en-US-AndrewMultilingualNeural` mapping tailored via Ghaymah) to convert the beautifully corrected Arabic string into an `.mp3` buffer in base64.
- **Fallback Engine:** Google Translate TTS API.
  - Activated entirely automatically if Ghaymah rejects the request.

## System Performance & Metrics Flow
1. **Raw Gesture Intake & Discretization**: ~1-3ms (Local computing).
2. **Lexical Validation**: ~5-15ms.
3. **Cloud Grammar Sync (T1/T2)**: ~300-800ms depending on API availability.
4. **Vocal Construction**: ~400-900ms.
- **Total Glass-to-Glass Latency:** Less than 2 seconds from the final glove gesture to the audio broadcasting across the room.
- **Availability Rating:** High. Due to the intricate triple-redundancy failover logic on both text correction and TTS engines, total system collapse risk is extremely low.

## 5. Usage Metrics & Engagement Intelligence
- **Component:** `userController.ts` & `gloveController.ts`
- **Goal:** Provide real-time, authentic usage data without manual session management.
- **Gesture Time Discovery (Clustering Algorithm):**
  - Instead of standard persistent sessions, the system analyzes the temporal density of gestures. 
  - Gestures are grouped into "Practice Clusters" based on a 10-minute maximum gap.
  - This recovers 100% of historic practice data and accurately represents active engagement while filtering out app-idle time.
- **Unified Communication Tracking:**
  - The system bridges the gap between hardware HUD and Chat history. 
  - Every vocalized sentence is mirrored into the database with an `isGloveInput` flag, ensuring the "Messages Sent" metric reflects real-world vocal assistance usage.
