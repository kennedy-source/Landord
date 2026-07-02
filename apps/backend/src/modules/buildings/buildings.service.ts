import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateBuildingDto } from './dto/create-building.dto';
import { UpdateBuildingDto } from './dto/update-building.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';

@Injectable()
export class BuildingsService {
  constructor(private prisma: PrismaService) {}

  async create(createBuildingDto: CreateBuildingDto) {
    const { propertyId, name, ...rest } = createBuildingDto;

    // Check if building with same name already exists in property
    const existingBuilding = await this.prisma.building.findFirst({
      where: {
        propertyId,
        name,
      },
    });

    if (existingBuilding) {
      throw new ConflictException('Building with this name already exists in property');
    }

    const building = await this.prisma.building.create({
      data: {
        propertyId,
        name,
        ...rest,
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return building;
  }

  async findAll(paginationDto: PaginationDto, propertyId?: string) {
    const { page, limit, skip } = paginationDto;

    const where = propertyId ? { propertyId } : {};

    const [buildings, total] = await Promise.all([
      this.prisma.building.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          property: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      this.prisma.building.count({ where }),
    ]);

    return new PaginatedResponseDto(buildings, total, page, limit);
  }

  async findOne(id: string) {
    const building = await this.prisma.building.findUnique({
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

    if (!building) {
      throw new NotFoundException('Building not found');
    }

    return building;
  }

  async update(id: string, updateBuildingDto: UpdateBuildingDto) {
    const building = await this.prisma.building.update({
      where: { id },
      data: updateBuildingDto,
      include: {
        property: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return building;
  }

  async remove(id: string) {
    const building = await this.prisma.building.findUnique({
      where: { id },
    });

    if (!building) {
      throw new NotFoundException('Building not found');
    }

    // Check if building has units by counting units with this buildingId
    const unitCount = await this.prisma.unit.count({
      where: { buildingId: id },
    });

    if (unitCount > 0) {
      throw new ConflictException('Cannot delete building with units');
    }

    await this.prisma.building.delete({
      where: { id },
    });

    return { message: 'Building deleted successfully', id };
  }

  async findByProperty(propertyId: string, paginationDto: PaginationDto) {
    return this.findAll(paginationDto, propertyId);
  }
}
