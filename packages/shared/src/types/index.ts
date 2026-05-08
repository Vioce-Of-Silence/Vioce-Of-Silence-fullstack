// ── API Response Envelope ────────────────────────────────────────────────────

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  statusCode?: number;
  timestamp?: string;
}

// ── Auth Types ───────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

// ── Chat Types ───────────────────────────────────────────────────────────────

export interface ChatMessage {
  _id: string;
  sender: string | { _id: string; name: string; email: string };
  receiver: string | { _id: string; name: string; email: string };
  message: string;
  messageType: 'text' | 'glove' | 'voice';
  isGloveInput: boolean;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  _id: string;
  user: { _id: string; name: string; email: string };
  lastMessage: ChatMessage;
  unreadCount: number;
}

// ── Glove Types ──────────────────────────────────────────────────────────────

export interface SpeakResult {
  correctedText: string;
  changed: boolean;
  audio?: { base64: string; format: string };
}

export interface GestureResult {
  gesture: { id: string; letter: string; confidence: number };
}

export interface CorrectionResult {
  corrected: string;
  changed: boolean;
}

// ── Video Types ──────────────────────────────────────────────────────────────

export interface VideoItem {
  _id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  category: string;
  views: number;
  duration: number;
  uploadedBy?: string;
  createdAt: string;
}
