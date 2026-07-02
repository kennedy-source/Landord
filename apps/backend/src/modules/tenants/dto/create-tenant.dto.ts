import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsEmail,
  IsOptional,
  IsEnum,
  IsDate,
  IsObject,
  IsArray,
} from 'class-validator';
import { TenantStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateTenantDto {
  @ApiProperty({ example: 'clx1234567890abc' })
  @IsString()
  @IsNotEmpty()
  organizationId!: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  firstName!: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  lastName!: string;

  @ApiProperty({ example: '+254712345678', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: '12345678', required: false })
  @IsString()
  @IsOptional()
  nationalId?: string;

  @ApiProperty({ example: '1990-01-01', required: false })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  dateOfBirth?: Date;

  @ApiProperty({ example: '123 Main Street, Nairobi', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: { name: 'Jane Doe', phone: '+254798765432' }, required: false })
  @IsObject()
  @IsOptional()
  emergencyContact?: Record<string, any>;

  @ApiProperty({ enum: TenantStatus, required: false })
  @IsEnum(TenantStatus)
  @IsOptional()
  status?: TenantStatus;

  @ApiProperty({ example: 'Good tenant, always pays on time', required: false })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
