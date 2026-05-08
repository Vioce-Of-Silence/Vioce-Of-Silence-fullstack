import { Injectable, Logger } from '@nestjs/common';
import { GroqService } from './groq.service';

@Injectable()
export class SentenceService {
  private readonly logger = new Logger('Sentence');

  constructor(private readonly groq: GroqService) {}

  /** Correct a full sentence — Groq primary, passthrough fallback */
  async correctSentence(text: string): Promise<string> {
    if (!text?.trim()) return text;
    const trimmed = text.trim();
    if (trimmed.length < 2) return trimmed;

    // Tier 1: Groq
    if (this.groq.isConfigured) {
      try {
        const corrected = await this.groq.correctSentence(trimmed);
        if (corrected && corrected !== trimmed) {
          this.logger.log(`Corrected: [${trimmed}] → [${corrected}]`);
          return corrected;
        }
      } catch (err: any) {
        this.logger.warn(`Groq correction failed: ${err.message}`);
      }
    }

    // Fallback: return original
    return trimmed;
  }

  /** Correct a single word */
  async correctWord(word: string): Promise<string> {
    if (!word?.trim() || word.trim().length < 2) return word;
    return this.correctSentence(word.trim());
  }
}
