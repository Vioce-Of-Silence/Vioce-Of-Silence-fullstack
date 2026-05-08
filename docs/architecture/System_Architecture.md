# System Architecture Diagram

This diagram represents the high-level architecture of the **Voice of Silence** ecosystem, showcasing the interaction between the physical hardware, digital client applications, the core backend, and external cloud services.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#00d2ff',
    'primaryTextColor': '#fff',
    'secondaryColor': '#003459',
    'tertiaryColor': '#007ea7',
    'mainBkg': '#011627',
    'nodeBorder': '#00d2ff',
    'clusterBkg': 'rgba(0, 210, 255, 0.04)',
    'clusterBorder': '#007ea7',
    'lineColor': '#4cc9f0',
    'fontFamily': 'Outfit, Inter, sans-serif'
  }
} }%%
graph TB
    %% Layer 1: Hardware
    subgraph Layer1 ["🧤 LAYER 1: HARDWARE EDGE"]
        direction LR
        Sensors["📡 Flex Sensors (7x)"]
        MCU["💻 Arduino MCU (2 boards)"]
        Sensors -->|Analog Signal| MCU
    end

    %% Layer 2: Digital Clients
    subgraph Layer2 ["📱 LAYER 2: DIGITAL CLIENTS"]
        direction TB
        WebApp["🌐 WEB INTERFACE"]
        subgraph WebStack ["React + Vite + TypeScript"]
            WSerial["🔗 Web Serial API"]
            WLogic["🧠 Local Prediction (glove-logic.ts)"]
        end
        
        FlutterApp["📱 MOBILE INTERFACE"]
        subgraph MobileStack ["Flutter + Dart"]
            BLE["🔵 Bluetooth LE (BLE)"]
            MLogic["🧠 Local Prediction (Dart)"]
        end
    end

    %% Layer 3: Backend Core
    subgraph Layer3 ["🔌 LAYER 3: BACKEND CORE"]
        direction TB
        subgraph NestJS ["NestJS + TypeScript"]
            Auth["🔐 AuthModule (JWT/Passport)"]
            GP["🧤 GloveModule"]
            SS["🗂️ AiModule (SentenceService)"]
            TTS_S["🎙️ TtsModule (Orchestrator)"]
        end
    end

    %% Layer 4: Intelligence & Data
    subgraph Layer4 ["🧠 LAYER 4: INTELLIGENCE & DATA"]
        direction LR
        subgraph CloudAI ["External AI Services"]
            Groq["⚡ Groq / LLaMA 3 (Primary AI)"]
            Gemini["♊ Gemini (Fallback AI)"]
            Ghaymah["🎙️ Ghaymah (Primary TTS)"]
            ElevenLabs["🔊 ElevenLabs (Fallback TTS)"]
        end
        DB[(🗄️ MongoDB)]
    end

    %% Connections
    MCU ==>|Web Serial Protocol| WSerial
    MCU ==>|BLE Protocol| BLE
    
    WSerial --- WLogic
    BLE --- MLogic

    WLogic == "POST /api/glove/speak" ==> Auth
    MLogic == "POST /api/glove/speak" ==> Auth

    Auth --> GP
    GP --> SS
    SS <--> Groq
    SS <--> Gemini
    SS --> TTS_S
    TTS_S <--> Ghaymah
    TTS_S <--> ElevenLabs
    
    GP -.->|Save History| DB
    Auth -.->|User Profiles| DB

    %% Dynamic Feedback
    TTS_S -.->|Audio Buffer| WLogic
    TTS_S -.->|Audio Buffer| MLogic

    %% Class Styling
    classDef hardware fill:#1d3557,stroke:#4cc9f0,stroke-width:2px;
    classDef client fill:#003459,stroke:#4cc9f0,stroke-width:2px;
    classDef server fill:#007ea7,stroke:#4cc9f0,stroke-width:2px;
    classDef ai fill:#0a192f,stroke:#4cc9f0,stroke-width:2px;

    class Sensors,MCU hardware;
    class WebApp,FlutterApp,WSerial,BLE,WLogic,MLogic client;
    class Auth,GP,SS,TTS_S server;
    class Groq,Gemini,Ghaymah,ElevenLabs,DB ai;
```

### Architectural Breakdown

| Layer | Component | Description |
| :--- | :--- | :--- |
| **Hardware** | Sensors & MCU | 7 flex sensors across 2 Arduino boards capture finger flex and hand position. EMA-smoothed data is transmitted via USB Serial. |
| **Clients** | Web & Mobile | Handles UI, hardware connection, real-time visualization, and client-side letter prediction (~1-3ms latency). |
| **Backend** | NestJS API | Centralized logic for authentication, AI sentence correction, TTS synthesis, chat, and data persistence. |
| **Cloud** | AI & Database | **AI:** Groq (primary) and Gemini (fallback) for grammar correction. **TTS:** Ghaymah and ElevenLabs for speech synthesis. **Storage:** MongoDB for persistent records. |

### Detailed Architectural Description

The **Voice of Silence** system is structured into four distinct layers, ensuring a robust, low-latency, and multi-platform experience.

#### 1. Hardware Edge (The Input)
At the foundation of the system is the **Glove Hardware**.
- **Sensors**: An array of 7 high-precision flex sensors capture finger movement and hand orientation across two Arduino boards.
- **Signal Processing**: Each board applies Exponential Moving Average (EMA) smoothing (`α = 0.15`) to eliminate electrical jitter while maintaining sub-30ms responsiveness.
- **Output**: Comma-separated ADC values transmitted at 9600 baud via USB Serial.

#### 2. Digital Clients (The Interface)
The system supports both a desktop-based Web portal and a mobile-first Flutter application.
- **Web App (React/Vite/TS)**: Utilizes the **Web Serial API** to connect directly to hardware via USB. Local prediction in `glove-logic.ts` matches gestures against a letter matrix for instant visual feedback.
- **Mobile App (Flutter)**: Connects to the glove via **Bluetooth Low Energy (BLE)** or USB Serial, providing portability. Replicates the local prediction logic for a consistent experience across platforms.

#### 3. Backend Core (The Brain)
The **NestJS** backend acts as the central orchestrator with modular architecture.
- **GloveModule**: Receives text from accumulated gestures and orchestrates the correction → TTS pipeline.
- **AiModule** (`SentenceService` + `GroqService`): Implements multi-tier correction logic using Groq (LLaMA 3) as primary and Gemini as fallback.
- **TtsModule** (`TtsService` + `ElevenLabsService`): Manages speech synthesis with Ghaymah as primary, ElevenLabs as secondary, and Google Translate TTS as the ultimate fallback.

#### 4. Intelligence & Data (The Cloud)
External cloud services provide the intelligence that makes the system truly fluid.
- **Sentence Correction**: **Groq** (Primary — fast LLaMA 3 inference) and **Gemini** (Fallback) handle complex Arabic grammar correction.
- **Speech Synthesis**: **Ghaymah** provides high-quality Arabic TTS, with **ElevenLabs** and **Google Translate TTS** as cascading fallbacks.
- **Data Persistence**: **MongoDB** stores user profiles, gesture history, chat messages, and usage analytics.

---
> [!NOTE]
> This "distributed" approach (processing on both Edge and Cloud) allows the system to remain functional and responsive even when network conditions fluctuate. The local Trie fallback ensures the user is never left without communication.
