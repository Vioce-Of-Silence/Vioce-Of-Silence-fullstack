import { IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SpeakDto {
  @ApiProperty({ example: 'مرحبا' })
  @IsString()
  text: string;

  @ApiPropertyOptional({ example: 'Text' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  saveToChat?: boolean;
}

export class ProcessGestureDto {
  @ApiProperty()
  sensorData: { flexSensors: number[] };

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  letter?: string;

  @ApiPropertyOptional()
  @IsOptional()
  confidence?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFrontendData?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isTrainingData?: boolean;
}

export class CorrectWordDto {
  @ApiProperty({ example: 'مرحبا' })
  @IsString()
  word: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sentence?: string;
}
