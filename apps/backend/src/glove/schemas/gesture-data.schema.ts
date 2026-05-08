import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type GestureDataDocument = GestureData & Document;

@Schema({ timestamps: true })
export class GestureData {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: string;

  @Prop({ type: Object, required: true })
  sensorData: {
    flexSensors: number[];
    imuData?: any;
  };

  @Prop({ required: true })
  predictedLetter: string;

  @Prop({ required: true })
  confidence: number;

  @Prop()
  sentence?: string;

  @Prop({ default: false })
  isTrainingData: boolean;

  @Prop({ default: false })
  isFrontendData: boolean;
}

export const GestureDataSchema = SchemaFactory.createForClass(GestureData);
