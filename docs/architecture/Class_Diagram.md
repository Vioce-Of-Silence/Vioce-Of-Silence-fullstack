# Class Diagram

This diagram represents the structural layout of the **Voice to Silence** project, mapping the data models and state management blocks that define the system's core entities.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#00d2ff',
    'primaryTextColor': '#fff',
    'secondaryColor': '#003459',
    'tertiaryColor': '#007ea7',
    'mainBkg': '#0a192f',
    'nodeBorder': '#00d2ff',
    'lineColor': '#888'
  }
} }%%
classDiagram
    class User {
        +String name
        +String email
        +String role
        +Boolean isActive
        +Date lastLogin
        +comparePassword(pwd)
    }

    class GestureData {
        +ObjectId user
        +Number[] flexSensors
        +String predictedLetter
        +Number confidence
        +Boolean isTrainingData
        +String actualLetter
    }

    class Chat {
        +ObjectId sender
        +ObjectId receiver
        +String messageType
        +String message
        +String audioPath
        +Boolean isRead
        +markAsRead()
    }

    class Video {
        +String title
        +String category
        +String difficulty
        +String videoPath
        +Number viewCount
        +incrementViews()
    }

    class GloveStore {
        <<Frontend State>>
        +SerialPort[] ports
        +Boolean isCollecting
        +Number[] minValues
        +Number[] maxValues
        +connect()
        +disconnect()
        +toggleCollecting()
        +resetCalibration()
    }

    User "1" --> "*" GestureData : tracks
    User "1" --> "*" Chat : sends/receives
    User "1" --> "*" Video : uploads
    User "1" ..> GloveStore : uses
```

### Class Definitions

| Class | Type | Responsibility |
| :--- | :--- | :--- |
| **User** | Model | Manages identity, authentication, and role-based permissions (User/Admin). |
| **GestureData** | Model | Stores recorded sensor telemetry and prediction history for AI training and analytics. |
| **Chat** | Model | Handles the messaging history, supporting text-based and glove-generated voice messages. |
| **Video** | Model | Manages metadata and access to sign language tutorial videos. |
| **GloveStore** | Store | *Frontend:* Manages hardware lifecycle, local data streaming, and calibration thresholds. |
