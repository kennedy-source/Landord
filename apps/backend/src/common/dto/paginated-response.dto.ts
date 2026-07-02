import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class PaginatedResponseDto<T> {
  @ApiProperty()
  data: T[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;

  constructor(data: T[], total: number, page?: number, limit?: number) {
    this.data = data;
    this.total = total;
    this.page = page || 1;
    this.limit = limit || 20;
    this.totalPages = Math.ceil(total / this.limit);
  }
}
