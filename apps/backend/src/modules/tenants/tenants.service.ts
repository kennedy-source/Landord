import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { TenantStatus } from '@prisma/client';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  async create(createTenantDto: CreateTenantDto) {
    const { organizationId, email, ...rest } = createTenantDto;

    // Check if tenant already exists in organization
    const existingTenant = await this.prisma.tenant.findUnique({
      where: {
        organizationId_email: {
          organizationId,
          email,
        },
      },
    });

    if (existingTenant) {
      throw new ConflictException('Tenant with this email already exists in organization');
    }

    const tenant = await this.prisma.tenant.create({
      data: {
        organizationId,
        email,
        ...rest,
        status: TenantStatus.ACTIVE,
      },
      include: {
        _count: {
          select: {
            leases: true,
            payments: true,
          },
        },
      },
    });

    return tenant;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page, limit, skip } = paginationDto;

    const [tenants, total] = await Promise.all([
      this.prisma.tenant.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              leases: true,
              payments: true,
            },
          },
        },
      }),
      this.prisma.tenant.count(),
    ]);

    return new PaginatedResponseDto(tenants, total, page, limit);
  }

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        leases: {
          include: {
            unit: {
              include: {
                property: {
                  select: {
                    id: true,
                    name: true,
                    address: true,
                  },
                },
              },
            },
          },
          orderBy: { startDate: 'desc' },
        },
        payments: {
          orderBy: { paidAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            leases: true,
            payments: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async update(id: string, updateTenantDto: UpdateTenantDto) {
    const tenant = await this.prisma.tenant.update({
      where: { id },
      data: updateTenantDto,
      include: {
        _count: {
          select: {
            leases: true,
            payments: true,
          },
        },
      },
    });

    return tenant;
  }

  async remove(id: string) {
    // Check if tenant has active leases
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        leases: {
          where: {
            status: 'ACTIVE',
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    if (tenant.leases.length > 0) {
      throw new ConflictException('Cannot delete tenant with active leases');
    }

    // Soft delete
    await this.prisma.tenant.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: TenantStatus.INACTIVE,
      },
    });

    return { message: 'Tenant deleted successfully', id };
  }

  async findByEmail(organizationId: string, email: string) {
    return this.prisma.tenant.findUnique({
      where: {
        organizationId_email: {
          organizationId,
          email,
        },
      },
    });
  }

  async findByNationalId(organizationId: string, nationalId: string) {
    return this.prisma.tenant.findFirst({
      where: {
        organizationId,
        nationalId,
      },
    });
  }

  async getPaymentHistory(tenantId: string, paginationDto: PaginationDto) {
    const { page, limit, skip } = paginationDto;

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { tenantId },
        skip,
        take: limit,
        orderBy: { paidAt: 'desc' },
        include: {
          invoice: {
            select: {
              invoiceNumber: true,
              amount: true,
              dueDate: true,
            },
          },
        },
      }),
      this.prisma.payment.count({ where: { tenantId } }),
    ]);

    return new PaginatedResponseDto(payments, total, page, limit);
  }
}
