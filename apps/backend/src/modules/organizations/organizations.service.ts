import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { OrganizationStatus } from '@prisma/client';
import { slugify } from '../../common/utils/slugify';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async create(createOrganizationDto: CreateOrganizationDto) {
    const { name, email, country, ...rest } = createOrganizationDto;

    // Generate slug
    const slug = slugify(name);

    // Check if organization already exists
    const existingOrg = await this.prisma.organization.findFirst({
      where: {
        OR: [{ slug }, { email }],
      },
    });

    if (existingOrg) {
      if (existingOrg.slug === slug) {
        throw new ConflictException('Organization with this name already exists');
      }
      if (existingOrg.email === email) {
        throw new ConflictException('Organization with this email already exists');
      }
    }

    const organization = await this.prisma.organization.create({
      data: {
        name,
        slug,
        email,
        country,
        ...rest,
        status: OrganizationStatus.TRIAL,
      },
    });

    return organization;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page, limit, skip } = paginationDto;

    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.organization.count(),
    ]);

    return new PaginatedResponseDto(organizations, total, page, limit);
  }

  async findOne(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
            properties: true,
            tenants: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  async update(id: string, updateOrganizationDto: UpdateOrganizationDto) {
    const { name, ...rest } = updateOrganizationDto;

    const updateData: any = { ...rest };

    // Update slug if name is changed
    if (name) {
      updateData.slug = slugify(name);
      updateData.name = name;
    }

    const organization = await this.prisma.organization.update({
      where: { id },
      data: updateData,
    });

    return organization;
  }

  async remove(id: string) {
    // Soft delete
    const organization = await this.prisma.organization.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: OrganizationStatus.CANCELLED,
      },
    });

    return { message: 'Organization deleted successfully', id };
  }

  async findBySlug(slug: string) {
    return this.prisma.organization.findUnique({
      where: { slug },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.organization.findUnique({
      where: { email },
    });
  }

  async findByUserId(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        organization: true,
      },
    });

    if (!user || !user.organization) {
      throw new NotFoundException('Organization not found for this user');
    }

    return user.organization;
  }
}
