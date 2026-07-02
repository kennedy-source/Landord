import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsOptional,
  IsEnum,
  IsNumber,
  IsObject,
  IsArray,
} from 'class-validator';
import { PropertyType, PropertyStatus } from '@prisma/client';

export class CreatePropertyDto {
  @ApiProperty({ example: 'clx1234567890abc' })
  @IsString()
  @IsNotEmpty()
  organizationId!: string;

  @ApiProperty({ example: 'Sunset Apartments' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: '123 Main Street' })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiProperty({ example: 'Nairobi' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: 'KE' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(2)
  country!: string;

  @ApiProperty({ example: '00100', required: false })
  @IsString()
  @IsOptional()
  postalCode?: string;

  @ApiProperty({ enum: PropertyType, example: PropertyType.RESIDENTIAL })
  @IsEnum(PropertyType)
  @IsNotEmpty()
  type!: PropertyType;

  @ApiProperty({ example: 50, required: false })
  @IsNumber()
  @IsOptional()
  totalUnits?: number;

  @ApiProperty({ enum: PropertyStatus, required: false })
  @IsEnum(PropertyStatus)
  @IsOptional()
  status?: PropertyStatus;

  @ApiProperty({ example: 'Luxury apartments in the heart of Nairobi', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: ['pool', 'gym', 'parking'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  amenities?: string[];

  @ApiProperty({ example: ['https://example.com/photo1.jpg'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];

  @ApiProperty({ required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
