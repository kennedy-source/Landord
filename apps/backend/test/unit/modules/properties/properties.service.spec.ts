import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { PropertiesService } from '../../../../src/modules/properties/properties.service';
import { PrismaService } from '../../../../src/database/prisma.service';
import { CreatePropertyDto } from '../../../../src/modules/properties/dto/create-property.dto';
import { UpdatePropertyDto } from '../../../../src/modules/properties/dto/update-property.dto';
import { PaginationDto } from '../../../../src/common/dto/pagination.dto';
import { PropertyStatus } from '@prisma/client';

describe('PropertiesService', () => {
  let service: PropertiesService;
  let prisma: PrismaService;

  const mockPrismaService = {
    property: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PropertiesService>(PropertiesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new property successfully', async () => {
      const createPropertyDto: CreatePropertyDto = {
        organizationId: 'org-123',
        name: 'Sunset Apartments',
        address: '123 Main Street',
        city: 'Nairobi',
        country: 'KE',
        type: 'RESIDENTIAL',
      };

      mockPrismaService.property.findUnique.mockResolvedValue(null);
      mockPrismaService.property.create.mockResolvedValue({
        id: 'prop-123',
        name: 'Sunset Apartments',
        slug: 'sunset-apartments',
        status: PropertyStatus.ACTIVE,
        buildings: [],
        _count: { units: 0 },
      });

      const result = await service.create(createPropertyDto);

      expect(result.name).toBe('Sunset Apartments');
      expect(result.slug).toBe('sunset-apartments');
    });

    it('should throw ConflictException if property already exists', async () => {
      const createPropertyDto: CreatePropertyDto = {
        organizationId: 'org-123',
        name: 'Sunset Apartments',
        address: '123 Main Street',
        city: 'Nairobi',
        country: 'KE',
        type: 'RESIDENTIAL',
      };

      mockPrismaService.property.findUnique.mockResolvedValue({ id: 'existing-prop' });

      await expect(service.create(createPropertyDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated properties', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };

      const mockProperties = [
        { id: 'prop-1', name: 'Property 1' },
        { id: 'prop-2', name: 'Property 2' },
      ];

      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(2);

      const result = await service.findAll(paginationDto);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('findOne', () => {
    it('should return a property by id', async () => {
      const mockProperty = {
        id: 'prop-123',
        name: 'Sunset Apartments',
        buildings: [],
        units: [],
        _count: { units: 10, buildings: 2 },
      };

      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);

      const result = await service.findOne('prop-123');

      expect(result.name).toBe('Sunset Apartments');
    });

    it('should throw NotFoundException if property not found', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getOccupancyStats', () => {
    it('should return occupancy statistics', async () => {
      const mockProperty = {
        id: 'prop-123',
        _count: { units: 10 },
      };

      const mockUnits = [
        { status: 'OCCUPIED' },
        { status: 'OCCUPIED' },
        { status: 'VACANT' },
        { status: 'MAINTENANCE' },
      ];

      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.unit.findMany.mockResolvedValue(mockUnits);

      const result = await service.getOccupancyStats('prop-123');

      expect(result.total).toBe(4);
      expect(result.occupied).toBe(2);
      expect(result.vacant).toBe(1);
      expect(result.maintenance).toBe(1);
    });
  });
});
