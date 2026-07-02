import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { UnitsService } from '../../../../src/modules/units/units.service';
import { PrismaService } from '../../../../src/database/prisma.service';
import { CreateUnitDto } from '../../../../src/modules/units/dto/create-unit.dto';
import { UpdateUnitDto } from '../../../../src/modules/units/dto/update-unit.dto';
import { PaginationDto } from '../../../../src/common/dto/pagination.dto';
import { UnitStatus } from '@prisma/client';

describe('UnitsService', () => {
  let service: UnitsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    unit: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    property: {
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UnitsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<UnitsService>(UnitsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new unit successfully', async () => {
      const createUnitDto: CreateUnitDto = {
        propertyId: 'prop-123',
        number: '101',
        type: 'ONE_BEDROOM',
        rentAmount: 25000,
      };

      mockPrismaService.unit.findUnique.mockResolvedValue(null);
      mockPrismaService.unit.create.mockResolvedValue({
        id: 'unit-123',
        number: '101',
        status: UnitStatus.VACANT,
        property: { id: 'prop-123', name: 'Property 1' },
      });
      mockPrismaService.property.update.mockResolvedValue({});

      const result = await service.create(createUnitDto);

      expect(result.number).toBe('101');
      expect(result.status).toBe(UnitStatus.VACANT);
    });

    it('should throw ConflictException if unit already exists', async () => {
      const createUnitDto: CreateUnitDto = {
        propertyId: 'prop-123',
        number: '101',
        type: 'ONE_BEDROOM',
        rentAmount: 25000,
      };

      mockPrismaService.unit.findUnique.mockResolvedValue({ id: 'existing-unit' });

      await expect(service.create(createUnitDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated units', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };

      const mockUnits = [
        { id: 'unit-1', number: '101' },
        { id: 'unit-2', number: '102' },
      ];

      mockPrismaService.unit.findMany.mockResolvedValue(mockUnits);
      mockPrismaService.unit.count.mockResolvedValue(2);

      const result = await service.findAll(paginationDto);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by propertyId when provided', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };

      mockPrismaService.unit.findMany.mockResolvedValue([]);
      mockPrismaService.unit.count.mockResolvedValue(0);

      await service.findAll(paginationDto, 'prop-123');

      expect(mockPrismaService.unit.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { propertyId: 'prop-123' },
        }),
      );
    });
  });

  describe('remove', () => {
    it('should delete a unit successfully', async () => {
      const mockUnit = {
        id: 'unit-123',
        status: UnitStatus.VACANT,
        property: { id: 'prop-123' },
      };

      mockPrismaService.unit.findUnique.mockResolvedValue(mockUnit);
      mockPrismaService.unit.delete.mockResolvedValue({});
      mockPrismaService.property.update.mockResolvedValue({});

      const result = await service.remove('unit-123');

      expect(result.message).toBe('Unit deleted successfully');
    });

    it('should throw ConflictException for occupied unit', async () => {
      const mockUnit = {
        id: 'unit-123',
        status: UnitStatus.OCCUPIED,
        property: { id: 'prop-123' },
      };

      mockPrismaService.unit.findUnique.mockResolvedValue(mockUnit);

      await expect(service.remove('unit-123')).rejects.toThrow(ConflictException);
    });
  });
});
