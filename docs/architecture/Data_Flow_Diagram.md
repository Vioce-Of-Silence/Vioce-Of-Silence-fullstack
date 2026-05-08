# Data Flow Diagram (DFD)

This diagram visualizes how data moves through the **Voice to Silence** ecosystem, from the physical hardware sensors to the persistent cloud storage and back to the user as synthesized audio.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#00d2ff',
    'primaryTextColor': '#fff',
    'secondaryColor': '#003459',
    'tertiaryColor': '#007ea7',
    'mainBkg': '#0a192f',
    'nodeBorder': '#00d2ff'
  }
} }%%
graph LR
    %% Entities
    Glove[🧤 Glove Sensors]
    User[👩‍💼 Deaf/Mute User]
    Admin[🔑 Admin]
    Recipient[👂 Hearing Recipient]

    %% Processes
    P1((P1: Gesture Recognition))
    P2((P2: Speech Processing))
    P3((P3: AI Correction Service))
    P4((P4: Account Management))

    %% Data Stores
    D1[(D1: LocalStorage)]
    D2[(D2: MongoDB Cloud)]

    %% Data Flows
    Glove -- "Raw Sensor Telemetry" --> P1
    P1 -- "Calibration Data" --> D1
    D1 -- "Min/Max Thresholds" --> P1
    
    P1 -- "Predicted Characters" --> User
    P1 -- "Raw Arabic Sentences" --> P2
    
    P2 -- "Sentence Correction Request" --> P3
    P3 -- "Grammatically Correct Arabic" --> P2
    
    P2 -- "Message & Usage Data" --> D2
    P2 -- "Synthesized Audio" --> User
    P2 -- "Audio Output" --> Recipient
    
    User -- "Login / Profile Info" --> P4
    P4 -- "User Credentials" --> D2
    Admin -- "Training Data Audit" --> D2
    D2 -- "User Stats" --> P4
    P4 -- "Profile Display" --> User
```

### Data Dictionary

| Data Flow | Format | Source -> Destination |
| :--- | :--- | :--- |
| **Sensor Telemetry** | Array [int] | Glove -> Recognition Engine |
| **Calibration Data** | JSON (Min/Max) | Recognition Engine -> Browser Cache |
| **Raw Sentences** | String (UTF-8) | Frontend -> Backend API |
| **Corrected Arabic** | String (Tashkeel) | AI Service -> Backend API |
| **Synthesized Audio** | Base64 (MP3) | Backend API -> Frontend Players |
| **Usage Data** | Document (MDB) | Backend API -> Cloud Database |
