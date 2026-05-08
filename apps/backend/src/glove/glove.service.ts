import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GestureData, GestureDataDocument } from './schemas/gesture-data.schema';
import { TtsService } from '../tts/tts.service';
import { SentenceService } from '../ai/sentence.service';

@Injectable()
export class GloveService {
  private readonly logger = new Logger('Glove');

  constructor(
    @InjectModel(GestureData.name) private gestureModel: Model<GestureDataDocument>,
    private readonly tts: TtsService,
    private readonly sentenceService: SentenceService,
  ) {}

  /** Process sensor data from the glove */
  async processGesture(
    userId: string,
    sensorData: { flexSensors: number[] },
    letter?: string,
    confidence?: number,
    isFrontendData = false,
    isTrainingData = false,
  ) {
    const gesture = await this.gestureModel.create({
      userId,
      sensorData,
      predictedLetter: letter || 'unknown',
      confidence: confidence || 0,
      isFrontendData,
      isTrainingData,
    });

    return {
      gesture: { id: gesture._id, letter: gesture.predictedLetter, confidence: gesture.confidence },
    };
  }

  /** Speak text: correct → synthesize audio */
  async speak(text: string) {
    let correctedText = text;

    // Correct the text using AI
    try {
      correctedText = await this.sentenceService.correctSentence(text);
    } catch (err: any) {
      this.logger.warn(`Correction failed, using original: ${err.message}`);
    }

    // Generate audio
    const audio = await this.tts.synthesize(correctedText);

    return {
      correctedText,
      changed: correctedText !== text,
      audio: audio || undefined,
    };
  }

  /** Correct a word in context */
  async correctWord(word: string, sentence?: string) {
    const input = sentence || word;
    const corrected = await this.sentenceService.correctSentence(input);
    return {
      corrected: sentence ? corrected : corrected,
      changed: corrected !== input,
    };
  }

  /** Get user gesture history */
  async getHistory(userId: string, limit = 20) {
    return this.gestureModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  /** Get user stats */
  async getStats(userId: string) {
    const total = await this.gestureModel.countDocuments({ userId });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await this.gestureModel.countDocuments({
      userId,
      createdAt: { $gte: today },
    });

    return { totalGestures: total, todayGestures: todayCount };
  }
}
