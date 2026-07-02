import {
  IsString,
  IsNumber,
  IsDate,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  Max,
  ValidateNested,
  IsObject,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentFrequency, EscalationType, LeaseStatus } from '@prisma/client';
import { CreateLeaseDto } from './create-lease.dto';
import { EscalationRuleDto } from './create-lease.dto';

export class UpdateLeaseDto extends PartialType(CreateLeaseDto) {
  @ApiPropertyOptional({ enum: LeaseStatus, description: 'Lease status' })
  @IsOptional()
  @IsEnum(LeaseStatus)
  status?: LeaseStatus;

  @ApiPropertyOptional({ description: 'Deposit amount paid' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  depositPaid?: number;
}
