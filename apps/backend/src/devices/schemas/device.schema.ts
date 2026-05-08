import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type DeviceDocument = Device & Document;

@Schema({ timestamps: true })
export class Device {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: string;

  @Prop({ required: true })
  deviceName: string;

  @Prop({ enum: ['glove', 'mobile', 'web'], default: 'glove' })
  deviceType: string;

  @Prop()
  macAddress: string;

  @Prop()
  firmwareVersion: string;

  @Prop({ default: false })
  isConnected: boolean;

  @Prop()
  lastSeen: Date;
}

export const DeviceSchema = SchemaFactory.createForClass(Device);
