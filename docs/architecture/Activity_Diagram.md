# Activity Diagram: Recognition Workflow

This diagram describes the logical flow of operations when a user interacts with the **Voice to Silence** system, from the initial hardware connection to the final spoken output.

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
stateDiagram-v2
    [*] --> Disconnected
    
    state Disconnected {
        direction LR
        ConnectGlove --> PortFound: Serial/BT Request
        PortFound --> Ready: Success
    }
    
    Ready --> Calibration: Reset Calibration
    Calibration --> Ready: Min/Max Values Set
    
    Ready --> ActiveHUD: Launch HUD (Collect=True)
    
    state ActiveHUD {
        direction TB
        [*] --> Sensing
        Sensing --> LocalPrediction: Receive Raw Data
        
        state LocalPrediction {
            direction LR
            Normalize --> CompareMapping
            CompareMapping --> LetterRecognized
        }
        
        LetterRecognized --> SentenceBuilding: If Letter Changed
        SentenceBuilding --> Sensing: Continue Loop
        
        SentenceBuilding --> BackendDispatch: Idle/Timeout (>15s)
    }
    
    state BackendDispatch {
        direction TB
        NeuralCorrection --> TTSSynthesis: Fixed Grammar
        TTSSynthesis --> AudioReturn: Audio Generated
    }
    
    AudioReturn --> PlayAudio: Audio Content Received
    PlayAudio --> ActiveHUD: Resume Sensing
    
    ActiveHUD --> Ready: Stop HUD
    Ready --> [*]
```

### Key Stages

| Stage | Description |
| :--- | :--- |
| **Connection** | The system searches for authorized Serial ports (Web) or Bluetooth devices (Mobile). |
| **Calibration** | Sensor thresholds are dynamically updated to match the specific user's hand range (Min/Max). |
| **Recognition Loop** | A high-frequency loop that normalizes raw sensor data into binary/mapped values for character prediction. |
| **Semantic Correction** | The backend uses AI to transform raw letters into grammatically correct Arabic sentences. |
| **Synthesis & Feedback** | The final result is spoken aloud and displayed on the HUD for immediate communication. |
