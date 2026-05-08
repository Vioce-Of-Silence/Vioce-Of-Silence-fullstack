# System Architecture Diagram

This diagram represents the high-level architecture of the **Voice to Silence** ecosystem, showcasing the interaction between the physical hardware, digital client applications, the core backend, and external cloud services.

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
        Sensors["📡 Flex Sensors & IMU"]
        MCU["💻 ESP32 / Arduino MCU"]
        Sensors -->|Analog Signal| MCU
    end

    %% Layer 2: Digital Clients
    subgraph Layer2 ["📱 LAYER 2: DIGITAL CLIENTS"]
        direction TB
        WebApp["🌐 WEB INTERFACE"]
        subgraph WebStack ["React + TypeScript"]
            WSerial["🔗 Web Serial API"]
            WLogic["🧠 Local Prediction (JS)"]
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
        subgraph Express ["Node.js / Express Server"]
            Auth["� JWT / Auth"]
            GP["🧤 Glove Processor"]
            SS["🗂️ Sentence Service"]
            TTS_S["� TTS Orchestrator"]
        end
    end

    %% Layer 4: Intelligence & Data
    subgraph Layer4 ["🧠 LAYER 4: INTELLIGENCE & DATA"]
        direction LR
        subgraph CloudAI ["External AI Services"]
            Cohere/Arat-5["� Cohere/Arat-5 (Primary AI)"]
            Gemini["♊ Gemini (Fallback AI)"]
            Ghaymah["🎙️ Ghaymah (Vocal TTS)"]
        end
        DB[(🗄️ MongoDB Cloud)]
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
    SS <--> Cohere
    SS <--> Gemini
    SS --> TTS_S
    TTS_S <--> Ghaymah
    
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
    class Cohere,Gemini,Ghaymah,DB ai;
```

### Architectural Breakdown

| Layer | Component | Description |
| :--- | :--- | :--- |
| **Hardware** | Sensors & MCU | Captures finger flex and orientation. Pre-processes raw data before sending it to clients. |
| **Clients** | Web & Mobile | Handles user interface, device connection, and real-time visualization of gestures. |
| **Backend** | API & Services | Provides a centralized logic layer for authentication, data persistence, and service orchestration. |
| **Cloud** | AI & Database | **Storage:** MongoDB for persistent records. **AI:** External models for grammar correction and speech synthesis. |

### Detailed Architectural Description

The **Voice to Silence** system is structured into four distinct layers, ensuring a robust, low-latency, and multi-platform experience.

#### 1. Hardware Edge (The Input)
At the foundation of the system is the **Glove Hardware**. 
- **Sensors**: A array of 7 high-precision flex sensors and an Inertial Measurement Unit (IMU) capture the movement and orientation of the hand.
- **Microcontroller (MCU)**: An ESP32 or Arduino-based board reads analog signals from the sensors, discretizes the data into binary or multi-state values, and packages them into lightweight telemetry packets.

#### 2. Digital Clients (The Interface)
The system supports both a desktop-based Web portal and a mobile-first Flutter application.
- **Web App (React/TS)**: Utilizes the **Web Serial API** to connect directly to the hardware via USB. It features a "Local Prediction" tier that matches gestures against a cached matrix for instant visual feedback.
- **Mobile App (Flutter)**: Connects to the glove via **Bluetooth Low Energy (BLE)**, providing portability. It replicates the local prediction logic to ensure a consistent experience across devices.

#### 3. Backend Core (The Brain)
The **Node.js/Express** backend acts as the central orchestrator.
- **Glove Processor**: Receives raw character streams and manages the accumulation of letters into logical sentences.
- **Sentence Service**: Implements the **Multi-Tier Correction Logic**. It communicates with cloud AI models to transform disjointed letters into grammatically perfect Arabic.
- **TTS Orchestrator**: Manages the synthesis of the final corrected text into a voice buffer.

#### 4. Intelligence & Data (The Cloud)
External cloud services provide the "intelligence" that makes the system truly fluid.
- **Semantic AI**: Uses **Cohere (Primary)** and **Gemini (Fallback)** to handle complex Arabic grammar and context correction.
- **Vocal AI**: **Ghaymah** provides high-quality Arabic Text-to-Speech synthesis, with a fallback to Google TTS services.
- **Data Persistence**: **MongoDB Cloud** stores user profiles, training gesture data, and communication history, enabling long-term usage analytics and AI model refinement.

---
> [!NOTE]
> This "Distributed" approach (Processing on both Edge and Cloud) allows the system to remain functional and fast even when network conditions fluctuate.
