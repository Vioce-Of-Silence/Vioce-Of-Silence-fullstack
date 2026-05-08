# Class Diagram

This diagram represents the structural layout of the **Voice of Silence** project, mapping the data models and state management blocks that define the system's core entities.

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
        +String password
        +String role
        +Boolean isActive
        +Date lastLogin
        +Date createdAt
        +comparePassword(pwd)
    }

    class GestureData {
        +ObjectId user
        +Number[] flexSensors
        +String predictedLetter
        +Number confidence
        +Boolean isTrainingData
        +String actualLetter
        +Date createdAt
    }

    class Chat {
        +ObjectId sender
        +ObjectId receiver
        +String message
        +String messageType
        +String audioPath
        +Boolean isGloveInput
        +Boolean isRead
        +Date createdAt
        +markAsRead()
    }

    class Video {
        +String title
        +String description
        +String category
        +String videoUrl
        +String thumbnailUrl
        +Number views
        +Number duration
        +ObjectId uploadedBy
        +Date createdAt
        +incrementViews()
    }

    class Device {
        +ObjectId user
        +String name
        +String type
        +String platform
        +String firmwareVersion
        +Date lastSeen
        +Boolean isOnline
        +Date createdAt
    }

    class Session {
        +ObjectId user
        +Date startTime
        +Date endTime
        +Number gestureCount
        +Number duration
        +Date createdAt
    }

    class GloveStore {
        <<Frontend State>>
        +SerialPort port
        +Boolean isConnected
        +Boolean isCollecting
        +Number[] rawValues
        +Number[] minValues
        +Number[] maxValues
        +String currentLetter
        +String sentence
        +connect()
        +disconnect()
        +toggleCollecting()
        +resetCalibration()
    }

    class AuthStore {
        <<Frontend State>>
        +String token
        +Object user
        +Boolean isAuthenticated
        +login()
        +logout()
        +register()
    }

    User "1" --> "*" GestureData : tracks
    User "1" --> "*" Chat : sends/receives
    User "1" --> "*" Video : uploads
    User "1" --> "*" Device : owns
    User "1" --> "*" Session : records
    User "1" ..> GloveStore : uses
    User "1" ..> AuthStore : authenticates
```

### Class Definitions

| Class | Type | Module | Responsibility |
| :--- | :--- | :--- | :--- |
| **User** | Mongoose Schema | `UsersModule` | Identity, authentication (hashed password), role-based permissions (user/admin), activity timestamps. |
| **GestureData** | Mongoose Schema | `GloveModule` | Stores recorded sensor telemetry, predicted letters, confidence scores, and optional training labels. |
| **Chat** | Mongoose Schema | `ChatModule` | Messaging history supporting text, voice, and glove-generated messages with read status tracking. |
| **Video** | Mongoose Schema | `VideosModule` | Educational video metadata, streaming URLs, view counts, and categorization. |
| **Device** | Mongoose Schema | `DevicesModule` | Registered IoT devices (gloves, mobile apps) with heartbeat tracking and online status. |
| **Session** | Mongoose Schema | `SessionsModule` | Usage sessions with start/end timestamps and gesture counts for analytics. |
| **GloveStore** | Zustand Store | Frontend | Hardware lifecycle, serial port connection, sensor data streaming, calibration thresholds, and letter accumulation. |
| **AuthStore** | Zustand Store | Frontend | JWT token management, user profile, and authentication state. |
