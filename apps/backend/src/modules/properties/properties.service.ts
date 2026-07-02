import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { PropertyStatus } from '@prisma/client';
import { slugify } from '../../common/utils/slugify';

@Injectable()
export class PropertiesService {
  constructor(private prisma: PrismaService) {}

  async create(createPropertyDto: CreatePropertyDto) {
    const { organizationId, name, ...rest } = createPropertyDto;

    // Generate slug
    const slug = slugify(name);

    // Check if property already exists in organization
    const existingProperty = await this.prisma.property.findUnique({
      where: {
        organizationId_slug: {
          organizationId,
          slug,
        },
      },
    });

    if (existingProperty) {
      throw new ConflictException('Property with this name already exists in organization');
    }

    const property = await this.prisma.property.create({
      data: {
        organizationId,
        name,
        slug,
        ...rest,
        status: PropertyStatus.ACTIVE,
      },
      include: {
        buildings: true,
        _count: {
          select: {
            units: true,
          },
        },
      },
    });

    return property;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page, limit, skip } = paginationDto;

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              units: true,
              buildings: true,
            },
          },
        },
      }),
      this.prisma.property.count(),
    ]);

    return new PaginatedResponseDto(properties, total, page, limit);
  }

  async findOne(id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        buildings: {
          select: {
            id: true,
            name: true,
            floors: true,
          },
        },
        units: {
          take: 10,
          orderBy: { number: 'asc' },
        },
        _count: {
          select: {
            units: true,
            buildings: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    return property;
  }

  async update(id: string, updatePropertyDto: UpdatePropertyDto) {
    const { name, ...rest } = updatePropertyDto;

    const updateData: any = { ...rest };

    // Update slug if name is changed
    if (name) {
      updateData.slug = slugify(name);
      updateData.name = name;
    }

    const property = await this.prisma.property.update({
      where: { id },
      data: updateData,
      include: {
        buildings: true,
        _count: {
          select: {
            units: true,
          },
        },
      },
    });

    return property;
  }

  async remove(id: string) {
    // Check if property has units
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            units: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property._count.units > 0) {
      throw new ConflictException('Cannot delete property with existing units');
    }

    // Soft delete
    await this.prisma.property.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: PropertyStatus.INACTIVE,
      },
    });

    return { message: 'Property deleted successfully', id };
  }

  async findBySlug(organizationId: string, slug: string) {
    return this.prisma.property.findUnique({
      where: {
        organizationId_slug: {
          organizationId,
          slug,
        },
      },
    });
  }

  async getOccupancyStats(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        _count: {
          select: {
            units: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const units = await this.prisma.unit.findMany({
      where: { propertyId },
    });

    const occupied = units.filter((u) => u.status === 'OCCUPIED').length;
    const vacant = units.filter((u) => u.status === 'VACANT').length;
    const maintenance = units.filter((u) => u.status === 'MAINTENANCE').length;

    return {
      total: units.length,
      occupied,
      vacant,
      maintenance,
      occupancyRate: units.length > 0 ? (occupied / units.length) * 100 : 0,
    };
  }
}
