/**
 * Export the NestJS auto-generated OpenAPI spec to a static JSON file.
 *
 * Usage:  npx ts-node src/export-openapi.ts
 * Output: ../../docs/api/openapi.json
 */
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as fs from 'fs';
import * as path from 'path';

async function exportSpec() {
  const app = await NestFactory.create(AppModule, { logger: false });

  const config = new DocumentBuilder()
    .setTitle('Voice of Silence API')
    .setDescription(
      'Arabic Sign Language Smart Glove — REST API.\n\n' +
      'This API powers the Voice of Silence system, converting glove sensor data ' +
      'into Arabic text and speech. It provides authentication, real-time chat, ' +
      'gesture processing, AI text correction, and text-to-speech synthesis.',
    )
    .setVersion('2.0.0')
    .setContact('Voice of Silence Team', '', '')
    .addServer('http://localhost:3000', 'Development')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Enter your JWT token from /api/auth/login',
    })
    .addTag('Health', 'System health and readiness checks')
    .addTag('Auth', 'User authentication — register, login, JWT refresh')
    .addTag('Users', 'User profile management')
    .addTag('Glove', 'Gesture prediction, AI text correction, and TTS speech')
    .addTag('Chat', 'Real-time messaging between users (REST + Socket.IO)')
    .addTag('Videos', 'Educational sign language video library')
    .addTag('Devices', 'IoT smart glove device registration and tracking')
    .addTag('Sessions', 'Usage session analytics and tracking')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  const outPath = path.resolve(__dirname, '../../../docs/api/openapi.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(document, null, 2), 'utf-8');

  console.log(`✅ OpenAPI spec exported to ${outPath}`);
  console.log(`   ${Object.keys(document.paths || {}).length} endpoints documented`);

  await app.close();
}

exportSpec().catch((err) => {
  console.error('Failed to export OpenAPI spec:', err.message);
  process.exit(1);
});
