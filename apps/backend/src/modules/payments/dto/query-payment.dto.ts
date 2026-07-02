import { IsOptional, IsString, IsEnum, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus, PaymentMethod } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryPaymentDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by tenant ID' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Filter by invoice ID' })
  @IsOptional()
  @IsString()
  invoiceId?: string;

  @ApiPropertyOptional({ enum: PaymentStatus, description: 'Filter by status' })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiPropertyOptional({ enum: PaymentMethod, description: 'Filter by payment method' })
  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;

  @ApiPropertyOptional({ description: 'Filter by payment number' })
  @IsOptional()
  @IsString()
  paymentNumber?: string;

  @ApiPropertyOptional({ description: 'Filter by payment date from' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  paidFrom?: Date;

  @ApiPropertyOptional({ description: 'Filter by payment date to' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  paidTo?: Date;

  @ApiPropertyOptional({ description: 'Filter by provider reference' })
  @IsOptional()
  @IsString()
  providerReference?: string;
}
