import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { CreateLeaseAmendmentDto } from './dto/create-lease-amendment.dto';
import { CreateMeterReadingDto } from './dto/create-meter-reading.dto';
import { QueryLeaseDto } from './dto/query-lease.dto';
import { LeaseStatus, PaymentFrequency, EscalationType, DepositStatus, AmendmentType, MeterType } from '@prisma/client';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';

@Injectable()
export class LeasesService {
  private readonly logger = new Logger(LeasesService.name);

  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async create(createLeaseDto: CreateLeaseDto, organizationId: string, userId: string) {
    this.logger.log(`Creating lease for tenant ${createLeaseDto.tenantId} and unit ${createLeaseDto.unitId}`);

    // Validate tenant exists
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: createLeaseDto.tenantId, organizationId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    // Validate unit exists and is available
    const unit = await this.prisma.unit.findUnique({
      where: { id: createLeaseDto.unitId },
      include: { property: true },
    });
    if (!unit) {
      throw new NotFoundException('Unit not found');
    }
    if (unit.status !== 'VACANT') {
      throw new ConflictException('Unit is not available for lease');
    }

    // Validate dates
    if (createLeaseDto.startDate >= createLeaseDto.endDate) {
      throw new BadRequestException('End date must be after start date');
    }

    // Check for overlapping leases
    const overlappingLease = await this.prisma.lease.findFirst({
      where: {
        unitId: createLeaseDto.unitId,
        status: { in: [LeaseStatus.ACTIVE, LeaseStatus.DRAFT] },
        OR: [
          { startDate: { lte: createLeaseDto.endDate }, endDate: { gte: createLeaseDto.startDate } },
        ],
      },
    });
    if (overlappingLease) {
      throw new ConflictException('Unit has an active or draft lease during this period');
    }

    // Generate lease number
    const leaseNumber = await this.generateLeaseNumber(organizationId);

    // Create lease with escalation settings
    const lease = await this.prisma.lease.create({
      data: {
        organizationId,
        tenantId: createLeaseDto.tenantId,
        unitId: createLeaseDto.unitId,
        leaseNumber,
        startDate: createLeaseDto.startDate,
        endDate: createLeaseDto.endDate,
        rentAmount: createLeaseDto.rentAmount,
        rentCurrency: createLeaseDto.rentCurrency || 'KES',
        depositAmount: createLeaseDto.depositAmount,
        paymentFrequency: createLeaseDto.paymentFrequency || PaymentFrequency.MONTHLY,
        status: LeaseStatus.DRAFT,
        gracePeriodDays: createLeaseDto.gracePeriodDays || 5,
        noticePeriodDays: createLeaseDto.noticePeriodDays || 30,
        escalationEnabled: !!createLeaseDto.escalationRule,
        escalationType: createLeaseDto.escalationRule?.escalationType,
        escalationRate: createLeaseDto.escalationRule?.escalationRate,
        escalationPeriod: createLeaseDto.escalationRule?.escalationPeriod,
        autoRenew: createLeaseDto.autoRenew || false,
        renewalTermMonths: createLeaseDto.renewalTermMonths,
        terms: createLeaseDto.terms,
        documents: createLeaseDto.documents,
        notes: createLeaseDto.notes,
        metadata: createLeaseDto.metadata,
      },
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    // Create initial rent history entry
    await this.prisma.rentHistory.create({
      data: {
        leaseId: lease.id,
        effectiveDate: lease.startDate,
        rentAmount: lease.rentAmount,
        rentCurrency: lease.rentCurrency,
        reason: 'Initial lease creation',
      },
    });

    // Emit lease created event
    this.eventEmitter.emit('lease.created', {
      leaseId: lease.id,
      organizationId,
      userId,
      leaseNumber: lease.leaseNumber,
    });

    this.logger.log(`Lease ${lease.leaseNumber} created successfully`);
    return lease;
  }

  async findAll(query: QueryLeaseDto, organizationId: string) {
    const { page = 1, limit = 20, skip, tenantId, unitId, status, startDateFrom, startDateTo, endDateFrom, endDateTo, leaseNumber } = query;

    const where: any = { organizationId, deletedAt: null };

    if (tenantId) where.tenantId = tenantId;
    if (unitId) where.unitId = unitId;
    if (status) where.status = status;
    if (leaseNumber) where.leaseNumber = { contains: leaseNumber, mode: 'insensitive' };

    if (startDateFrom || startDateTo) {
      where.startDate = {};
      if (startDateFrom) where.startDate.gte = startDateFrom;
      if (startDateTo) where.startDate.lte = startDateTo;
    }

    if (endDateFrom || endDateTo) {
      where.endDate = {};
      if (endDateFrom) where.endDate.gte = endDateFrom;
      if (endDateTo) where.endDate.lte = endDateTo;
    }

    const [leases, total] = await Promise.all([
      this.prisma.lease.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant: true,
          unit: { include: { property: true } },
          amendments: { orderBy: { effectiveDate: 'desc' }, take: 5 },
          rentHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
        },
      }),
      this.prisma.lease.count({ where }),
    ]);

    return new PaginatedResponseDto(leases, total, page, limit);
  }

  async findOne(id: string, organizationId: string) {
    const lease = await this.prisma.lease.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: {
        tenant: true,
        unit: { include: { property: true } },
        amendments: { orderBy: { effectiveDate: 'desc' } },
        rentHistory: { orderBy: { effectiveDate: 'desc' } },
        meterReadings: { orderBy: { readingDate: 'desc' } },
        invoices: { orderBy: { dueDate: 'desc' }, take: 10 },
      },
    });

    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    return lease;
  }

  async update(id: string, updateLeaseDto: UpdateLeaseDto, organizationId: string, userId: string) {
    this.logger.log(`Updating lease ${id}`);

    const lease = await this.findOne(id, organizationId);

    // Validate status transitions
    if (updateLeaseDto.status && updateLeaseDto.status !== lease.status) {
      this.validateStatusTransition(lease.status, updateLeaseDto.status);
    }

    // If rent amount changes, create rent history entry
    if (updateLeaseDto.rentAmount && updateLeaseDto.rentAmount !== lease.rentAmount) {
      await this.prisma.rentHistory.create({
        data: {
          leaseId: lease.id,
          effectiveDate: new Date(),
          rentAmount: updateLeaseDto.rentAmount,
          rentCurrency: lease.rentCurrency,
          reason: 'Manual rent adjustment',
        },
      });
    }

    // Update deposit status if deposit changed
    if (updateLeaseDto.depositPaid !== undefined) {
      const newDepositStatus = this.calculateDepositStatus(lease.depositAmount || 0, updateLeaseDto.depositPaid);
      // Handle deposit status separately if needed
    }

    const updated = await this.prisma.lease.update({
      where: { id },
      data: updateLeaseDto,
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    // Update unit status based on lease status
    if (updateLeaseDto.status) {
      await this.updateUnitStatus(lease.unitId, updateLeaseDto.status);
    }

    // Emit lease updated event
    this.eventEmitter.emit('lease.updated', {
      leaseId: lease.id,
      organizationId,
      userId,
      changes: updateLeaseDto,
    });

    this.logger.log(`Lease ${id} updated successfully`);
    return updated;
  }

  async activate(id: string, organizationId: string, userId: string) {
    this.logger.log(`Activating lease ${id}`);

    const lease = await this.findOne(id, organizationId);

    if (lease.status !== LeaseStatus.DRAFT) {
      throw new BadRequestException('Only draft leases can be activated');
    }

    // Validate unit is still available
    const unit = await this.prisma.unit.findUnique({ where: { id: lease.unitId } });
    if (unit?.status !== 'VACANT') {
      throw new ConflictException('Unit is no longer available');
    }

    // Activate lease
    const updated = await this.prisma.lease.update({
      where: { id },
      data: { status: LeaseStatus.ACTIVE },
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    // Update unit status to occupied
    await this.prisma.unit.update({
      where: { id: lease.unitId },
      data: { status: 'OCCUPIED' },
    });

    // Emit lease activated event
    this.eventEmitter.emit('lease.activated', {
      leaseId: lease.id,
      organizationId,
      userId,
      leaseNumber: lease.leaseNumber,
    });

    this.logger.log(`Lease ${lease.leaseNumber} activated successfully`);
    return updated;
  }

  async terminate(id: string, reason: string, organizationId: string, userId: string) {
    this.logger.log(`Terminating lease ${id}`);

    const lease = await this.findOne(id, organizationId);

    if (lease.status !== LeaseStatus.ACTIVE) {
      throw new BadRequestException('Only active leases can be terminated');
    }

    // Check notice period
    const noticeGiven = this.calculateDaysUntil(new Date(), lease.endDate);
    if (noticeGiven < lease.noticePeriodDays) {
      throw new BadRequestException(
        `Notice period of ${lease.noticePeriodDays} days not met. Only ${noticeGiven} days given.`,
      );
    }

    // Update lease status
    const updated = await this.prisma.lease.update({
      where: { id },
      data: {
        status: LeaseStatus.TERMINATED,
        notes: reason,
      },
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    // Update unit status to vacant
    await this.prisma.unit.update({
      where: { id: lease.unitId },
      data: { status: 'VACANT' },
    });

    // Process deposit refund if applicable
    if (lease.depositStatus === DepositStatus.PAID) {
      await this.processDepositRefund(lease.id, lease.depositAmount || 0);
    }

    // Emit lease terminated event
    this.eventEmitter.emit('lease.terminated', {
      leaseId: lease.id,
      organizationId,
      userId,
      leaseNumber: lease.leaseNumber,
      reason,
    });

    this.logger.log(`Lease ${lease.leaseNumber} terminated successfully`);
    return updated;
  }

  async renew(id: string, renewalData: { endDate: Date; rentAmount?: number }, organizationId: string, userId: string) {
    this.logger.log(`Renewing lease ${id}`);

    const lease = await this.findOne(id, organizationId);

    if (lease.status !== LeaseStatus.ACTIVE && lease.status !== LeaseStatus.EXPIRED) {
      throw new BadRequestException('Only active or expired leases can be renewed');
    }

    // Validate new end date
    if (renewalData.endDate <= lease.endDate) {
      throw new BadRequestException('New end date must be after current end date');
    }

    // Create amendment for renewal
    const amendmentNumber = await this.generateAmendmentNumber(lease.id);
    await this.prisma.leaseAmendment.create({
      data: {
        leaseId: lease.id,
        amendmentNumber,
        type: AmendmentType.TERM_EXTENSION,
        effectiveDate: lease.endDate,
        oldEndDate: lease.endDate,
        newEndDate: renewalData.endDate,
        newRentAmount: renewalData.rentAmount,
        oldRentAmount: lease.rentAmount,
        reason: 'Lease renewal',
        approvedBy: userId,
        approvedAt: new Date(),
      },
    });

    // Update lease
    const updated = await this.prisma.lease.update({
      where: { id },
      data: {
        endDate: renewalData.endDate,
        rentAmount: renewalData.rentAmount || lease.rentAmount,
        status: LeaseStatus.ACTIVE,
      },
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    // Create rent history entry if rent changed
    if (renewalData.rentAmount && renewalData.rentAmount !== lease.rentAmount) {
      await this.prisma.rentHistory.create({
        data: {
          leaseId: lease.id,
          effectiveDate: lease.endDate,
          rentAmount: renewalData.rentAmount,
          rentCurrency: lease.rentCurrency,
          reason: 'Lease renewal',
        },
      });
    }

    // Emit lease renewed event
    this.eventEmitter.emit('lease.renewed', {
      leaseId: lease.id,
      organizationId,
      userId,
      leaseNumber: lease.leaseNumber,
    });

    this.logger.log(`Lease ${lease.leaseNumber} renewed successfully`);
    return updated;
  }

  async createAmendment(id: string, amendmentDto: CreateLeaseAmendmentDto, organizationId: string, userId: string) {
    this.logger.log(`Creating amendment for lease ${id}`);

    const lease = await this.findOne(id, organizationId);

    if (lease.status !== LeaseStatus.ACTIVE) {
      throw new BadRequestException('Amendments can only be created for active leases');
    }

    const amendmentNumber = await this.generateAmendmentNumber(lease.id);

    const amendment = await this.prisma.leaseAmendment.create({
      data: {
        leaseId: lease.id,
        amendmentNumber,
        type: amendmentDto.type,
        effectiveDate: amendmentDto.effectiveDate,
        description: amendmentDto.description,
        oldRentAmount: amendmentDto.oldRentAmount,
        newRentAmount: amendmentDto.newRentAmount,
        oldEndDate: amendmentDto.oldEndDate,
        newEndDate: amendmentDto.newEndDate,
        changes: amendmentDto.changes,
        reason: amendmentDto.reason,
        approvedBy: amendmentDto.approvedBy || userId,
        approvedAt: new Date(),
      },
    });

    // Apply amendment changes to lease
    if (amendmentDto.newRentAmount) {
      await this.prisma.lease.update({
        where: { id },
        data: { rentAmount: amendmentDto.newRentAmount },
      });

      // Create rent history entry
      await this.prisma.rentHistory.create({
        data: {
          leaseId: lease.id,
          effectiveDate: amendmentDto.effectiveDate,
          rentAmount: amendmentDto.newRentAmount,
          rentCurrency: lease.rentCurrency,
          reason: amendmentDto.reason || 'Lease amendment',
          amendmentId: amendment.id,
        },
      });
    }

    if (amendmentDto.newEndDate) {
      await this.prisma.lease.update({
        where: { id },
        data: { endDate: amendmentDto.newEndDate },
      });
    }

    // Emit amendment created event
    this.eventEmitter.emit('lease.amendment.created', {
      leaseId: lease.id,
      amendmentId: amendment.id,
      organizationId,
      userId,
    });

    this.logger.log(`Amendment ${amendmentNumber} created successfully`);
    return amendment;
  }

  async createMeterReading(leaseId: string, readingDto: CreateMeterReadingDto, organizationId: string, userId: string) {
    this.logger.log(`Creating meter reading for lease ${leaseId}`);

    const lease = await this.findOne(leaseId, organizationId);

    if (lease.status !== LeaseStatus.ACTIVE) {
      throw new BadRequestException('Meter readings can only be created for active leases');
    }

    // Get previous reading for this meter type
    const previousReading = await this.prisma.meterReading.findFirst({
      where: {
        leaseId,
        type: readingDto.type,
      },
      orderBy: { readingDate: 'desc' },
    });

    const reading = await this.prisma.meterReading.create({
      data: {
        leaseId,
        type: readingDto.type,
        previousReading: previousReading?.currentReading,
        currentReading: readingDto.currentReading,
        readingDate: readingDto.readingDate,
        units: readingDto.units || 'kWh',
        readBy: readingDto.readBy || userId,
        notes: readingDto.notes,
        photos: readingDto.photos,
      },
    });

    // Emit meter reading created event
    this.eventEmitter.emit('meter.reading.created', {
      leaseId,
      readingId: reading.id,
      organizationId,
      userId,
    });

    this.logger.log(`Meter reading created successfully`);
    return reading;
  }

  async calculateEscalation(leaseId: string) {
    const lease = await this.prisma.lease.findUnique({
      where: { id: leaseId },
      include: { rentHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 } },
    });

    if (!lease || !lease.escalationEnabled || !lease.escalationRate) {
      return null;
    }

    const currentRent = lease.rentAmount;
    let newRent: number;

    switch (lease.escalationType) {
      case EscalationType.FIXED_AMOUNT:
        newRent = currentRent + lease.escalationRate;
        break;
      case EscalationType.PERCENTAGE:
        newRent = currentRent * (1 + lease.escalationRate / 100);
        break;
      case EscalationType.CPI_INDEXED:
        // CPI calculation would require external data source
        // For now, use percentage as fallback
        newRent = currentRent * (1 + lease.escalationRate / 100);
        break;
      default:
        return null;
    }

    return {
      currentRent,
      newRent,
      escalationRate: lease.escalationRate,
      escalationType: lease.escalationType,
    };
  }

  async checkExpiringLeases(organizationId: string, daysThreshold: number = 30) {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

    const expiringLeases = await this.prisma.lease.findMany({
      where: {
        organizationId,
        status: LeaseStatus.ACTIVE,
        endDate: { lte: thresholdDate },
        autoRenew: false,
      },
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    // Emit events for each expiring lease
    expiringLeases.forEach((lease) => {
      this.eventEmitter.emit('lease.expiring', {
        leaseId: lease.id,
        organizationId,
        daysUntilExpiry: this.calculateDaysUntil(new Date(), lease.endDate),
      });
    });

    return expiringLeases;
  }

  async processAutoRenewals(organizationId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const leasesToRenew = await this.prisma.lease.findMany({
      where: {
        organizationId,
        status: LeaseStatus.ACTIVE,
        autoRenew: true,
        endDate: { lte: today },
      },
      include: {
        tenant: true,
        unit: { include: { property: true } },
      },
    });

    const renewedLeases = [];

    for (const lease of leasesToRenew) {
      if (lease.renewalTermMonths) {
        const newEndDate = new Date(lease.endDate);
        newEndDate.setMonth(newEndDate.getMonth() + lease.renewalTermMonths);

        const renewed = await this.renew(
          lease.id,
          { endDate: newEndDate },
          organizationId,
          'system',
        );
        renewedLeases.push(renewed);
      }
    }

    return renewedLeases;
  }

  private async generateLeaseNumber(organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `LS-${year}`;

    const lastLease = await this.prisma.lease.findFirst({
      where: {
        organizationId,
        leaseNumber: { startsWith: prefix },
      },
      orderBy: { leaseNumber: 'desc' },
    });

    let sequence = 1;
    if (lastLease) {
      const lastSequence = parseInt(lastLease.leaseNumber.split('-')[2] || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}-${sequence.toString().padStart(5, '0')}`;
  }

  private async generateAmendmentNumber(leaseId: string): Promise<string> {
    const lastAmendment = await this.prisma.leaseAmendment.findFirst({
      where: { leaseId },
      orderBy: { amendmentNumber: 'desc' },
    });

    let sequence = 1;
    if (lastAmendment) {
      const lastSequence = parseInt(lastAmendment.amendmentNumber.split('-')[1] || '0');
      sequence = lastSequence + 1;
    }

    return `AMD-${sequence.toString().padStart(3, '0')}`;
  }

  private validateStatusTransition(currentStatus: LeaseStatus, newStatus: LeaseStatus) {
    const validTransitions: Record<LeaseStatus, LeaseStatus[]> = {
      [LeaseStatus.DRAFT]: [LeaseStatus.ACTIVE, LeaseStatus.TERMINATED],
      [LeaseStatus.ACTIVE]: [LeaseStatus.TERMINATED, LeaseStatus.SUSPENDED, LeaseStatus.PENDING_TERMINATION],
      [LeaseStatus.EXPIRED]: [LeaseStatus.RENEWED, LeaseStatus.TERMINATED],
      [LeaseStatus.TERMINATED]: [],
      [LeaseStatus.RENEWED]: [],
      [LeaseStatus.PENDING_TERMINATION]: [LeaseStatus.TERMINATED, LeaseStatus.ACTIVE],
      [LeaseStatus.SUSPENDED]: [LeaseStatus.ACTIVE, LeaseStatus.TERMINATED],
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition lease from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private calculateDepositStatus(depositAmount: number, depositPaid: number): DepositStatus {
    if (depositPaid === 0) return DepositStatus.PENDING;
    if (depositPaid < depositAmount) return DepositStatus.PARTIAL;
    if (depositPaid === depositAmount) return DepositStatus.PAID;
    return DepositStatus.PAID; // Overpayment treated as paid
  }

  private async updateUnitStatus(unitId: string, leaseStatus: LeaseStatus) {
    const unitStatus = leaseStatus === LeaseStatus.ACTIVE ? 'OCCUPIED' : 'VACANT';
    await this.prisma.unit.update({
      where: { id: unitId },
      data: { status: unitStatus },
    });
  }

  private async processDepositRefund(leaseId: string, depositAmount: number) {
    await this.prisma.lease.update({
      where: { id: leaseId },
      data: {
        depositStatus: DepositStatus.REFUNDED,
        depositRefundDate: new Date(),
        depositRefundAmount: depositAmount,
      },
    });
  }

  private calculateDaysUntil(from: Date, to: Date): number {
    const diffTime = to.getTime() - from.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  async remove(id: string, organizationId: string, userId: string) {
    this.logger.log(`Soft deleting lease ${id}`);

    const lease = await this.findOne(id, organizationId);

    if (lease.status === LeaseStatus.ACTIVE) {
      throw new BadRequestException('Cannot delete active leases');
    }

    await this.prisma.lease.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Emit lease deleted event
    this.eventEmitter.emit('lease.deleted', {
      leaseId: lease.id,
      organizationId,
      userId,
    });

    this.logger.log(`Lease ${id} deleted successfully`);
    return { message: 'Lease deleted successfully' };
  }
}
