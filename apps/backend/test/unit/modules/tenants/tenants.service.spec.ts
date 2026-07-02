import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { TenantsService } from '../../../../src/modules/tenants/tenants.service';
import { PrismaService } from '../../../../src/database/prisma.service';
import { CreateTenantDto } from '../../../../src/modules/tenants/dto/create-tenant.dto';
import { UpdateTenantDto } from '../../../../src/modules/tenants/dto/update-tenant.dto';
import { PaginationDto } from '../../../../src/common/dto/pagination.dto';
import { TenantStatus } from '@prisma/client';

describe('TenantsService', () => {
  let service: TenantsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    tenant: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    payment: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<TenantsService>(TenantsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new tenant successfully', async () => {
      const createTenantDto: CreateTenantDto = {
        organizationId: 'org-123',
        email: 'tenant@example.com',
        firstName: 'John',
        lastName: 'Doe',
      };

      mockPrismaService.tenant.findUnique.mockResolvedValue(null);
      mockPrismaService.tenant.create.mockResolvedValue({
        id: 'tenant-123',
        email: 'tenant@example.com',
        firstName: 'John',
        lastName: 'Doe',
        status: TenantStatus.ACTIVE,
        _count: { leases: 0, payments: 0 },
      });

      const result = await service.create(createTenantDto);

      expect(result.email).toBe('tenant@example.com');
      expect(result.status).toBe(TenantStatus.ACTIVE);
    });

    it('should throw ConflictException if tenant already exists', async () => {
      const createTenantDto: CreateTenantDto = {
        organizationId: 'org-123',
        email: 'tenant@example.com',
        firstName: 'John',
        lastName: 'Doe',
      };

      mockPrismaService.tenant.findUnique.mockResolvedValue({ id: 'existing-tenant' });

      await expect(service.create(createTenantDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated tenants', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10, skip: 0 };

      const mockTenants = [
        { id: 'tenant-1', email: 'tenant1@example.com' },
        { id: 'tenant-2', email: 'tenant2@example.com' },
      ];

      mockPrismaService.tenant.findMany.mockResolvedValue(mockTenants);
      mockPrismaService.tenant.count.mockResolvedValue(2);

      const result = await service.findAll(paginationDto);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('findOne', () => {
    it('should return a tenant by id', async () => {
      const mockTenant = {
        id: 'tenant-123',
        email: 'tenant@example.com',
        firstName: 'John',
        lastName: 'Doe',
        leases: [],
        payments: [],
        _count: { leases: 0, payments: 0 },
      };

      mockPrismaService.tenant.findUnique.mockResolvedValue(mockTenant);

      const result = await service.findOne('tenant-123');

      expect(result.email).toBe('tenant@example.com');
    });

    it('should throw NotFoundException if tenant not found', async () => {
      mockPrismaService.tenant.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft delete a tenant', async () => {
      const mockTenant = {
        id: 'tenant-123',
        leases: [],
      };

      mockPrismaService.tenant.findUnique.mockResolvedValue(mockTenant);
      mockPrismaService.tenant.update.mockResolvedValue({});

      const result = await service.remove('tenant-123');

      expect(result.message).toBe('Tenant deleted successfully');
    });

    it('should throw ConflictException for tenant with active leases', async () => {
      const mockTenant = {
        id: 'tenant-123',
        leases: [{ status: 'ACTIVE' }],
      };

      mockPrismaService.tenant.findUnique.mockResolvedValue(mockTenant);

      await expect(service.remove('tenant-123')).rejects.toThrow(ConflictException);
    });
  });

  describe('getPaymentHistory', () => {
    it('should return payment history for tenant', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10, skip: 0 };

      const mockPayments = [
        { id: 'payment-1', amount: 25000 },
        { id: 'payment-2', amount: 25000 },
      ];

      mockPrismaService.payment.findMany.mockResolvedValue(mockPayments);
      mockPrismaService.payment.count.mockResolvedValue(2);

      const result = await service.getPaymentHistory('tenant-123', paginationDto);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });
});
