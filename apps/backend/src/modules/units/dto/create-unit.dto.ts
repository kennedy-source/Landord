import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsEnum,
  IsObject,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { UnitType, UnitStatus } from '@prisma/client';

export class CreateUnitDto {
  @ApiProperty({ example: 'clx1234567890abc' })
  @IsString()
  @IsNotEmpty()
  propertyId!: string;

  @ApiProperty({ example: '101' })
  @IsString()
  @IsNotEmpty()
  number!: string;

  @ApiProperty({ enum: UnitType, example: UnitType.ONE_BEDROOM })
  @IsEnum(UnitType)
  @IsNotEmpty()
  type!: UnitType;

  @ApiProperty({ example: 75.5, required: false })
  @IsNumber()
  @IsOptional()
  @Min(10)
  size?: number;

  @ApiProperty({ example: 1, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  bedrooms?: number;

  @ApiProperty({ example: 1, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  bathrooms?: number;

  @ApiProperty({ example: 1, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  floor?: number;

  @ApiProperty({ example: 25000 })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  rentAmount!: number;

  @ApiProperty({ example: 'KES', required: false })
  @IsString()
  @IsOptional()
  rentCurrency?: string;

  @ApiProperty({ example: 'clx1234567890abc', required: false })
  @IsString()
  @IsOptional()
  buildingId?: string;

  @ApiProperty({ enum: UnitStatus, required: false })
  @IsEnum(UnitStatus)
  @IsOptional()
  status?: UnitStatus;

  @ApiProperty({ example: ['balcony', 'parking'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  amenities?: string[];

  @ApiProperty({ example: ['https://example.com/photo1.jpg'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];

  @ApiProperty({ example: 'Spacious unit with great views', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
