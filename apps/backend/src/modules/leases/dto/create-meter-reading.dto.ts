import {
  IsString,
  IsNumber,
  IsDate,
  IsEnum,
  IsOptional,
  IsObject,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MeterType } from '@prisma/client';

export class CreateMeterReadingDto {
  @ApiProperty({ description: 'Lease ID' })
  @IsString()
  leaseId!: string;

  @ApiProperty({ enum: MeterType, description: 'Type of meter' })
  @IsEnum(MeterType)
  type!: MeterType;

  @ApiPropertyOptional({ description: 'Previous meter reading' })
  @IsOptional()
  @IsNumber()
  previousReading?: number;

  @ApiProperty({ description: 'Current meter reading' })
  @IsNumber()
  currentReading!: number;

  @ApiProperty({ description: 'Reading date' })
  @IsDate()
  @Type(() => Date)
  readingDate!: Date;

  @ApiPropertyOptional({ description: 'Units (e.g., kWh, m3)', default: 'kWh' })
  @IsOptional()
  @IsString()
  units?: string;

  @ApiPropertyOptional({ description: 'Read by user ID' })
  @IsOptional()
  @IsString()
  readBy?: string;

  @ApiPropertyOptional({ description: 'Notes about the reading' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Photo URLs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];
}
