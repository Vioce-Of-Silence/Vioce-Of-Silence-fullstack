import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GloveController } from './glove.controller';
import { GloveService } from './glove.service';
import { GestureData, GestureDataSchema } from './schemas/gesture-data.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: GestureData.name, schema: GestureDataSchema }]),
  ],
  controllers: [GloveController],
  providers: [GloveService],
  exports: [GloveService],
})
export class GloveModule {}
