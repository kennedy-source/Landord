import {
  IsString,
  IsNumber,
  IsDate,
  IsOptional,
  IsObject,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReceiptDto {
  @ApiProperty({ description: 'Payment ID' })
  @IsString()
  paymentId!: string;

  @ApiProperty({ description: 'Issued to (recipient name)' })
  @IsString()
  issuedTo!: string;

  @ApiPropertyOptional({ description: 'Issued by (issuer name)' })
  @IsOptional()
  @IsString()
  issuedBy?: string;

  @ApiProperty({ description: 'Receipt amount' })
  @IsNumber()
  @Min(0)
  amount!: number;

  @ApiPropertyOptional({ description: 'Currency', default: 'KES' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ description: 'Issue date/time' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  issuedAt?: Date;

  @ApiPropertyOptional({ description: 'Receipt notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
