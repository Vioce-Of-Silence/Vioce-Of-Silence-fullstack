import { Module, Global } from '@nestjs/common';
import { GroqService } from './groq.service';
import { SentenceService } from './sentence.service';

@Global()
@Module({
  providers: [GroqService, SentenceService],
  exports: [GroqService, SentenceService],
})
export class AiModule {}
