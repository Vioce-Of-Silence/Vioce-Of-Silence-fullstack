import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { GloveModule } from './glove/glove.module';
import { ChatModule } from './chat/chat.module';
import { VideosModule } from './videos/videos.module';
import { DevicesModule } from './devices/devices.module';
import { SessionsModule } from './sessions/sessions.module';
import { TtsModule } from './tts/tts.module';
import { AiModule } from './ai/ai.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    // ── Configuration ────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),

    // ── Database ─────────────────────────────────────────────────────────────
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI', 'mongodb://localhost:27017/voice-of-silence'),
        serverSelectionTimeoutMS: 5000,
      }),
    }),

    // ── Rate limiting ────────────────────────────────────────────────────────
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 900000, limit: 100 }],
    }),

    // ── Feature modules ──────────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    GloveModule,
    ChatModule,
    VideosModule,
    DevicesModule,
    SessionsModule,
    TtsModule,
    AiModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
