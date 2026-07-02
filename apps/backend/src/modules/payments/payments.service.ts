import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { QueryPaymentDto } from './dto/query-payment.dto';
import { PaymentStatus, PaymentMethod, Prisma, InvoiceStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async create(organizationId: string, createPaymentDto: CreatePaymentDto, userId?: string) {
    // Check for duplicate payment using idempotency key (if schema supports it)
    // For now, skip this check as the field may not be indexed yet

    // Validate tenant belongs to organization
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: createPaymentDto.tenantId, organizationId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    // Validate invoice if provided
    if (createPaymentDto.invoiceId) {
      const invoice = await this.prisma.invoice.findFirst({
        where: { id: createPaymentDto.invoiceId, organizationId },
      });
      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }
    }

    // Generate payment number
    const paymentNumber = await this.generatePaymentNumber(organizationId);

    // Use ACID transaction for payment creation
    const payment = await this.prisma.$transaction(async (tx) => {
      // Create payment
      const payment = await tx.payment.create({
        data: {
          organizationId,
          tenantId: createPaymentDto.tenantId,
          invoiceId: createPaymentDto.invoiceId,
          paymentNumber,
          amount: createPaymentDto.amount,
          currency: createPaymentDto.currency || 'KES',
          method: createPaymentDto.method,
          provider: createPaymentDto.provider,
          providerReference: createPaymentDto.providerReference,
          status: createPaymentDto.status || PaymentStatus.PENDING,
          paidAt: createPaymentDto.paidAt,
          notes: createPaymentDto.notes,
          metadata: createPaymentDto.metadata,
        },
      });

      // Update invoice balance if payment is for an invoice
      if (createPaymentDto.invoiceId && payment.status === PaymentStatus.COMPLETED) {
        const invoice = await tx.invoice.findUnique({
          where: { id: createPaymentDto.invoiceId },
        });
        if (invoice) {
          const newPaidAmount = (invoice.paidAmount || 0) + createPaymentDto.amount;
          const newBalanceDue = Math.max(0, (invoice.balanceDue || invoice.amount) - createPaymentDto.amount);
          
          await tx.invoice.update({
            where: { id: createPaymentDto.invoiceId },
            data: {
              paidAmount: newPaidAmount,
              balanceDue: newBalanceDue,
              status: newBalanceDue <= 0.01 ? InvoiceStatus.PAID : invoice.status,
            },
          });
        }
      }

      return payment;
    });

    // Emit payment created event
    this.eventEmitter.emit('payment.created', {
      paymentId: payment.id,
      organizationId,
      userId,
    });

    return payment;
  }

  async findAll(organizationId: string, query: QueryPaymentDto) {
    const where: Prisma.PaymentWhereInput = {
      organizationId,
      deletedAt: null,
    };

    if (query.tenantId) where.tenantId = query.tenantId;
    if (query.invoiceId) where.invoiceId = query.invoiceId;
    if (query.status) where.status = query.status;
    if (query.method) where.method = query.method;
    if (query.paymentNumber) where.paymentNumber = { contains: query.paymentNumber, mode: 'insensitive' };
    if (query.providerReference) where.providerReference = { contains: query.providerReference, mode: 'insensitive' };
    if (query.paidFrom || query.paidTo) {
      where.paidAt = {};
      if (query.paidFrom) where.paidAt.gte = query.paidFrom;
      if (query.paidTo) where.paidAt.lte = query.paidTo;
    }

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: {
          tenant: true,
          invoice: true,
          receipts: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return { data: payments, total, page: query.page, limit: query.limit };
  }

  async findOne(id: string, organizationId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: {
        tenant: true,
        invoice: true,
        receipts: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async update(id: string, organizationId: string, updatePaymentDto: UpdatePaymentDto, userId?: string) {
    const payment = await this.findOne(id, organizationId);

    // Validate status transition
    if (updatePaymentDto.status && updatePaymentDto.status !== payment.status) {
      this.validatePaymentStatusTransition(payment.status, updatePaymentDto.status);
    }

    // Remove fields that shouldn't be updated
    const { tenantId, invoiceId, paymentNumber, ...updateData } = updatePaymentDto as any;

    const updated = await this.prisma.payment.update({
      where: { id },
      data: updateData,
      include: {
        tenant: true,
        invoice: true,
        receipts: true,
      },
    });

    // Emit payment updated event
    this.eventEmitter.emit('payment.updated', {
      paymentId: payment.id,
      organizationId,
      userId,
    });

    return updated;
  }

  async reverse(id: string, organizationId: string, reason: string, userId?: string) {
    const payment = await this.findOne(id, organizationId);

    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException('Only completed payments can be reversed');
    }

    return await this.prisma.$transaction(async (tx) => {
      // Reverse invoice balance if payment was for an invoice
      if (payment.invoiceId) {
        const invoice = await tx.invoice.findUnique({
          where: { id: payment.invoiceId },
        });
        if (invoice) {
          const newPaidAmount = Math.max(0, (invoice.paidAmount || 0) - payment.amount);
          const newBalanceDue = (invoice.balanceDue || invoice.amount) + payment.amount;
          
          await tx.invoice.update({
            where: { id: payment.invoiceId },
            data: {
              paidAmount: newPaidAmount,
              balanceDue: newBalanceDue,
              status: InvoiceStatus.PENDING,
            },
          });
        }
      }

      // Update payment status to REFUNDED instead of REVERSED
      const updated = await tx.payment.update({
        where: { id },
        data: {
          status: PaymentStatus.REFUNDED,
          notes: `${payment.notes || ''}\nReversal: ${reason}`,
        },
        include: {
          tenant: true,
          invoice: true,
          receipts: true,
        },
      });

      // Emit payment reversed event
      this.eventEmitter.emit('payment.reversed', {
        paymentId: payment.id,
        organizationId,
        userId,
        reason,
      });

      return updated;
    });
  }

  async softDelete(id: string, organizationId: string, userId?: string) {
    const payment = await this.findOne(id, organizationId);

    const updated = await this.prisma.payment.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Emit payment deleted event
    this.eventEmitter.emit('payment.deleted', {
      paymentId: payment.id,
      organizationId,
      userId,
    });

    return updated;
  }

  private async generatePaymentNumber(organizationId: string): Promise<string> {
    const prefix = 'PAY';
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');

    const lastPayment = await this.prisma.payment.findFirst({
      where: {
        organizationId,
        paymentNumber: { startsWith: `${prefix}-${yearMonth}` },
      },
      orderBy: { paymentNumber: 'desc' },
    });

    let sequence = 1;
    if (lastPayment) {
      const lastSequence = parseInt(lastPayment.paymentNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `${prefix}-${yearMonth}-${sequence.toString().padStart(5, '0')}`;
  }

  private validatePaymentStatusTransition(currentStatus: PaymentStatus, newStatus: PaymentStatus) {
    const validTransitions: Record<string, PaymentStatus[]> = {
      [PaymentStatus.PENDING]: [PaymentStatus.PROCESSING, PaymentStatus.COMPLETED, PaymentStatus.FAILED, PaymentStatus.CANCELLED],
      [PaymentStatus.PROCESSING]: [PaymentStatus.COMPLETED, PaymentStatus.FAILED, PaymentStatus.CANCELLED],
      [PaymentStatus.COMPLETED]: [PaymentStatus.REFUNDED],
      [PaymentStatus.FAILED]: [PaymentStatus.PENDING, PaymentStatus.CANCELLED],
      [PaymentStatus.CANCELLED]: [],
      [PaymentStatus.REFUNDED]: [],
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition payment from ${currentStatus} to ${newStatus}`,
      );
    }
  }
}
