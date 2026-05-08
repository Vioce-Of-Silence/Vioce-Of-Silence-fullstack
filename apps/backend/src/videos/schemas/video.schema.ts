import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type VideoDocument = Video & Document;

@Schema({ timestamps: true })
export class Video {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ required: true })
  videoUrl: string;

  @Prop()
  thumbnailUrl: string;

  @Prop({ enum: ['letters', 'words', 'sentences', 'conversation', 'other'], default: 'other' })
  category: string;

  @Prop({ default: 0 })
  views: number;

  @Prop({ default: 0 })
  duration: number;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  uploadedBy: string;

  @Prop({ default: true })
  isPublic: boolean;
}

export const VideoSchema = SchemaFactory.createForClass(Video);
