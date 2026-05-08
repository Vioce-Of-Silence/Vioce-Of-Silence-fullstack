# Flutter Integration Guide

This guide provides setup instructions and code examples for integrating the Smart Glove API with a Flutter mobile application.

## 1. Connection Setup

### Local Development
When running the backend on your computer and the Flutter app on a **physical device** or **emulator**, you cannot use `localhost`.

- **Physical Device**: Use your computer's local IP address (e.g., `192.168.1.5`). Ensure both are on the same Wi-Fi.
- **Android Emulator**: Use `10.0.2.2` to refer to your computer's `localhost`.
- **iOS Simulator**: `localhost` or `127.0.0.1` usually works fine.

### Base Configuration in Dart
```dart
class ApiConfig {
  static const String baseUrl = 'http://10.0.2.2:3000/api'; // For Android Emulator
  static const String socketUrl = 'http://10.0.2.2:3000';
}
```

## 2. Authentication

The API uses JWT (JSON Web Tokens). Include the token in the `Authorization` header for protected routes.

```dart
import 'package:http/http.dart' as http;

Future<void> login(String email, String password) async {
  final response = await http.post(
    Uri.parse('${ApiConfig.baseUrl}/auth/login'),
    body: {'email': email, 'password': password},
  );
  
  if (response.statusCode == 200) {
    // Save token securely (e.g., using flutter_secure_storage)
    final data = jsonDecode(response.body);
    final token = data['data']['token'];
  }
}
```

## 3. Real-Time Communication (Socket.io)

For the chat and real-time glove data, use the `socket_io_client` package.

```dart
import 'package:socket_io_client/socket_io_client.dart' as IO;

IO.Socket socket = IO.io(ApiConfig.socketUrl, <String, dynamic>{
  'transports': ['websocket'],
  'autoConnect': false,
});

void connectSocket(String userId) {
  socket.connect();
  socket.onConnect((_) {
    print('Connected');
    socket.emit('join', userId);
  });
}
```

## 4. Handling File Uploads (Audio/Video)

Use `http.MultipartRequest` for sending files.

```dart
Future<void> sendAudioMessage(String recipientId, String filePath) async {
  var request = http.MultipartRequest('POST', Uri.parse('${ApiConfig.baseUrl}/chat/send'));
  request.fields['receiverId'] = recipientId;
  request.files.add(await http.MultipartFile.fromPath('audio', filePath));
  
  var response = await request.send();
}
```

## 5. Text-to-Speech (ElevenLabs — Primary Voice)

The project uses **ElevenLabs** as the primary TTS engine across all platforms. For Flutter, you can call the ElevenLabs API directly or use the backend `/api/glove/speak` endpoint.

### Direct ElevenLabs API (Recommended)

```dart
import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import 'package:just_audio/just_audio.dart';

class ElevenLabsTTS {
  static const String apiKey = 'YOUR_ELEVENLABS_API_KEY';
  static const String voiceId = 'IES4nrmZdUBHByLBde0P';
  static const String apiUrl = 'https://api.elevenlabs.io/v1/text-to-speech';

  final AudioPlayer _player = AudioPlayer();

  /// Speak Arabic text using ElevenLabs with humanized voice settings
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
            'stability': 0.30,           // Natural pitch variation
            'similarity_boost': 0.80,    // Keeps voice identity
            'style': 0.45,               // Warm & conversational
            'use_speaker_boost': true,   // Clearer, more present
          },
        }),
      );

      if (response.statusCode == 200) {
        // Play the audio bytes directly
        await _player.setAudioSource(
          AudioSource.uri(Uri.dataFromBytes(
            response.bodyBytes,
            mimeType: 'audio/mpeg',
          )),
        );
        await _player.play();
      } else {
        print('ElevenLabs error: ${response.statusCode}');
        // Fallback to backend TTS
        await _speakViaBackend(text);
      }
    } catch (e) {
      print('ElevenLabs TTS failed: $e');
      await _speakViaBackend(text);
    }
  }

  /// Fallback: Use the backend /api/glove/speak endpoint
  Future<void> _speakViaBackend(String text) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/glove/speak'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'text': text,
          'action': 'Text',
          'saveToChat': false,
        }),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final base64Audio = data['data']?['audio']?['base64'];
        if (base64Audio != null) {
          final bytes = base64Decode(base64Audio);
          await _player.setAudioSource(
            AudioSource.uri(Uri.dataFromBytes(bytes, mimeType: 'audio/mpeg')),
          );
          await _player.play();
        }
      }
    } catch (e) {
      print('Backend TTS also failed: $e');
    }
  }

  void dispose() {
    _player.dispose();
  }
}
```

### Dependencies (pubspec.yaml)
```yaml
dependencies:
  just_audio: ^0.9.36
  http: ^1.1.0
```

## 6. Fetching Profile Statistics

You can fetch real-time activity stats (messages sent, gestures recognized) for the logged-in user.

```dart
Future<Map<String, dynamic>> getProfileStats(String token) async {
  final response = await http.get(
    Uri.parse('${ApiConfig.baseUrl}/users/profile/stats'),
    headers: {'Authorization': 'Bearer $token'},
  );
  
  if (response.statusCode == 200) {
    final data = jsonDecode(response.body);
    return data['data']['stats']; // { messagesSent: X, gesturesRecognized: Y }
  }
  throw Exception('Failed to load stats');
}
```

## 7. API Documentation
Access the live interactive documentation at:
`http://<your-ip>:3000/api-docs`
