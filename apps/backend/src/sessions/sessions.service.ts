import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Session, SessionDocument } from './schemas/session.schema';

@Injectable()
export class SessionsService {
  constructor(@InjectModel(Session.name) private sessionModel: Model<SessionDocument>) {}

  async startSession(userId: string) {
    return this.sessionModel.create({ userId, startTime: new Date(), status: 'active' });
  }

  async endSession(sessionId: string) {
    return this.sessionModel.findByIdAndUpdate(
      sessionId,
      { endTime: new Date(), status: 'completed' },
      { new: true },
    );
  }

  async getUserSessions(userId: string, limit = 20) {
    return this.sessionModel.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
  }

  async updateSessionStats(sessionId: string, data: Partial<{ gestureCount: number; lettersRecognized: number; sentencesSpoken: number }>) {
    return this.sessionModel.findByIdAndUpdate(sessionId, { $inc: data }, { new: true });
  }
}
