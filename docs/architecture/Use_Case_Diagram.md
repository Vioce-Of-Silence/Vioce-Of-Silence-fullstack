# Use Case Diagram

The following diagram illustrates the functional requirements of the **Voice to Silence** project, showing the interactions between different users, the hardware glove, and the common backend infrastructure shared by the **Web** and **Flutter** applications.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#00d2ff',
    'primaryTextColor': '#fff',
    'primaryBorderColor': '#00d2ff',
    'lineColor': '#888',
    'secondaryColor': '#003459',
    'tertiaryColor': '#007ea7',
    'mainBkg': '#0a192f',
    'nodeBorder': '#00d2ff'
  }
} }%%
graph TD
    %% Class Definitions
    classDef actor fill:#003459,stroke:#00d2ff,stroke-width:2px,color:#fff,font-weight:bold;
    classDef interface fill:#007ea7,stroke:#00d2ff,stroke-width:1px,color:#fff;
    classDef case fill:#0a192f,stroke:#00d2ff,stroke-width:1.5px,color:#fff,rx:20,ry:20;
    classDef external fill:#1d3557,stroke:#a8dadc,stroke-width:2px,color:#fff,stroke-dasharray: 5 5;

    %% Actors
    subgraph Actors ["Users & hardware"]
        direction LR
        User["👩‍💼 Deaf/Mute User"]:::actor
        Recipient["👂 Hearing Individual"]:::actor
        Admin["🔑 Admin"]:::actor
        GloveHardware[["🧤 Glove Hardware"]]:::external
    end

    %% Client Interfaces
    subgraph Clients ["Digital Platforms"]
        direction TB
        WebApp["🌐 Web Application"]:::interface
        FlutterApp["📱 Flutter Mobile App"]:::interface
    end

    %% System Boundary
    subgraph System ["Voice to Silence Core"]
        direction TB
        
        %% Use Cases
        UC1([Auth: Login / Signup]):::case
        UC2([Connect & Calibrate Glove]):::case
        UC3([Real-time Gesture Translation]):::case
        UC4([Voice/Text Output - HUD]):::case
        UC5([Instant Messaging / Chat]):::case
        UC6([Manage Training Data]):::case
        UC7([View Usage Stats & Profile]):::case
        UC8([Educational: Sign Tutorials]):::case
        UC9([System Management]):::case
    end

    %% Interaction Links
    User --- WebApp
    User --- FlutterApp
    
    WebApp --- UC1
    WebApp --- UC2
    WebApp --- UC3
    WebApp --- UC5
    WebApp --- UC7
    WebApp --- UC8

    FlutterApp --- UC1
    FlutterApp --- UC2
    FlutterApp --- UC3
    FlutterApp --- UC5
    FlutterApp --- UC7

    GloveHardware -- "Sensor Data" --> UC3
    
    UC3 -- "Triggers" --> UC4
    UC4 -- "Heard By" --> Recipient
    
    Recipient --- UC5
    
    Admin --- UC9
    Admin --- UC6
    
    User --- UC6

    %% Link Styling
    linkStyle default stroke:#888,stroke-width:1px,fill:none;
    linkStyle 16 stroke:#00d2ff,stroke-width:2px;
```

### Key Functional Components

| Component | Description |
| :--- | :--- |
| **Glove Interface** | Connects via Serial (Web) or Bluetooth (Mobile/Flutter) to send sensor telemetry. |
| **Real-time Translation** | Converts sensor patterns into Arabic letters and sentences using neural matching logic. |
| **HUD (Heads-Up Display)** | Provides immediate visual and audio feedback (Text-to-Speech) for the translated gestures. |
| **Chat System** | Allows asynchronous communication between users, supporting voice, text, and glove-input messages. |
| **Educational Module** | Features video tutorials for learning sign language and system usage. |
| **Shared Backend** | A single API source (Swagger documented) ensuring data consistency across both Web and Mobile platforms. |
