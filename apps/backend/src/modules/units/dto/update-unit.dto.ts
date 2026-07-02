import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsEnum, IsObject, IsArray, Min } from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { CreateUnitDto } from './create-unit.dto';
import { UnitType, UnitStatus } from '@prisma/client';

export class UpdateUnitDto extends PartialType(CreateUnitDto) {
  @ApiProperty({ example: '101', required: false })
  @IsString()
  @IsOptional()
  number?: string;

  @ApiProperty({ enum: UnitType, required: false })
  @IsEnum(UnitType)
  @IsOptional()
  type?: UnitType;

  @ApiProperty({ example: 25000, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  rentAmount?: number;

  @ApiProperty({ enum: UnitStatus, required: false })
  @IsEnum(UnitStatus)
  @IsOptional()
  status?: UnitStatus;
}
