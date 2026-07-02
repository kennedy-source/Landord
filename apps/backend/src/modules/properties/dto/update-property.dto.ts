import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength, MaxLength, IsEnum, IsNumber, IsObject, IsArray } from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { CreatePropertyDto } from './create-property.dto';
import { PropertyType, PropertyStatus } from '@prisma/client';

export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {
  @ApiProperty({ example: 'Sunset Apartments', required: false })
  @IsString()
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiProperty({ enum: PropertyType, required: false })
  @IsEnum(PropertyType)
  @IsOptional()
  type?: PropertyType;

  @ApiProperty({ enum: PropertyStatus, required: false })
  @IsEnum(PropertyStatus)
  @IsOptional()
  status?: PropertyStatus;
}
