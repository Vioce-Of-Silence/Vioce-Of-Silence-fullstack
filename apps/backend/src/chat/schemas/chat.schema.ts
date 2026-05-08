import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ChatDocument = Chat & Document;

@Schema({ timestamps: true })
export class Chat {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  sender: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  receiver: string;

  @Prop({ required: true, trim: true })
  message: string;

  @Prop({ enum: ['text', 'glove', 'voice'], default: 'text' })
  messageType: string;

  @Prop({ default: false })
  isGloveInput: boolean;

  @Prop({ default: false })
  isRead: boolean;
}

export const ChatSchema = SchemaFactory.createForClass(Chat);
