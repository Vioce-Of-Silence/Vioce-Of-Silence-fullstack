import { Controller, Post, Get, Body, Req, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { GloveService } from './glove.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SpeakDto, ProcessGestureDto, CorrectWordDto } from './dto/glove.dto';

@ApiTags('Glove')
@Controller('glove')
export class GloveController {
  constructor(private readonly gloveService: GloveService) {}

  @Post('speak')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Correct text and generate speech audio',
    description:
      'Takes Arabic text, corrects it using Groq AI, then synthesizes speech audio via ElevenLabs (with Google Translate fallback). ' +
      'Returns the corrected text and base64-encoded MP3 audio.',
  })
  @ApiResponse({ status: 201, description: 'Text corrected and audio generated' })
  @ApiResponse({ status: 401, description: 'Unauthorized — JWT token required' })
  async speak(@Body() dto: SpeakDto) {
    const result = await this.gloveService.speak(dto.text);
    return { success: true, data: result };
  }

  @Post('process')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Process glove sensor data',
    description:
      'Accepts raw flex sensor readings from the glove hardware and stores the gesture data. ' +
      'Optionally accepts a pre-predicted letter and confidence score from the frontend.',
  })
  @ApiResponse({ status: 201, description: 'Gesture data saved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async processGesture(@Req() req: any, @Body() dto: ProcessGestureDto) {
    const result = await this.gloveService.processGesture(
      req.user.id,
      dto.sensorData,
      dto.letter,
      dto.confidence,
      dto.isFrontendData,
      dto.isTrainingData,
    );
    return { success: true, data: result };
  }

  @Post('correct')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Correct an Arabic word or sentence',
    description:
      'Uses Groq AI (with LanguageTool fallback) to fix spelling and grammar in Arabic text. ' +
      'Accepts a single word or full sentence.',
  })
  @ApiResponse({ status: 201, description: 'Corrected text returned' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async correct(@Body() dto: CorrectWordDto) {
    const result = await this.gloveService.correctWord(dto.word, dto.sentence);
    return { success: true, data: result };
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get gesture history',
    description: 'Returns the most recent gesture records for the authenticated user.',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Max records (default 20)' })
  @ApiResponse({ status: 200, description: 'List of gesture records' })
  async getHistory(@Req() req: any, @Query('limit') limit?: number) {
    const data = await this.gloveService.getHistory(req.user.id, limit);
    return { success: true, data };
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get gesture statistics',
    description: 'Returns total and today gesture counts for the authenticated user.',
  })
  @ApiResponse({ status: 200, description: 'Gesture stats' })
  async getStats(@Req() req: any) {
    const data = await this.gloveService.getStats(req.user.id);
    return { success: true, data };
  }
}
