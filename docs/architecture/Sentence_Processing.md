# 🤖 Arabic Sentence Processing & Correction

## Overview
The sentence processing layer uses a **Multi-Tiered Intelligence** approach to transform raw letters gathered from the glove into grammatically correct and contextually aware Arabic sentences. This ensures that even if a user misses a gesture, the system can infer the intended meaning.

## 🚀 Tier 1: Cohere (Primary Cloud Model)
The system uses the high-performance **Cohere Command-R** model via the Hugging Face Inference API for native-level Arabic reasoning.

- **Model ID:** `CohereLabs/c4ai-command-r7b-arabic-02-2025`
- **Role:** Primary semantic corrector.
- **Parameters:**
  - `Temperature`: 0.3 (High determinism/accuracy).
  - `Max Tokens`: 128.
- **Function:** Receives a raw string of words and reapplies proper Arabic grammar, verb conjugation, and sentence structure.

## 💎 Tier 2: Google Gemini (High Fidelity Refinement)
If the Cohere model is unavailable or rate-limited, the system automatically fails over to Google Gemini.

- **Primary Model:** `gemini-2.0-flash`
- **Secondary Model:** `gemini-pro` (Auto-fallback if Flash fails).
- **Intelligence:** Specifically handles complex sentence structures and provides a secondary layer of validation.

## 🛡️ Tier 3: Lexical Trie Fallback (Offline Safety)
The final safety net is a locally hosted dictionary-based algorithm that requires **zero internet connection**.

- **Algorithm:** Levenshtein Distance (Fuzzy Search).
- **Data Structure:** Prefix Tree (Trie).
- **Mechanics:**
  - Every word gathered is cross-checked against a 10,000+ word Arabic dictionary.
  - If a word is not found, the Trie explores neighbors within an edit distance of `2`.
  - **Latency:** ~5-15ms.

## 🔄 Processing Flow
```mermaid
graph TD
    A[Raw Input] --> B{Internet?}
    B -- Yes --> C[Tier 1: Cohere]
    C -- Success --> G[Final Sentence]
    C -- Failure --> D[Tier 2: Gemini]
    D -- Success --> G
    D -- Failure --> E[Tier 3: Lexical Trie]
    B -- No --> E
    E --> F[Fuzzy Match Word-by-Word]
    F --> G
```

## 📉 Error Handling & Redundancy
1. **API Timeouts:** Each cloud request is wrapped in a 5-second timeout.
2. **Quota Exceeded:** If a `429` error is received from Gemini, it intelligently downgrades or switches providers.
3. **Null Response:** If all AI models fail to improve the text, the system returns the original gathered words to ensure user intent is still preserved.
