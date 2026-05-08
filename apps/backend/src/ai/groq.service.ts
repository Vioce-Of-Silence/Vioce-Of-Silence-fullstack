import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GroqService {
  private readonly logger = new Logger('Groq');
  private readonly apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
  private readonly primaryModel = 'llama-3.3-70b-versatile';
  private readonly fallbackModel = 'llama3-8b-8192';
  private readonly apiKey: string;

  private readonly SYSTEM_PROMPT = `أنت مصحح لغوي عربي متخصص ودقيق.
مهمتك الوحيدة: تصحيح الإملاء والنحو في النص العربي المدخل.
القواعد الصارمة:
1. أخرج النص المصحح فقط — بدون أي شرح أو تعليق أو مقدمة.
2. لا تضف كلمات أو جملاً جديدة لم تكن في النص الأصلي.
3. لا تحذف كلمات من النص الأصلي.
4. إذا كان النص صحيحاً تماماً، أعده كما هو بدون أي تغيير.
5. صحح الأخطاء الإملائية والشكل والتشكيل إذا كان ضرورياً.
6. الكلمات الفردية: صحح الإملاء فقط، لا تحولها إلى جمل.
7. النص المكتوب من حروف متفرقة: اجمعها كلمة صحيحة واحدة.`;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('GROQ_API_KEY', '');
  }

  get isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.startsWith('gsk_') && this.apiKey.length > 20;
  }

  async correctSentence(text: string): Promise<string> {
    if (!text?.trim() || text.trim().length < 2) return text;
    if (!this.isConfigured) throw new Error('GROQ_API_KEY not configured');

    try {
      return await this.callGroq(text.trim(), this.primaryModel);
    } catch (err: any) {
      if (err.message?.startsWith('GROQ_RATE_LIMITED')) throw err;
      this.logger.warn(`Primary model failed, trying fallback: ${err.message}`);
      return this.callGroq(text.trim(), this.fallbackModel);
    }
  }

  private async callGroq(text: string, model: string): Promise<string> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: this.SYSTEM_PROMPT },
          { role: 'user', content: text },
        ],
        max_tokens: 256,
        temperature: 0.1,
        top_p: 0.9,
        stream: false,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const body = await response.json();

    if (!response.ok) {
      const msg = body.error?.message ?? `HTTP ${response.status}`;
      if (response.status === 429) throw new Error(`GROQ_RATE_LIMITED: ${msg}`);
      throw new Error(`Groq API error (${response.status}): ${msg}`);
    }

    const corrected = body.choices?.[0]?.message?.content?.trim();
    if (!corrected) return text;
    if (corrected.length > text.length * 3 + 20) return text; // Hallucination guard

    if (corrected !== text) {
      this.logger.log(`Groq: [${text}] → [${corrected}]`);
    }
    return corrected;
  }
}
