import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { OrganizationsService } from '../../../../src/modules/organizations/organizations.service';
import { PrismaService } from '../../../../src/database/prisma.service';
import { CreateOrganizationDto } from '../../../../src/modules/organizations/dto/create-organization.dto';
import { UpdateOrganizationDto } from '../../../../src/modules/organizations/dto/update-organization.dto';
import { PaginationDto } from '../../../../src/common/dto/pagination.dto';
import { OrganizationStatus } from '@prisma/client';

describe('OrganizationsService', () => {
  let service: OrganizationsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    organization: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganizationsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OrganizationsService>(OrganizationsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new organization successfully', async () => {
      const createOrganizationDto: CreateOrganizationDto = {
        name: 'Acme Properties',
        email: 'contact@acme.com',
        country: 'KE',
      };

      mockPrismaService.organization.findFirst.mockResolvedValue(null);
      mockPrismaService.organization.create.mockResolvedValue({
        id: 'org-123',
        name: 'Acme Properties',
        slug: 'acme-properties',
        email: 'contact@acme.com',
        country: 'KE',
        status: OrganizationStatus.TRIAL,
      });

      const result = await service.create(createOrganizationDto);

      expect(result.name).toBe('Acme Properties');
      expect(result.slug).toBe('acme-properties');
      expect(mockPrismaService.organization.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if organization name already exists', async () => {
      const createOrganizationDto: CreateOrganizationDto = {
        name: 'Acme Properties',
        email: 'contact@acme.com',
        country: 'KE',
      };

      mockPrismaService.organization.findFirst.mockResolvedValue({
        id: 'existing-org',
        slug: 'acme-properties',
      });

      await expect(service.create(createOrganizationDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated organizations', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };

      const mockOrganizations = [
        { id: 'org-1', name: 'Org 1' },
        { id: 'org-2', name: 'Org 2' },
      ];

      mockPrismaService.organization.findMany.mockResolvedValue(mockOrganizations);
      mockPrismaService.organization.count.mockResolvedValue(2);

      const result = await service.findAll(paginationDto);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('findOne', () => {
    it('should return an organization by id', async () => {
      const mockOrganization = {
        id: 'org-123',
        name: 'Acme Properties',
        email: 'contact@acme.com',
        _count: { users: 5, properties: 10, tenants: 20 },
      };

      mockPrismaService.organization.findUnique.mockResolvedValue(mockOrganization);

      const result = await service.findOne('org-123');

      expect(result.name).toBe('Acme Properties');
    });

    it('should throw NotFoundException if organization not found', async () => {
      mockPrismaService.organization.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update an organization successfully', async () => {
      const updateOrganizationDto: UpdateOrganizationDto = {
        name: 'Updated Name',
      };

      const mockOrganization = {
        id: 'org-123',
        name: 'Updated Name',
        slug: 'updated-name',
      };

      mockPrismaService.organization.update.mockResolvedValue(mockOrganization);

      const result = await service.update('org-123', updateOrganizationDto);

      expect(result.name).toBe('Updated Name');
    });
  });

  describe('remove', () => {
    it('should soft delete an organization', async () => {
      mockPrismaService.organization.update.mockResolvedValue({
        id: 'org-123',
        deletedAt: new Date(),
        status: OrganizationStatus.CANCELLED,
      });

      const result = await service.remove('org-123');

      expect(result.message).toBe('Organization deleted successfully');
    });
  });
});
