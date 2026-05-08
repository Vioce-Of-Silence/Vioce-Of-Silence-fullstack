import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type SessionDocument = Session & Document;

@Schema({ timestamps: true })
export class Session {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: string;

  @Prop({ required: true })
  startTime: Date;

  @Prop()
  endTime: Date;

  @Prop({ default: 0 })
  gestureCount: number;

  @Prop({ default: 0 })
  lettersRecognized: number;

  @Prop({ default: 0 })
  sentencesSpoken: number;

  @Prop({ enum: ['active', 'completed', 'abandoned'], default: 'active' })
  status: string;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
