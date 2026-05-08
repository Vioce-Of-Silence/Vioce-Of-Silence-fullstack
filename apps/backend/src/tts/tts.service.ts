import { Injectable, Logger } from '@nestjs/common';
import { ElevenLabsService } from './elevenlabs.service';

@Injectable()
export class TtsService {
  private readonly logger = new Logger('TTS');

  constructor(private readonly elevenLabs: ElevenLabsService) {}

  /**
   * Generate speech audio from text.
   * Fallback chain:
   *   1. ElevenLabs (primary — premium voice)
   *   2. Google Translate TTS (free, no key needed)
   *   3. null (frontend falls back to browser speechSynthesis)
   */
  async synthesize(text: string): Promise<{ base64: string; format: string; engine: string } | null> {
    if (!text?.trim()) return null;

    const processed = this.preprocess(text);

    // ── Tier 1: ElevenLabs ─────────────────────────────────────────────────
    if (this.elevenLabs.isConfigured) {
      try {
        const buffer = await this.elevenLabs.synthesize(processed);
        if (buffer) {
          this.logger.log(`TTS served by ElevenLabs (${processed.length} chars)`);
          return { base64: buffer.toString('base64'), format: 'mp3', engine: 'elevenlabs' };
        }
      } catch (err: any) {
        this.logger.warn(`ElevenLabs failed: ${err.message}`);
      }
    } else {
      this.logger.debug('ElevenLabs not available — skipping to fallback');
    }

    // ── Tier 2: Google Translate TTS (free) ────────────────────────────────
    try {
      const encoded = encodeURIComponent(processed);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=ar&client=tw-ob`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        this.logger.log(`TTS served by Google Translate (${processed.length} chars)`);
        return { base64: buf.toString('base64'), format: 'mp3', engine: 'google' };
      }
      this.logger.warn(`Google TTS returned ${res.status}`);
    } catch (err: any) {
      this.logger.error(`Google TTS fallback failed: ${err.message}`);
    }

    // ── No engine available ────────────────────────────────────────────────
    this.logger.warn('All TTS engines failed — returning null (frontend will use browser speech)');
    return null;
  }

  /** Normalize Arabic text for better TTS pronunciation */
  private preprocess(text: string): string {
    let t = text.trim();
    t = t.replace(/\s+/g, ' ');
    if (!/[.!?،؟]$/.test(t)) t += '.';
    return t;
  }
}
