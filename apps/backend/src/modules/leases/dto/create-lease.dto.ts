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
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentFrequency, EscalationType, LeaseStatus } from '@prisma/client';

export class EscalationRuleDto {
  @ApiPropertyOptional({ enum: EscalationType, description: 'Type of rent escalation' })
  @IsOptional()
  @IsEnum(EscalationType)
  escalationType?: EscalationType;

  @ApiPropertyOptional({ description: 'Escalation rate (percentage or fixed amount)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  escalationRate?: number;

  @ApiPropertyOptional({ description: 'Period between escalations in months' })
  @IsOptional()
  @IsInt()
  @Min(1)
  escalationPeriod?: number;
}

export class CreateLeaseDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsString()
  tenantId!: string;

  @ApiProperty({ description: 'Unit ID' })
  @IsString()
  unitId!: string;

  @ApiProperty({ description: 'Lease start date' })
  @IsDate()
  @Type(() => Date)
  startDate!: Date;

  @ApiProperty({ description: 'Lease end date' })
  @IsDate()
  @Type(() => Date)
  endDate!: Date;

  @ApiProperty({ description: 'Monthly rent amount' })
  @IsNumber()
  @Min(0)
  rentAmount!: number;

  @ApiPropertyOptional({ description: 'Rent currency', default: 'KES' })
  @IsOptional()
  @IsString()
  rentCurrency?: string;

  @ApiPropertyOptional({ description: 'Security deposit amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  depositAmount?: number;

  @ApiPropertyOptional({ enum: PaymentFrequency, default: PaymentFrequency.MONTHLY })
  @IsOptional()
  @IsEnum(PaymentFrequency)
  paymentFrequency?: PaymentFrequency;

  @ApiPropertyOptional({ description: 'Grace period in days', default: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  gracePeriodDays?: number;

  @ApiPropertyOptional({ description: 'Notice period in days', default: 30 })
  @IsOptional()
  @IsInt()
  @Min(0)
  noticePeriodDays?: number;

  @ApiPropertyOptional({ type: EscalationRuleDto, description: 'Rent escalation rules' })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => EscalationRuleDto)
  escalationRule?: EscalationRuleDto;

  @ApiPropertyOptional({ description: 'Enable auto-renewal', default: false })
  @IsOptional()
  @IsBoolean()
  autoRenew?: boolean;

  @ApiPropertyOptional({ description: 'Renewal term in months (if auto-renewal enabled)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  renewalTermMonths?: number;

  @ApiPropertyOptional({ description: 'Lease terms and conditions' })
  @IsOptional()
  @IsObject()
  terms?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Document URLs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documents?: string[];

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
