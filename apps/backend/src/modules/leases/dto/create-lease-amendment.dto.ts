import {
  IsString,
  IsNumber,
  IsDate,
  IsEnum,
  IsOptional,
  ValidateNested,
  IsObject,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AmendmentType } from '@prisma/client';

export class CreateLeaseAmendmentDto {
  @ApiProperty({ description: 'Type of amendment' })
  @IsEnum(AmendmentType)
  type!: AmendmentType;

  @ApiProperty({ description: 'Effective date of the amendment' })
  @IsDate()
  @Type(() => Date)
  effectiveDate!: Date;

  @ApiPropertyOptional({ description: 'Description of the amendment' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Previous rent amount (for rent changes)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  oldRentAmount?: number;

  @ApiPropertyOptional({ description: 'New rent amount (for rent changes)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  newRentAmount?: number;

  @ApiPropertyOptional({ description: 'Previous end date (for term changes)' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  oldEndDate?: Date;

  @ApiPropertyOptional({ description: 'New end date (for term changes)' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  newEndDate?: Date;

  @ApiPropertyOptional({ description: 'Additional changes as JSON' })
  @IsOptional()
  @IsObject()
  changes?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Reason for the amendment' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'Approved by user ID' })
  @IsOptional()
  @IsString()
  approvedBy?: string;
}
