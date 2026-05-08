# Flutter Integration Guide

This guide provides setup instructions and code examples for integrating the Voice of Silence backend API with a Flutter mobile application.

---

## 1. Connection Setup

### Local Development

When running the backend on your computer and the Flutter app on a **physical device** or **emulator**, you cannot use `localhost`.

| Platform | Base URL |
|---|---|
| **Android Emulator** | `http://10.0.2.2:3000/api` |
| **iOS Simulator** | `http://localhost:3000/api` or `http://127.0.0.1:3000/api` |
| **Physical Device** | `http://<your-local-ip>:3000/api` (same Wi-Fi required) |
| **Production** | `https://your-domain.com/api` |

> Find your local IP: run `ipconfig` (Windows) or `ifconfig` (macOS/Linux), look for `IPv4 Address`.

### Base Configuration in Dart

```dart
class ApiConfig {
  // Change this based on your environment
  static const String baseUrl = 'http://10.0.2.2:3000/api'; // Android Emulator
  static const String socketUrl = 'http://10.0.2.2:3000';
}
```

---

## 2. Authentication

The API uses **JWT Bearer tokens**. Include the token in the `Authorization` header for all protected routes.

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<Map<String, dynamic>> login(String email, String password) async {
  final response = await http.post(
    Uri.parse('${ApiConfig.baseUrl}/auth/login'),
    headers: {'Content-Type': 'application/json'},
    body: jsonEncode({'email': email, 'password': password}),
  );

  if (response.statusCode == 200) {
    final data = jsonDecode(response.body);
    final token = data['data']['token'] as String;
    // Save token securely (e.g., using flutter_secure_storage)
    return data['data'];
  }
  throw Exception('Login failed: ${response.statusCode}');
}

/// Helper to create authenticated headers
Map<String, String> authHeaders(String token) => {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer $token',
};
```

---

## 3. Response Format

All API responses follow a consistent envelope:

```dart
class ApiResponse<T> {
  final bool success;
  final String? message;
  final T? data;
  final int? statusCode;

  ApiResponse({this.success = false, this.message, this.data, this.statusCode});

  factory ApiResponse.fromJson(Map<String, dynamic> json, T Function(dynamic) fromData) {
    return ApiResponse(
      success: json['success'] ?? false,
      message: json['message'],
      data: json['data'] != null ? fromData(json['data']) : null,
      statusCode: json['statusCode'],
    );
  }
}
```

---

## 4. Glove Speak (Core Feature)

Send accumulated gesture text for AI correction and TTS synthesis:

```dart
Future<Map<String, dynamic>> speak(String text, String token) async {
  final response = await http.post(
    Uri.parse('${ApiConfig.baseUrl}/glove/speak'),
    headers: authHeaders(token),
    body: jsonEncode({
      'text': text,
      'action': 'Text',
    }),
  );

  if (response.statusCode == 200) {
    final data = jsonDecode(response.body);
    return data['data'];
    // data['data']['correctedText'] → corrected Arabic string
    // data['data']['audio']['base64'] → Base64-encoded MP3
    // data['data']['audio']['format'] → 'mp3'
  }
  throw Exception('Speak failed: ${response.statusCode}');
}
```

---

## 5. Text-to-Speech Playback

### Option A: Use Backend TTS (Recommended)

The backend handles the full TTS pipeline (Ghaymah → ElevenLabs → Google TTS fallback). Audio is returned as Base64 MP3 in the `/glove/speak` response.

```dart
import 'dart:convert';
import 'dart:typed_data';
import 'package:just_audio/just_audio.dart';

class TtsPlayer {
  final AudioPlayer _player = AudioPlayer();

  /// Play Base64-encoded audio from the backend response
  Future<void> playBase64Audio(String base64Audio) async {
    final bytes = base64Decode(base64Audio);
    await _player.setAudioSource(
      AudioSource.uri(Uri.dataFromBytes(bytes, mimeType: 'audio/mpeg')),
    );
    await _player.play();
  }

  void dispose() => _player.dispose();
}
```

### Option B: Direct ElevenLabs API (Client-Side)

For lower latency, you can call ElevenLabs directly from the Flutter app:

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:just_audio/just_audio.dart';

class ElevenLabsTTS {
  static const String apiKey = 'YOUR_ELEVENLABS_API_KEY';
  static const String voiceId = 'JBFqnCBsd6RMkjVDRZzb';
  static const String apiUrl = 'https://api.elevenlabs.io/v1/text-to-speech';

  final AudioPlayer _player = AudioPlayer();

  Future<void> speak(String text) async {
    if (text.trim().isEmpty) return;

    try {
      final response = await http.post(
        Uri.parse('$apiUrl/$voiceId'),
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg',
        },
        body: jsonEncode({
          'text': text,
          'model_id': 'eleven_multilingual_v2',
          'voice_settings': {
            'stability': 0.30,
            'similarity_boost': 0.80,
            'style': 0.45,
            'use_speaker_boost': true,
          },
        }),
      );

      if (response.statusCode == 200) {
        await _player.setAudioSource(
          AudioSource.uri(
            Uri.dataFromBytes(response.bodyBytes, mimeType: 'audio/mpeg'),
          ),
        );
        await _player.play();
      } else {
        // Fallback to backend TTS
        print('ElevenLabs error: ${response.statusCode}');
      }
    } catch (e) {
      print('ElevenLabs TTS failed: $e');
    }
  }

  void dispose() => _player.dispose();
}
```

---

## 6. Real-Time Chat (Socket.IO)

Use the `socket_io_client` package for real-time messaging.

```dart
import 'package:socket_io_client/socket_io_client.dart' as IO;

class ChatSocket {
  late IO.Socket socket;

  void connect(String userId) {
    socket = IO.io(ApiConfig.socketUrl, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': false,
    });

    socket.connect();

    socket.onConnect((_) {
      print('Socket connected');
      socket.emit('join', userId);
    });

    socket.on('newMessage', (data) {
      // Handle incoming message
      print('New message: $data');
    });

    socket.on('messageRead', (data) {
      // Handle read receipt
      print('Message read: $data');
    });
  }

  void sendMessage(String receiverId, String message, {String type = 'text'}) {
    socket.emit('sendMessage', {
      'receiverId': receiverId,
      'message': message,
      'messageType': type,
    });
  }

  void disconnect() => socket.dispose();
}
```

---

## 7. File Uploads (Audio/Video)

Use `http.MultipartRequest` for sending files:

```dart
Future<void> sendAudioMessage(String recipientId, String filePath, String token) async {
  var request = http.MultipartRequest(
    'POST',
    Uri.parse('${ApiConfig.baseUrl}/chat/send'),
  );

  request.headers.addAll(authHeaders(token));
  request.fields['receiverId'] = recipientId;
  request.fields['messageType'] = 'voice';
  request.files.add(await http.MultipartFile.fromPath('audio', filePath));

  var response = await request.send();
  if (response.statusCode != 200) {
    throw Exception('Upload failed: ${response.statusCode}');
  }
}
```

---

## 8. Device Registration

Register the Flutter app as a connected IoT device:

```dart
Future<void> registerDevice(String token, String deviceName) async {
  final response = await http.post(
    Uri.parse('${ApiConfig.baseUrl}/devices/register'),
    headers: authHeaders(token),
    body: jsonEncode({
      'name': deviceName,
      'type': 'mobile',
      'platform': 'flutter',
    }),
  );

  if (response.statusCode != 201) {
    throw Exception('Device registration failed');
  }
}
```

---

## 9. Profile Statistics

Fetch real-time usage stats for the logged-in user:

```dart
Future<Map<String, dynamic>> getProfileStats(String token) async {
  final response = await http.get(
    Uri.parse('${ApiConfig.baseUrl}/users/profile/stats'),
    headers: authHeaders(token),
  );

  if (response.statusCode == 200) {
    final data = jsonDecode(response.body);
    return data['data']['stats'];
    // { messagesSent, gesturesRecognized, practiceTime, ... }
  }
  throw Exception('Failed to load stats');
}
```

---

## 10. Dependencies

Add these to your `pubspec.yaml`:

```yaml
dependencies:
  http: ^1.1.0
  just_audio: ^0.9.36
  socket_io_client: ^2.0.3+1
  flutter_secure_storage: ^9.0.0
```

---

## 11. API Documentation

For the full endpoint reference with request/response schemas:
- **Live Swagger UI:** `http://<your-ip>:3000/api-docs`
- **Static spec:** [`docs/api/openapi.json`](openapi.json)
- **API Guide:** [`docs/api/API_GUIDE.md`](API_GUIDE.md)
