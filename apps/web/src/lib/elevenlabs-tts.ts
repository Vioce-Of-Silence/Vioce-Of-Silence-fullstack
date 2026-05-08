/**
 * ElevenLabs Browser TTS Client
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides a direct browser-side ElevenLabs TTS function that bypasses the
 * backend entirely.  This is used as the PRIMARY voice engine across the
 * entire frontend (Speak page, Chat page, etc.).
 *
 * Fallback chain:
 *   1. ElevenLabs API (direct from browser)
 *   2. Backend /api/glove/speak endpoint (which also uses ElevenLabs)
 *   3. Browser speechSynthesis (last resort — robotic but always available)
 *
 * The API key is embedded via Vite env variable VITE_ELEVENLABS_API_KEY.
 * If not set, falls back to the backend route.
 */

// ── Configuration ────────────────────────────────────────────────────────────

const ELEVENLABS_VOICE_ID  = import.meta.env.VITE_ELEVENLABS_VOICE_ID  || 'IES4nrmZdUBHByLBde0P';
const ELEVENLABS_API_KEY   = import.meta.env.VITE_ELEVENLABS_API_KEY   || '';
const ELEVENLABS_API_URL   = 'https://api.elevenlabs.io/v1/text-to-speech';

/**
 * Voice settings tuned for natural, humanized Arabic speech.
 *
 *  stability:        0.30 — natural pitch variation (not monotone)
 *  similarity_boost: 0.80 — keeps voice identity while being expressive
 *  style:            0.45 — warm & conversational tone
 *  use_speaker_boost: true — clearer, more present voice
 */
const VOICE_SETTINGS = {
    stability: 0.30,
    similarity_boost: 0.80,
    style: 0.45,
    use_speaker_boost: true,
};

// ── Audio cache (avoid re-fetching identical sentences) ──────────────────────

const audioCache = new Map<string, string>();
const MAX_CACHE_SIZE = 20;

function cacheAudio(text: string, dataUrl: string): void {
    if (audioCache.size >= MAX_CACHE_SIZE) {
        // Evict oldest entry
        const firstKey = audioCache.keys().next().value;
        if (firstKey) {
            URL.revokeObjectURL(audioCache.get(firstKey) ?? '');
            audioCache.delete(firstKey);
        }
    }
    audioCache.set(text, dataUrl);
}

// ── Core TTS function ────────────────────────────────────────────────────────

/**
 * Speak Arabic text using ElevenLabs directly from the browser.
 *
 * This is the PRIMARY voice function for the entire frontend.
 * Falls back to browser speechSynthesis only if ElevenLabs fails.
 *
 * @param text - Arabic text to speak
 * @returns Promise that resolves when speech finishes (or starts, for fallback)
 */
export async function speakWithElevenLabs(text: string): Promise<void> {
    if (!text.trim()) return;

    const trimmed = text.trim();

    // 1. Check audio cache first
    const cached = audioCache.get(trimmed);
    if (cached) {
        return playAudioUrl(cached);
    }

    // 2. Try direct ElevenLabs API call from browser
    if (ELEVENLABS_API_KEY) {
        try {
            const audioUrl = await fetchElevenLabsAudio(trimmed);
            if (audioUrl) {
                cacheAudio(trimmed, audioUrl);
                return playAudioUrl(audioUrl);
            }
        } catch (err) {
            console.warn('ElevenLabs direct call failed, trying backend...', err);
        }
    }

    // 3. Try backend /api/glove/speak (which also uses ElevenLabs as primary)
    try {
        const backendAudio = await fetchBackendTTS(trimmed);
        if (backendAudio) {
            return playAudioUrl(backendAudio);
        }
    } catch (err) {
        console.warn('Backend TTS failed, falling back to browser speech...', err);
    }

    // 4. Last resort: browser speechSynthesis
    browserSpeechFallback(trimmed);
}

// ── ElevenLabs direct API call ───────────────────────────────────────────────

async function fetchElevenLabsAudio(text: string): Promise<string | null> {
    const url = `${ELEVENLABS_API_URL}/${ELEVENLABS_VOICE_ID}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'xi-api-key': ELEVENLABS_API_KEY,
            'Content-Type': 'application/json',
            'Accept': 'audio/mpeg',
        },
        body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: VOICE_SETTINGS,
        }),
    });

    if (!response.ok) {
        console.error(`ElevenLabs API error: ${response.status}`);
        return null;
    }

    const blob = await response.blob();
    return URL.createObjectURL(blob);
}

// ── Backend TTS fallback ─────────────────────────────────────────────────────

async function fetchBackendTTS(text: string): Promise<string | null> {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    const response = await fetch(`${baseUrl}/glove/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            text,
            action: 'Text',
            saveToChat: false,
        }),
    });

    if (!response.ok) return null;

    const data = await response.json();
    const base64 = data?.data?.audio?.base64;

    if (base64) {
        return `data:audio/mp3;base64,${base64}`;
    }

    return null;
}

// ── Audio playback utility ───────────────────────────────────────────────────

function playAudioUrl(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const audio = new Audio(url);
        audio.onended = () => resolve();
        audio.onerror = () => reject(new Error('Audio playback failed'));
        audio.play().catch(reject);
    });
}

// ── Browser speechSynthesis fallback ─────────────────────────────────────────

function browserSpeechFallback(text: string): void {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt    = new SpeechSynthesisUtterance(text);
    utt.lang     = 'ar-SA';
    utt.rate     = 0.85;
    utt.pitch    = 1.05;
    utt.volume   = 1.0;
    window.speechSynthesis.speak(utt);
}

/**
 * Stop any currently playing audio or speech synthesis.
 */
export function stopSpeaking(): void {
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
}
