import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { InvoiceStatus, InvoiceType, PaymentFrequency } from '@prisma/client';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);

  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async create(createInvoiceDto: CreateInvoiceDto, organizationId: string, userId: string) {
    this.logger.log(`Creating invoice for lease ${createInvoiceDto.leaseId}`);

    // Validate lease exists and is active
    const lease = await this.prisma.lease.findFirst({
      where: { id: createInvoiceDto.leaseId, organizationId },
      include: { tenant: true, unit: true },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found');
    }

    // Calculate invoice amounts if not provided
    const calculatedAmounts = this.calculateInvoiceAmounts(createInvoiceDto, lease);

    // Generate invoice number
    const invoiceNumber = await this.generateInvoiceNumber(organizationId);

    // Calculate grace period end date
    const gracePeriodEndsAt = this.calculateGracePeriodEnd(
      createInvoiceDto.dueDate,
      lease.gracePeriodDays,
    );

    // Create invoice
    const invoice = await this.prisma.invoice.create({
      data: {
        organizationId,
        leaseId: createInvoiceDto.leaseId,
        invoiceNumber,
        type: createInvoiceDto.type,
        description: createInvoiceDto.description,
        billingStartDate: createInvoiceDto.billingStartDate,
        billingEndDate: createInvoiceDto.billingEndDate,
        rentAmount: calculatedAmounts.rentAmount,
        utilityAmount: calculatedAmounts.utilityAmount,
        serviceAmount: calculatedAmounts.serviceAmount,
        discountAmount: createInvoiceDto.discountAmount || 0,
        lateFeeAmount: 0,
        taxAmount: calculatedAmounts.taxAmount,
        amount: calculatedAmounts.totalAmount,
        currency: createInvoiceDto.currency || 'KES',
        dueDate: createInvoiceDto.dueDate,
        issueDate: createInvoiceDto.issueDate || new Date(),
        gracePeriodEndsAt,
        isProrated: createInvoiceDto.isProrated || false,
        prorationDays: createInvoiceDto.prorationDays,
        prorationReason: createInvoiceDto.prorationReason,
        electricityUnits: createInvoiceDto.electricityUnits,
        electricityRate: createInvoiceDto.electricityRate,
        electricityAmount: calculatedAmounts.electricityAmount,
        waterUnits: createInvoiceDto.waterUnits,
        waterRate: createInvoiceDto.waterRate,
        waterAmount: calculatedAmounts.waterAmount,
        balanceDue: calculatedAmounts.totalAmount,
        notes: createInvoiceDto.notes,
        metadata: createInvoiceDto.metadata,
      },
      include: {
        lease: { include: { tenant: true, unit: true } },
      },
    });

    // Emit invoice created event
    this.eventEmitter.emit('invoice.created', {
      invoiceId: invoice.id,
      organizationId,
      userId,
      invoiceNumber: invoice.invoiceNumber,
      tenantId: lease.tenantId,
    });

    this.logger.log(`Invoice ${invoice.invoiceNumber} created successfully`);
    return invoice;
  }

  async findAll(query: PaginationDto & { leaseId?: string; status?: InvoiceStatus }, organizationId: string) {
    const { page = 1, limit = 20, skip, leaseId, status } = query;

    const where: any = { organizationId, deletedAt: null };

    if (leaseId) where.leaseId = leaseId;
    if (status) where.status = status;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { dueDate: 'desc' },
        include: {
          lease: { include: { tenant: true, unit: true } },
          payments: true,
        },
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return new PaginatedResponseDto(invoices, total, page, limit);
  }

  async findOne(id: string, organizationId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: {
        lease: { include: { tenant: true, unit: true } },
        payments: { orderBy: { paidAt: 'desc' } },
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  async update(id: string, updateInvoiceDto: UpdateInvoiceDto, organizationId: string, userId: string) {
    this.logger.log(`Updating invoice ${id}`);

    const invoice = await this.findOne(id, organizationId);

    // Validate status transitions
    if (updateInvoiceDto.status && updateInvoiceDto.status !== invoice.status) {
      this.validateInvoiceStatusTransition(invoice.status, updateInvoiceDto.status);
    }

    // Update balance due if paid amount changed
    if (updateInvoiceDto.paidAmount !== undefined) {
      const balanceDue = (invoice.amount) - updateInvoiceDto.paidAmount;
      // Don't include balanceDue in the DTO update, handle it separately
    }

    // Remove fields that shouldn't be in the update
    const { leaseId, ...updateData } = updateInvoiceDto as any;

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: {
        ...updateData,
        balanceDue: updateInvoiceDto.balanceDue !== undefined ? updateInvoiceDto.balanceDue : invoice.balanceDue,
      },
      include: {
        lease: { include: { tenant: true, unit: true } },
      },
    });

    // Emit invoice updated event
    this.eventEmitter.emit('invoice.updated', {
      invoiceId: invoice.id,
      organizationId,
      userId,
      changes: updateInvoiceDto,
    });

    this.logger.log(`Invoice ${id} updated successfully`);
    return updated;
  }

  async generateMonthlyInvoice(leaseId: string, billingDate: Date, organizationId: string, userId: string) {
    this.logger.log(`Generating monthly invoice for lease ${leaseId}`);

    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, organizationId },
      include: { unit: true },
    });

    if (!lease || lease.status !== 'ACTIVE') {
      throw new BadRequestException('Lease not found or not active');
    }

    // Calculate billing period
    const billingStartDate = this.calculateBillingStartDate(billingDate, lease.paymentFrequency);
    const billingEndDate = this.calculateBillingEndDate(billingStartDate, lease.paymentFrequency);

    // Check if invoice already exists for this period
    const existingInvoice = await this.prisma.invoice.findFirst({
      where: {
        leaseId,
        deletedAt: null,
      },
    });

    if (existingInvoice) {
      this.logger.log(`Invoice already exists for lease ${leaseId}`);
      return existingInvoice;
    }

    // Calculate due date (typically 5 days after billing period end)
    const dueDate = new Date(billingEndDate);
    dueDate.setDate(dueDate.getDate() + 5);

    const invoiceDto: CreateInvoiceDto = {
      leaseId,
      type: InvoiceType.RENT,
      description: `Rent for ${billingStartDate.toLocaleDateString()} - ${billingEndDate.toLocaleDateString()}`,
      billingStartDate,
      billingEndDate,
      rentAmount: lease.rentAmount,
      utilityAmount: 0,
      discountAmount: 0,
      taxAmount: 0,
      amount: lease.rentAmount,
      currency: lease.rentCurrency,
      dueDate,
      issueDate: billingDate,
    };

    return this.create(invoiceDto, organizationId, userId);
  }

  async applyLateFee(invoiceId: string, organizationId: string) {
    this.logger.log(`Applying late fee to invoice ${invoiceId}`);

    const invoice = await this.findOne(invoiceId, organizationId);

    if (invoice.status === InvoiceStatus.PAID || invoice.lateFeeApplied) {
      return invoice;
    }

    const today = new Date();
    const gracePeriodEnd = invoice.gracePeriodEndsAt || invoice.dueDate;

    if (today <= gracePeriodEnd) {
      return invoice;
    }

    // Calculate late fee (5% of outstanding balance per month overdue)
    const daysOverdue = this.calculateDaysBetween(gracePeriodEnd, today);
    const monthsOverdue = Math.ceil(daysOverdue / 30);
    const lateFeeRate = 0.05; // 5% per month
    const outstandingBalance = invoice.balanceDue || invoice.amount;
    const lateFeeAmount = outstandingBalance * lateFeeRate * monthsOverdue;

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        lateFeeCalculation: {
          daysOverdue,
          monthsOverdue,
          rate: lateFeeRate,
          originalBalance: outstandingBalance,
        } as any,
        status: InvoiceStatus.OVERDUE,
      },
      include: {
        lease: { include: { tenant: true } },
      },
    });

    // Emit late fee applied event
    this.eventEmitter.emit('invoice.late_fee_applied', {
      invoiceId,
      organizationId,
      lateFeeAmount,
      daysOverdue,
    });

    this.logger.log(`Late fee of ${lateFeeAmount} applied to invoice ${invoiceId}`);
    return updated;
  }

  async processOverdueInvoices(organizationId: string) {
    this.logger.log('Processing overdue invoices');

    const today = new Date();
    const overdueInvoices = await this.prisma.invoice.findMany({
      where: {
        organizationId,
        status: { in: [InvoiceStatus.PENDING, InvoiceStatus.PARTIALLY_PAID] },
        dueDate: { lt: today },
        lateFeeApplied: false,
        deletedAt: null,
      },
      include: {
        lease: { include: { tenant: true } },
      },
    });

    const processed = [];
    for (const invoice of overdueInvoices) {
      const updated = await this.applyLateFee(invoice.id, organizationId);
      processed.push(updated);
    }

    this.logger.log(`Processed ${processed.length} overdue invoices`);
    return processed;
  }

  async markAsPaid(invoiceId: string, paymentData: { amount: number; paymentDate: Date }, organizationId: string, userId: string) {
    this.logger.log(`Marking invoice ${invoiceId} as paid`);

    const invoice = await this.findOne(invoiceId, organizationId);

    const paidAmount = (invoice.paidAmount || 0) + paymentData.amount;
    const balanceDue = invoice.amount - paidAmount;

    const status = balanceDue <= 0.01 ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount,
        balanceDue: Math.max(0, balanceDue),
        paidDate: balanceDue <= 0.01 ? paymentData.paymentDate : invoice.paidDate,
        status,
      },
      include: {
        lease: { include: { tenant: true } },
      },
    });

    // Emit invoice paid event
    this.eventEmitter.emit('invoice.paid', {
      invoiceId,
      organizationId,
      userId,
      amount: paymentData.amount,
      status,
    });

    this.logger.log(`Invoice ${invoiceId} marked as ${status}`);
    return updated;
  }

  async voidInvoice(invoiceId: string, reason: string, organizationId: string, userId: string) {
    this.logger.log(`Voiding invoice ${invoiceId}`);

    const invoice = await this.findOne(invoiceId, organizationId);

    if (invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.VOID) {
      throw new BadRequestException('Cannot void paid or already voided invoices');
    }

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        status: InvoiceStatus.VOID,
        notes: reason,
      },
      include: {
        lease: { include: { tenant: true } },
      },
    });

    // Emit invoice voided event
    this.eventEmitter.emit('invoice.voided', {
      invoiceId,
      organizationId,
      userId,
      reason,
    });

    this.logger.log(`Invoice ${invoiceId} voided successfully`);
    return updated;
  }

  private calculateInvoiceAmounts(dto: CreateInvoiceDto, lease: any) {
    const rentAmount = dto.rentAmount || 0;
    const utilityAmount = dto.utilityAmount || 0;
    const serviceAmount = dto.serviceAmount || 0;
    const discountAmount = dto.discountAmount || 0;
    
    // Calculate utility amounts from readings if provided
    let electricityAmount = 0;
    let waterAmount = 0;
    
    if (dto.electricityUnits && dto.electricityRate) {
      electricityAmount = dto.electricityUnits * dto.electricityRate;
    }
    
    if (dto.waterUnits && dto.waterRate) {
      waterAmount = dto.waterUnits * dto.waterRate;
    }

    const calculatedUtilityAmount = utilityAmount + electricityAmount + waterAmount;
    const subtotal = rentAmount + calculatedUtilityAmount + serviceAmount - discountAmount;
    const taxAmount = dto.taxAmount || (subtotal * 0.16); // 16% VAT default
    const totalAmount = subtotal + taxAmount;

    return {
      rentAmount,
      utilityAmount: calculatedUtilityAmount,
      serviceAmount,
      discountAmount,
      electricityAmount,
      waterAmount,
      taxAmount,
      totalAmount,
    };
  }

  private calculateGracePeriodEnd(dueDate: Date, gracePeriodDays: number): Date {
    const graceEnd = new Date(dueDate);
    graceEnd.setDate(graceEnd.getDate() + gracePeriodDays);
    return graceEnd;
  }

  private calculateDaysBetween(start: Date, end: Date): number {
    const diffTime = end.getTime() - start.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  private async generateInvoiceNumber(organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const prefix = `INV-${year}${month}`;

    const lastInvoice = await this.prisma.invoice.findFirst({
      where: {
        organizationId,
        invoiceNumber: { startsWith: prefix },
      },
      orderBy: { invoiceNumber: 'desc' },
    });

    let sequence = 1;
    if (lastInvoice) {
      const lastSequence = parseInt(lastInvoice.invoiceNumber.split('-')[2] || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}-${sequence.toString().padStart(5, '0')}`;
  }

  private validateInvoiceStatusTransition(currentStatus: InvoiceStatus, newStatus: InvoiceStatus) {
    const validTransitions: Record<InvoiceStatus, InvoiceStatus[]> = {
      [InvoiceStatus.DRAFT]: [InvoiceStatus.PENDING, InvoiceStatus.CANCELLED, InvoiceStatus.VOID],
      [InvoiceStatus.PENDING]: [InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.PAID, InvoiceStatus.OVERDUE, InvoiceStatus.CANCELLED, InvoiceStatus.VOID],
      [InvoiceStatus.PARTIALLY_PAID]: [InvoiceStatus.PAID, InvoiceStatus.OVERDUE, InvoiceStatus.VOID],
      [InvoiceStatus.PAID]: [],
      [InvoiceStatus.OVERDUE]: [InvoiceStatus.PAID, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.VOID],
      [InvoiceStatus.CANCELLED]: [],
      [InvoiceStatus.VOID]: [],
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition invoice from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private calculateBillingStartDate(billingDate: Date, frequency: PaymentFrequency): Date {
    const start = new Date(billingDate);
    
    switch (frequency) {
      case PaymentFrequency.WEEKLY:
        start.setDate(start.getDate() - 7);
        break;
      case PaymentFrequency.BI_WEEKLY:
        start.setDate(start.getDate() - 14);
        break;
      case PaymentFrequency.MONTHLY:
        start.setMonth(start.getMonth() - 1);
        break;
      case PaymentFrequency.QUARTERLY:
        start.setMonth(start.getMonth() - 3);
        break;
      case PaymentFrequency.YEARLY:
        start.setFullYear(start.getFullYear() - 1);
        break;
    }
    
    return start;
  }

  private calculateBillingEndDate(startDate: Date, frequency: PaymentFrequency): Date {
    const end = new Date(startDate);
    
    switch (frequency) {
      case PaymentFrequency.WEEKLY:
        end.setDate(end.getDate() + 7);
        break;
      case PaymentFrequency.BI_WEEKLY:
        end.setDate(end.getDate() + 14);
        break;
      case PaymentFrequency.MONTHLY:
        end.setMonth(end.getMonth() + 1);
        break;
      case PaymentFrequency.QUARTERLY:
        end.setMonth(end.getMonth() + 3);
        break;
      case PaymentFrequency.YEARLY:
        end.setFullYear(end.getFullYear() + 1);
        break;
    }
    
    return end;
  }

  async remove(id: string, organizationId: string, userId: string) {
    this.logger.log(`Soft deleting invoice ${id}`);

    const invoice = await this.findOne(id, organizationId);

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot delete paid invoices');
    }

    await this.prisma.invoice.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Emit invoice deleted event
    this.eventEmitter.emit('invoice.deleted', {
      invoiceId: invoice.id,
      organizationId,
      userId,
    });

    this.logger.log(`Invoice ${id} deleted successfully`);
    return { message: 'Invoice deleted successfully' };
  }
}

