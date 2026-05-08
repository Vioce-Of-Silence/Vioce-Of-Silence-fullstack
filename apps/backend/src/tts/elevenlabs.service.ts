import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ElevenLabsService {
  private readonly logger = new Logger('ElevenLabs');
  private readonly apiKey: string;
  private readonly voiceId: string;

  // ── Circuit breaker ────────────────────────────────────────────────────────
  // If ElevenLabs returns 401/402/403 (auth/payment/forbidden), disable it
  // for a cooldown period so we don't keep wasting time on failed requests.
  private disabled = false;
  private disabledUntil = 0;
  private readonly COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

  constructor(private config: ConfigService) {
    this.apiKey = config.get<string>('ELEVENLABS_API_KEY', '');
    this.voiceId = config.get<string>('ELEVENLABS_VOICE_ID', 'IES4nrmZdUBHByLBde0P');
  }

  get isConfigured(): boolean {
    if (!this.apiKey || this.apiKey.length < 10) return false;

    // Check circuit breaker
    if (this.disabled) {
      if (Date.now() < this.disabledUntil) return false;
      // Cooldown expired — re-enable and try again
      this.disabled = false;
      this.logger.log('ElevenLabs cooldown expired — re-enabling');
    }

    return true;
  }

  async synthesize(text: string): Promise<Buffer | null> {
    if (!this.isConfigured) return null;

    const url = `https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': this.apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.30,
            similarity_boost: 0.80,
            style: 0.45,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        const status = response.status;

        // 401 = bad key, 402 = no credits, 403 = forbidden
        if (status === 401 || status === 402 || status === 403) {
          const reason = status === 402 ? 'credits exhausted' : status === 401 ? 'invalid API key' : 'forbidden';
          this.logger.error(
            `ElevenLabs ${status} (${reason}) — disabling for ${this.COOLDOWN_MS / 60000} min. ` +
            `Falling back to free TTS.`,
          );
          this.disabled = true;
          this.disabledUntil = Date.now() + this.COOLDOWN_MS;
        } else if (status === 429) {
          this.logger.warn('ElevenLabs rate limited (429) — skipping this request');
        } else {
          this.logger.warn(`ElevenLabs API error: ${status}`);
        }

        return null;
      }

      const arrayBuffer = await response.arrayBuffer();
      this.logger.debug(`ElevenLabs synthesized ${text.length} chars`);
      return Buffer.from(arrayBuffer);
    } catch (err: any) {
      if (err.name === 'TimeoutError' || err.name === 'AbortError') {
        this.logger.warn('ElevenLabs request timed out (15s)');
      } else {
        this.logger.error(`ElevenLabs TTS failed: ${err.message}`);
      }
      return null;
    }
  }
}
