# Architecture Documentation

This directory contains UML diagrams and technical documentation describing the Voice of Silence system architecture. All diagrams use [Mermaid](https://mermaid.js.org/) syntax for version-controlled, text-based visualization.

---

## Diagram Index

| Document | Type | Description |
|---|---|---|
| [System Architecture](System_Architecture.md) | Component Diagram | High-level 4-layer architecture: Hardware → Clients → Backend → Cloud |
| [AI Architecture](AI_Architecture.md) | Technical Spec | Multi-tier AI pipeline: gesture recognition, sentence correction, TTS |
| [Letter Prediction](Letter_Prediction.md) | Algorithm Spec | Sensor-to-letter mapping via Boolean thresholding and matrix lookup |
| [Sentence Processing](Sentence_Processing.md) | Pipeline Diagram | 3-tier grammar correction: Groq → Gemini → Lexical Trie |
| [Text-to-Speech](Text_To_Speech.md) | Pipeline Diagram | 3-tier TTS: Ghaymah → ElevenLabs → Google Translate |
| [Sequence Diagram](Sequence_Diagram.md) | UML Sequence | End-to-end flow: gesture → prediction → correction → speech |
| [Activity Diagram](Activity_Diagram.md) | UML State | Recognition workflow: connect → calibrate → collect → speak |
| [Class Diagram](Class_Diagram.md) | UML Class | Data models (User, GestureData, Chat, Video, Device, Session) |
| [Data Flow Diagram](Data_Flow_Diagram.md) | DFD | Data movement from sensors to storage to audio output |
| [Use Case Diagram](Use_Case_Diagram.md) | UML Use Case | Actors, platforms, and functional requirements |

---

## System Overview

```
Hardware (Sensors + MCU)
        │
        ▼
Digital Clients (React Web + Flutter Mobile)
        │  Local prediction (sub-5ms)
        ▼
Backend Core (NestJS + TypeScript)
        │  AI correction + TTS synthesis
        ▼
Cloud Services (Groq, Gemini, Ghaymah, MongoDB)
```

### Key Design Principles

- **Edge-first prediction** — Letter recognition runs client-side for instant feedback (~1-3ms)
- **Multi-tier fallback** — Every cloud service has at least two fallback layers
- **Offline resilience** — The Lexical Trie and local prediction work without internet
- **Platform parity** — Web and Mobile apps share the same backend API
- **Modular architecture** — NestJS modules with clear boundaries and dependency injection
