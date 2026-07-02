import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { UpdateReceiptDto } from './dto/update-receipt.dto';

@Injectable()
export class ReceiptsService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async create(createReceiptDto: CreateReceiptDto, organizationId?: string, userId?: string) {
    // Validate payment exists
    const payment = await this.prisma.payment.findUnique({
      where: { id: createReceiptDto.paymentId },
      include: { tenant: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'COMPLETED') {
      throw new BadRequestException('Receipts can only be issued for completed payments');
    }

    // Check if receipt already exists for this payment
    const existingReceipt = await this.prisma.receipt.findFirst({
      where: { paymentId: createReceiptDto.paymentId },
    });

    if (existingReceipt) {
      throw new BadRequestException('Receipt already exists for this payment');
    }

    // Generate receipt number
    const receiptNumber = await this.generateReceiptNumber();

    // Create receipt
    const receipt = await this.prisma.receipt.create({
      data: {
        paymentId: createReceiptDto.paymentId,
        receiptNumber,
        issuedTo: createReceiptDto.issuedTo,
        issuedBy: createReceiptDto.issuedBy,
        amount: createReceiptDto.amount,
        currency: createReceiptDto.currency || 'KES',
        issuedAt: createReceiptDto.issuedAt || new Date(),
        notes: createReceiptDto.notes,
        metadata: createReceiptDto.metadata,
      },
      include: {
        payment: {
          include: {
            tenant: true,
            invoice: true,
          },
        },
      },
    });

    // Update payment with receipt number
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { receiptNumber },
    });

    // Emit receipt created event
    this.eventEmitter.emit('receipt.created', {
      receiptId: receipt.id,
      paymentId: payment.id,
      userId,
    });

    return receipt;
  }

  async findAll(paymentId?: string) {
    const where = paymentId ? { paymentId } : {};

    return this.prisma.receipt.findMany({
      where,
      include: {
        payment: {
          include: {
            tenant: true,
            invoice: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const receipt = await this.prisma.receipt.findUnique({
      where: { id },
      include: {
        payment: {
          include: {
            tenant: true,
            invoice: true,
          },
        },
      },
    });

    if (!receipt) {
      throw new NotFoundException('Receipt not found');
    }

    return receipt;
  }

  async findByReceiptNumber(receiptNumber: string) {
    const receipt = await this.prisma.receipt.findUnique({
      where: { receiptNumber },
      include: {
        payment: {
          include: {
            tenant: true,
            invoice: true,
          },
        },
      },
    });

    if (!receipt) {
      throw new NotFoundException('Receipt not found');
    }

    return receipt;
  }

  async cancel(id: string, reason: string, userId?: string) {
    const receipt = await this.findOne(id);

    // Add cancellation to notes since cancelledAt is not in schema
    const updated = await this.prisma.receipt.update({
      where: { id },
      data: {
        notes: `${receipt.notes || ''}\nCANCELLED: ${reason}`,
      },
      include: {
        payment: {
          include: {
            tenant: true,
            invoice: true,
          },
        },
      },
    });

    // Emit receipt cancelled event
    this.eventEmitter.emit('receipt.cancelled', {
      receiptId: receipt.id,
      paymentId: receipt.paymentId,
      userId,
      reason,
    });

    return updated;
  }

  async reissue(id: string, userId?: string) {
    const receipt = await this.findOne(id);

    // Generate new receipt number
    const newReceiptNumber = await this.generateReceiptNumber();

    const updated = await this.prisma.receipt.update({
      where: { id },
      data: {
        receiptNumber: newReceiptNumber,
        issuedAt: new Date(),
        notes: `${receipt.notes || ''}\nREISSUED`,
      },
      include: {
        payment: {
          include: {
            tenant: true,
            invoice: true,
          },
        },
      },
    });

    // Emit receipt reissued event
    this.eventEmitter.emit('receipt.reissued', {
      receiptId: receipt.id,
      paymentId: receipt.paymentId,
      userId,
    });

    return updated;
  }

  private async generateReceiptNumber(): Promise<string> {
    const prefix = 'RCT';
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');

    const lastReceipt = await this.prisma.receipt.findFirst({
      where: {
        receiptNumber: { startsWith: `${prefix}-${yearMonth}` },
      },
      orderBy: { receiptNumber: 'desc' },
    });

    let sequence = 1;
    if (lastReceipt) {
      const lastSequence = parseInt(lastReceipt.receiptNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `${prefix}-${yearMonth}-${sequence.toString().padStart(5, '0')}`;
  }
}
