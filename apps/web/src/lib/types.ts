// =============================================================================
// Voice of Silence — Shared API Response Types
// These mirror the shapes returned by the backend utils/response.ts helpers.
// =============================================================================

// ── Standard success response ─────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  status?: number;
  statusCode?: number;
  data?: T;
}

// ── Paginated response ────────────────────────────────────────────────────────

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedApiResponse<T = unknown> {
  success: boolean;
  data: T[];
  pagination: PaginationMeta;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt?: string;
  lastLogin?: string;
  isActive?: boolean;
}

export interface AuthPayload {
  token: string;
  refreshToken: string;
  user: AuthUser;
}

export type LoginResponse    = ApiResponse<AuthPayload>;
export type RegisterResponse = ApiResponse<AuthPayload>;
export type RefreshResponse  = ApiResponse<{ token: string; refreshToken: string }>;
export type ProfileResponse  = ApiResponse<{ user: AuthUser }>;

// ── Glove / Gestures ──────────────────────────────────────────────────────────

export interface GestureRecord {
  _id: string;
  user: string;
  sensorData: {
    flexSensors: number[];
    timestamp?: number;
  };
  predictedLetter?: string;
  confidence: number;
  isFrontendData: boolean;
  isTrainingData: boolean;
  actualLetter?: string;
  deviceInfo?: {
    deviceId?: string;
    firmwareVersion?: string;
    batteryLevel?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SpeakPayload {
  Text: string;
  correctedText: string;
  audio: {
    base64: string | null;
    type: 'audio/mp3';
  };
}

export type SpeakResponse   = ApiResponse<SpeakPayload>;
export type GestureResponse = ApiResponse<{ saved: boolean; gestureId: string }>;

// ── Chat ──────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  _id: string;
  sender: { _id: string; name: string; email: string } | string;
  receiver: { _id: string; name: string; email: string } | string;
  messageType: 'text' | 'voice';
  message?: string;
  audioPath?: string;
  audioDuration: number;
  isRead: boolean;
  readAt?: string;
  isDeleted: boolean;
  isGloveInput: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  _id: string;
  user: { _id: string; name: string; email: string };
  lastMessage: ChatMessage;
  unreadCount: number;
}

export type MessagesResponse      = PaginatedApiResponse<ChatMessage>;
export type ConversationsResponse = ApiResponse<{ conversations: Conversation[] }>;
export type SendMessageResponse   = ApiResponse<{ message: ChatMessage }>;

// ── Videos ───────────────────────────────────────────────────────────────────

export interface Video {
  _id: string;
  title: string;
  description: string;
  category: 'alphabet' | 'words' | 'sentences' | 'advanced' | 'practice';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  videoPath: string;
  thumbnailPath?: string;
  duration: number;
  viewCount: number;
  isPublished: boolean;
  uploadedBy?: { _id: string; name: string; email: string };
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VideoListData {
  videos: Video[];
  pagination: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalItems: number;
  };
}

export type VideosResponse = ApiResponse<VideoListData>;
export type VideoResponse  = ApiResponse<{ video: Video }>;

// ── Users ─────────────────────────────────────────────────────────────────────

export interface UserStats {
  messagesSent: number;
  gesturesRecognized: number;
  totalHours: number;
}

export type UserStatsResponse = ApiResponse<{ stats: UserStats }>;
export type FindUserResponse  = ApiResponse<{ user: { _id: string; name: string; email: string } }>;

// ── Devices ──────────────────────────────────────────────────────────────────

export interface Device {
  _id: string;
  user: string;
  deviceId: string;
  name: string;
  connectionType: 'BLE' | 'WIFI';
  firmwareVersion?: string;
  batteryLevel: number;
  lastConnected: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DevicesResponse = ApiResponse<{ devices: Device[] }>;
export type DeviceResponse  = ApiResponse<{ device: Device }>;

// ── Sessions ──────────────────────────────────────────────────────────────────

export interface Session {
  _id: string;
  user: string;
  deviceId: string;
  language: 'ar' | 'en';
  startTime: string;
  endTime?: string;
  status: 'active' | 'completed' | 'cancelled';
  metrics?: {
    totalLetters?: number;
    accuracy?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export type SessionResponse        = ApiResponse<{ session: Session }>;
export type SessionHistoryResponse = ApiResponse<{ sessions: Session[]; total: number; page: number; limit: number }>;

// ── Health check ──────────────────────────────────────────────────────────────

export interface HealthData {
  success: boolean;
  message: string;
  timestamp: string;
  environment: string;
}
