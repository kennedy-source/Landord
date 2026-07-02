import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { UnitStatus } from '@prisma/client';

@Injectable()
export class UnitsService {
  constructor(private prisma: PrismaService) {}

  async create(createUnitDto: CreateUnitDto) {
    const { propertyId, number, ...rest } = createUnitDto;

    // Check if unit already exists in property
    const existingUnit = await this.prisma.unit.findUnique({
      where: {
        propertyId_number: {
          propertyId,
          number,
        },
      },
    });

    if (existingUnit) {
      throw new ConflictException('Unit with this number already exists in property');
    }

    const unit = await this.prisma.unit.create({
      data: {
        propertyId,
        number,
        ...rest,
        status: UnitStatus.VACANT,
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
      },
    });

    // Update property total units
    await this.prisma.property.update({
      where: { id: propertyId },
      data: {
        totalUnits: {
          increment: 1,
        },
      },
    });

    return unit;
  }

  async findAll(paginationDto: PaginationDto, propertyId?: string) {
    const { page, limit, skip } = paginationDto;

    const where = propertyId ? { propertyId } : {};

    const [units, total] = await Promise.all([
      this.prisma.unit.findMany({
        where,
        skip,
        take: limit,
        orderBy: { number: 'asc' },
        include: {
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
      }),
      this.prisma.unit.count({ where }),
    ]);

    return new PaginatedResponseDto(units, total, page, limit);
  }

  async findOne(id: string) {
    const unit = await this.prisma.unit.findUnique({
      where: { id },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            country: true,
          },
        },
      },
    });

    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    return unit;
  }

  async update(id: string, updateUnitDto: UpdateUnitDto) {
    const unit = await this.prisma.unit.update({
      where: { id },
      data: updateUnitDto,
      include: {
        property: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
      },
    });

    return unit;
  }

  async remove(id: string) {
    const unit = await this.prisma.unit.findUnique({
      where: { id },
      include: {
        property: true,
      },
    });

    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    // Check if unit is occupied
    if (unit.status === UnitStatus.OCCUPIED) {
      throw new ConflictException('Cannot delete occupied unit');
    }

    // Delete unit
    await this.prisma.unit.delete({
      where: { id },
    });

    // Update property total units
    await this.prisma.property.update({
      where: { id: unit.propertyId },
      data: {
        totalUnits: {
          decrement: 1,
        },
      },
    });

    return { message: 'Unit deleted successfully', id };
  }

  async findByProperty(propertyId: string, paginationDto: PaginationDto) {
    return this.findAll(paginationDto, propertyId);
  }

  async updateStatus(id: string, status: UnitStatus) {
    return this.prisma.unit.update({
      where: { id },
      data: { status },
    });
  }
}
