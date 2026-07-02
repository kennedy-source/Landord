import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsInt, Min } from 'class-validator';

export class CreateBuildingDto {
  @ApiProperty({ example: 'Building A' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 5 })
  @IsInt()
  @IsNotEmpty()
  @Min(1)
  floors: number;

  @ApiProperty({ example: 'A modern apartment building' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'property-id' })
  @IsString()
  @IsNotEmpty()
  propertyId: string;
}
