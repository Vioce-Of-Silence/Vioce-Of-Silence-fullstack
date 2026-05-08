import { Module, Global } from '@nestjs/common';
import { TtsService } from './tts.service';
import { ElevenLabsService } from './elevenlabs.service';

@Global()
@Module({
  providers: [TtsService, ElevenLabsService],
  exports: [TtsService],
})
export class TtsModule {}
