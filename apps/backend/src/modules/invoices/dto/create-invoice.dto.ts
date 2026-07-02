import {
  IsString,
  IsNumber,
  IsDate,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  IsArray,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InvoiceType, InvoiceStatus, InvoiceItemType } from '@prisma/client';

export class InvoiceItemDto {
  @ApiProperty({ enum: InvoiceItemType, description: 'Type of invoice item' })
  @IsEnum(InvoiceItemType)
  itemType!: InvoiceItemType;

  @ApiProperty({ description: 'Item description' })
  @IsString()
  description!: string;

  @ApiPropertyOptional({ description: 'Quantity', default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  quantity?: number;

  @ApiProperty({ description: 'Unit price' })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({ description: 'Tax rate (percentage)', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  taxRate?: number;

  @ApiPropertyOptional({ description: 'Discount rate (percentage)', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountRate?: number;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateInvoiceDto {
  @ApiProperty({ description: 'Lease ID' })
  @IsString()
  leaseId!: string;

  @ApiProperty({ enum: InvoiceType, description: 'Invoice type' })
  @IsEnum(InvoiceType)
  type!: InvoiceType;

  @ApiPropertyOptional({ description: 'Invoice description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Billing period start date' })
  @IsDate()
  @Type(() => Date)
  billingStartDate!: Date;

  @ApiProperty({ description: 'Billing period end date' })
  @IsDate()
  @Type(() => Date)
  billingEndDate!: Date;

  @ApiPropertyOptional({ description: 'Rent amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  rentAmount?: number;

  @ApiPropertyOptional({ description: 'Utility amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  utilityAmount?: number;

  @ApiPropertyOptional({ description: 'Service charge amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  serviceAmount?: number;

  @ApiPropertyOptional({ description: 'Discount amount', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountAmount?: number;

  @ApiPropertyOptional({ description: 'Tax amount', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  taxAmount?: number;

  @ApiProperty({ description: 'Total amount' })
  @IsNumber()
  @Min(0)
  amount!: number;

  @ApiPropertyOptional({ description: 'Currency', default: 'KES' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ description: 'Due date' })
  @IsDate()
  @Type(() => Date)
  dueDate!: Date;

  @ApiPropertyOptional({ description: 'Issue date' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  issueDate?: Date;

  @ApiPropertyOptional({ description: 'Grace period ends at' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  gracePeriodEndsAt?: Date;

  @ApiPropertyOptional({ description: 'Is prorated', default: false })
  @IsOptional()
  @IsBoolean()
  isProrated?: boolean;

  @ApiPropertyOptional({ description: 'Number of prorated days' })
  @IsOptional()
  @IsInt()
  @Min(0)
  prorationDays?: number;

  @ApiPropertyOptional({ description: 'Proration reason' })
  @IsOptional()
  @IsString()
  prorationReason?: string;

  @ApiPropertyOptional({ description: 'Electricity units' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  electricityUnits?: number;

  @ApiPropertyOptional({ description: 'Electricity rate per unit' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  electricityRate?: number;

  @ApiPropertyOptional({ description: 'Water units' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  waterUnits?: number;

  @ApiPropertyOptional({ description: 'Water rate per unit' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  waterRate?: number;

  @ApiPropertyOptional({ type: [InvoiceItemDto], description: 'Invoice items' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemDto)
  items?: InvoiceItemDto[];

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
