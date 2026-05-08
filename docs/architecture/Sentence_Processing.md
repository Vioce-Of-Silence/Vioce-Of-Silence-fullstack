# 🤖 Arabic Sentence Processing & Correction

## Overview

The sentence processing layer uses a **Multi-Tiered Intelligence** approach to transform raw letters gathered from the glove into grammatically correct and contextually aware Arabic sentences. This ensures that even if a user misses a gesture, the system can infer the intended meaning.

## 🚀 Tier 1: Groq — LLaMA 3 (Primary Cloud Model)

The system uses the high-performance **Groq API** for ultra-fast LLM inference on Arabic text.

- **Service:** `apps/backend/src/ai/groq.service.ts`
- **Model:** LLaMA 3 (via Groq's custom LPU hardware)
- **Role:** Primary semantic corrector
- **Parameters:**
  - Optimized temperature for deterministic Arabic grammar correction
  - Context-aware prompt engineering for Arabic linguistic patterns
- **Advantage:** Sub-200ms inference latency
- **Function:** Receives raw Arabic words and reapplies proper grammar, verb conjugation, and sentence structure.

## 💎 Tier 2: Google Gemini (Fallback)

If the Groq API is unavailable or rate-limited, the system automatically fails over to Google Gemini.

- **Orchestrator:** `apps/backend/src/ai/sentence.service.ts`
- **Primary Model:** `gemini-2.0-flash`
- **Internal Fallback:** `gemini-pro` (auto-fallback if Flash fails)
- **Intelligence:** Specifically handles complex sentence structures and provides a secondary layer of validation.
- **Error Handling:** Detects `429 Quota Exceeded` responses and intelligently downgrades.

## 🛡️ Tier 3: Lexical Trie Fallback (Offline Safety)

The final safety net is a locally-hosted dictionary-based algorithm that requires **zero internet connection**.

- **Algorithm:** Levenshtein Distance (Fuzzy Search)
- **Data Structure:** Prefix Tree (Trie)
- **Mechanics:**
  - Every word is cross-checked against a 10,000+ word Arabic dictionary.
  - If a word is not found, the Trie explores neighbors within an edit distance of `2`.
  - **Latency:** ~5-15ms.
- **Key Benefit:** The system always returns something meaningful, even when completely offline.

## 🔄 Processing Flow

```mermaid
graph TD
    A[Raw Input from Glove] --> B{Internet Available?}
    B -- Yes --> C[Tier 1: Groq / LLaMA 3]
    C -- Success --> G[Final Corrected Sentence]
    C -- Failure --> D[Tier 2: Gemini]
    D -- Success --> G
    D -- Failure --> E[Tier 3: Lexical Trie]
    B -- No --> E
    E --> F[Fuzzy Match Word-by-Word]
    F --> G
    G --> H[Pass to TTS Service]
```

## 📉 Error Handling & Redundancy

1. **API Timeouts:** Each cloud request is wrapped in a configurable timeout.
2. **Quota Exceeded:** If a `429` error is received, the system intelligently downgrades to the next tier.
3. **Null Response:** If all AI models fail to improve the text, the system returns the original gathered words to ensure user intent is still preserved.
4. **Graceful Degradation:** The system works without any AI API keys configured — it simply uses the raw text from the Trie layer.
