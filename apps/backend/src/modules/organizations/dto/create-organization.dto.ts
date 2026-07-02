import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsEmail,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { OrganizationStatus } from '@prisma/client';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Acme Properties' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'contact@acme.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: '+254712345678', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: '123 Main Street, Nairobi, Kenya' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 'KE' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(2)
  country!: string;

  @ApiProperty({ enum: OrganizationStatus, required: false })
  @IsEnum(OrganizationStatus)
  @IsOptional()
  status?: OrganizationStatus;
}
