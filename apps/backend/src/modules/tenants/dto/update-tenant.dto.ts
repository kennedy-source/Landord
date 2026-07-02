import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength, MaxLength, IsEmail, IsEnum, IsDate, IsObject } from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { CreateTenantDto } from './create-tenant.dto';
import { TenantStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class UpdateTenantDto extends PartialType(CreateTenantDto) {
  @ApiProperty({ example: 'john.doe@example.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '1990-01-01', required: false })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  dateOfBirth?: Date;

  @ApiProperty({ enum: TenantStatus, required: false })
  @IsEnum(TenantStatus)
  @IsOptional()
  status?: TenantStatus;
}
