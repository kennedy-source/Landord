# Payment Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** PAY-ARCH-001

---

## 1. Payment Architecture Overview

### 1.1 Payment Goals

- **Reliability:** 99.9% payment processing success rate
- **Security:** Fraud prevention and secure transactions
- **Flexibility:** Support multiple payment methods
- **Reconciliation:** Automatic payment reconciliation
- **Audit Trail:** Complete payment history

### 1.2 Supported Payment Methods

**Mobile Money:**
- M-Pesa (Kenya, Tanzania)
- MTN Mobile Money (Uganda, Rwanda, Nigeria)
- Airtel Money (Multiple countries)

**Bank Transfers:**
- Direct bank transfer
- Bank API integration (future)

**Card Payments:**
- Visa
- Mastercard
- (via Stripe/PayPal)

**Cash:**
- Manual recording by property managers

---

## 2. Payment Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                    │
│  │  Web App     │  │  Mobile App  │  │  Admin Panel │                    │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                    │
│         │                 │                 │                             │
└─────────┼─────────────────┼─────────────────┼─────────────────────────────┘
          │                 │                 │
          └─────────────────┴─────────────────┘
                            │ HTTPS
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │              Rate Limiting  |  Authentication  |  Validation          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        PAYMENT SERVICE                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  Payment Controller  |  Payment Service  |  Payment Validator      │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
          ▼                 ▼                 ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   M-Pesa        │ │  Mobile Money   │ │  Card Payment   │
│   Provider      │ │  Provider      │ │  Provider      │   │
└─────────────────┘ └─────────────────┘ └─────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        MESSAGE QUEUE                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Payment Queue (BullMQ)                            │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      PAYMENT WORKERS                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  Payment Processor  |  Payment Verifier  |  Reconciliation Service  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATABASE                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐           │
│  │   Payments      │  │   Receipts      │  │   Invoices      │           │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘           │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. M-Pesa Integration

### 3.1 M-Pesa STK Push Flow

```
1. Tenant initiates payment via mobile app
   ↓
2. Payment Service creates pending payment record
   ↓
3. Payment Service initiates STK Push to M-Pesa
   ↓
4. M-Pesa sends prompt to user's phone
   ↓
5. User enters M-Pesa PIN on phone
   ↓
6. User approves/declines payment
   ↓
7. M-Pesa sends callback to Payment Service
   ↓
8. Payment Service verifies callback signature
   ↓
9. Payment Service queries M-Pesa to confirm transaction
   ↓
10. Payment Service updates payment status
   ↓
11. Payment Service generates receipt
   ↓
12. Payment Service updates tenant balance
   ↓
13. Payment Service sends confirmation notification
```

### 3.2 M-Pesa STK Push Implementation

```typescript
// payments/mpesa/stk-push.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class MpesaStkPushService {
  private baseUrl = 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest';
  private passkey = process.env.MPESA_PASSKEY;
  private shortcode = process.env.MPESA_SHORTCODE;

  async initiateStkPush(payment: PaymentDto): Promise<{ merchantRequestID: string; responseCode: string; responseDescription: string }> {
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const password = Buffer.from(this.shortcode + this.passkey + timestamp).toString('base64');

    const payload = {
      BusinessShortCode: this.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: payment.amount,
      PartyA: payment.phoneNumber,
      PartyB: this.shortcode,
      PhoneNumber: payment.phoneNumber,
      CallBackURL: `${process.env.API_URL}/payments/mpesa/callback`,
      AccountReference: payment.invoiceNumber,
      TransactionDesc: `Rent payment - ${payment.invoiceNumber}`,
    };

    const response = await axios.post(this.baseUrl, payload, {
      headers: {
        Authorization: `Bearer ${await this.getAccessToken()}`,
        'Content-Type': 'application/json',
      },
    });

    return {
      merchantRequestID: response.data.MerchantRequestID,
      responseCode: response.data.ResponseCode,
      responseDescription: response.data.ResponseDescription,
    };
  }

  private async getAccessToken(): Promise<string> {
    const authUrl = 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
    const auth = Buffer.from(
      `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`,
    ).toString('base64');

    const response = await axios.get(authUrl, {
      headers: { Authorization: `Basic ${auth}` },
    });

    return response.data.access_token;
  }
}
```

### 3.3 M-Pesa Callback Handling

```typescript
// payments/mpesa/callback.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { MpesaCallbackService } from './mpesa-callback.service';

@Controller('payments/mpesa')
export class MpesaCallbackController {
  constructor(private callbackService: MpesaCallbackService) {}

  @Post('callback')
  async handleCallback(@Body() callback: MpesaCallbackDto) {
    // Verify callback signature
    const isValid = this.callbackService.verifySignature(callback);
    
    if (!isValid) {
      throw new Error('Invalid callback signature');
    }

    // Process callback asynchronously
    await this.callbackService.processCallback(callback);

    return { ResultCode: 0, ResultDesc: 'Success' };
  }
}
```

### 3.4 M-Pesa Transaction Verification

```typescript
// payments/mpesa/verification.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class MpesaVerificationService {
  private queryUrl = 'https://api.safaricom.co.ke/mpesa/transactionstatus/v1/query';

  async verifyTransaction(transactionId: string, amount: number): Promise<boolean> {
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const password = Buffer.from(
      process.env.MPESA_SHORTCODE + process.env.MPESA_PASSKEY + timestamp,
    ).toString('base64');

    const payload = {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: transactionId,
    };

    const response = await axios.post(this.queryUrl, payload, {
      headers: {
        Authorization: `Bearer ${await this.getAccessToken()}`,
        'Content-Type': 'application/json',
      },
    });

    const result = response.data.Result;

    return (
      result.ResultCode === '0' &&
      result.ResultDesc === 'The service request is processed successfully.' &&
      result.TransactionAmount === amount
    );
  }
}
```

---

## 4. Payment Processing Flow

### 4.1 Payment Processing

```typescript
// payments/payment-processor.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('payments')
export class PaymentProcessor {
  private readonly logger = new Logger(PaymentProcessor.name);

  @Process('process-payment')
  async handlePayment(job: Job<PaymentJobData>) {
    const { paymentId, provider, transactionId } = job.data;

    try {
      // Verify payment with provider
      const verified = await this.verifyPayment(provider, transactionId);

      if (!verified) {
        throw new Error('Payment verification failed');
      }

      // Process payment in database transaction
      await this.prisma.$transaction(async (tx) => {
        // Update payment status
        const payment = await tx.payment.update({
          where: { id: paymentId },
          data: {
            status: 'COMPLETED',
            processedAt: new Date(),
            verifiedAt: new Date(),
          },
        });

        // Generate receipt
        const receipt = await tx.rceipt.create({
          data: {
            paymentId: payment.id,
            organizationId: payment.organizationId,
            tenantId: payment.tenantId,
            amount: payment.amount,
            receiptNumber: await this.generateReceiptNumber(tx),
          },
        });

        // Update tenant balance
        await tx.tenant.update({
          where: { id: payment.tenantId },
          data: {
            balance: { decrement: payment.amount },
          },
        });

        // Update invoice if applicable
        if (payment.invoiceId) {
          await tx.invoice.update({
            where: { id: payment.invoiceId },
            data: {
              paidAmount: { increment: payment.amount },
              balance: { decrement: payment.amount },
              status: payment.amount >= (await tx.invoice.findUnique({ where: { id: payment.invoiceId } })).totalAmount ? 'PAID' : 'PARTIALLY_PAID',
            },
          });
        }

        // Enqueue notification
        await this.notificationService.enqueue({
          type: 'PAYMENT_CONFIRMATION',
          tenantId: payment.tenantId,
          organizationId: payment.organizationId,
          data: { receiptId: receipt.id },
        });
      });

      return { success: true };
    } catch (error) {
      this.logger.error(`Payment processing failed: ${error.message}`);
      
      // Update payment status to failed
      await this.prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'FAILED',
          failureReason: error.message,
        },
      });

      throw error;
    }
  }

  private async verifyPayment(provider: string, transactionId: string): Promise<boolean> {
    switch (provider) {
      case 'MPESA':
        return this.mpesaVerificationService.verifyTransaction(transactionId);
      case 'MTN':
        return this.mtnVerificationService.verifyTransaction(transactionId);
      case 'STRIPE':
        return this.stripeVerificationService.verifyTransaction(transactionId);
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }
  }
}
```

### 4.2 Duplicate Payment Prevention

```typescript
// payments/duplicate-prevention.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DuplicatePreventionService {
  constructor(private prisma: PrismaService) {}

  async checkDuplicatePayment(
    provider: string,
    providerTransactionId: string,
    amount: number,
    tenantId: string,
  ): Promise<boolean> {
    // Check for exact match
    const exactMatch = await this.prisma.payment.findFirst({
      where: {
        provider,
        providerTransactionId,
        status: 'COMPLETED',
      },
    });

    if (exactMatch) {
      return true;
    }

    // Check for suspicious duplicate (same provider, same amount, same tenant, within 5 minutes)
    const suspiciousDuplicate = await this.prisma.payment.findFirst({
      where: {
        provider,
        amount,
        tenantId,
        status: 'COMPLETED',
        createdAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000),
        },
      },
    });

    return !!suspiciousDuplicate;
  }
}
```

---

## 5. Payment Reconciliation

### 5.1 Reconciliation Service

```typescript
// payments/reconciliation.service.ts
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class ReconciliationService {
  @Cron(CronExpression.EVERY_HOUR)
  async reconcilePayments() {
    this.logger.log('Starting payment reconciliation...');

    // Get pending payments older than 10 minutes
    const pendingPayments = await this.prisma.payment.findMany({
      where: {
        status: 'PENDING',
        createdAt: {
          lt: new Date(Date.now() - 10 * 60 * 1000),
        },
      },
      take: 100,
    });

    for (const payment of pendingPayments) {
      try {
        await this.reconcilePayment(payment);
      } catch (error) {
        this.logger.error(`Failed to reconcile payment ${payment.id}: ${error.message}`);
      }
    }
  }

  private async reconcilePayment(payment: any) {
    // Query payment provider for status
    const status = await this.queryProviderStatus(payment.provider, payment.providerTransactionId);

    if (status === 'COMPLETED') {
      // Process payment
      await this.paymentProcessor.handlePayment({
        paymentId: payment.id,
        provider: payment.provider,
        transactionId: payment.providerTransactionId,
      });
    } else if (status === 'FAILED') {
      // Update payment status
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', failureReason: 'Payment failed at provider' },
      });
    }
  }

  private async queryProviderStatus(provider: string, transactionId: string): Promise<string> {
    switch (provider) {
      case 'MPESA':
        const mpesaStatus = await this.mpesaVerificationService.verifyTransaction(transactionId);
        return mpesaStatus ? 'COMPLETED' : 'FAILED';
      // Add other providers
      default:
        return 'UNKNOWN';
    }
  }
}
```

---

## 6. Financial Integrity

### 6.1 Transaction Management

```typescript
// payments/financial-integrity.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class FinancialIntegrityService {
  constructor(private prisma: PrismaService) {}

  async processPaymentWithIntegrity(paymentData: PaymentDto): Promise<Payment> {
    return this.prisma.$transaction(async (tx) => {
      // Check for duplicate
      const isDuplicate = await this.checkDuplicate(tx, paymentData);
      if (isDuplicate) {
        throw new Error('Duplicate payment detected');
      }

      // Create payment record
      const payment = await tx.payment.create({
        data: {
          organizationId: paymentData.organizationId,
          tenantId: paymentData.tenantId,
          amount: paymentData.amount,
          paymentMethod: paymentData.paymentMethod,
          provider: paymentData.provider,
          providerTransactionId: paymentData.providerTransactionId,
          status: 'PENDING',
        },
      });

      // Lock tenant record for update
      const tenant = await tx.tenant.findUnique({
        where: { id: paymentData.tenantId },
        select: { balance: true, version: true },
      });

      if (!tenant) {
        throw new Error('Tenant not found');
      }

      // Calculate new balance
      const newBalance = tenant.balance.minus(paymentData.amount);

      if (newBalance.isNegative()) {
        throw new Error('Insufficient balance for refund');
      }

      // Update tenant balance with optimistic locking
      const updatedTenant = await tx.tenant.update({
        where: {
          id: paymentData.tenantId,
          version: tenant.version,
        },
        data: {
          balance: newBalance,
          version: { increment: 1 },
        },
      });

      // Generate receipt
      const receipt = await tx.receipt.create({
        data: {
          paymentId: payment.id,
          organizationId: paymentData.organizationId,
          tenantId: paymentData.tenantId,
          amount: paymentData.amount,
          receiptNumber: await this.generateReceiptNumber(tx),
        },
      });

      // Update payment status
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          processedAt: new Date(),
          verifiedAt: new Date(),
        },
      });

      return payment;
    });
  }
}
```

### 6.2 Balance Calculation

```typescript
// payments/balance.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class BalanceService {
  constructor(private prisma: PrismaService) {}

  async calculateTenantBalance(tenantId: string): Promise<{ balance: number; breakdown: any }> {
    // Get all invoices
    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId },
      select: { totalAmount: true, paidAmount: true },
    });

    // Get all payments
    const payments = await this.prisma.payment.findMany({
      where: { tenantId, status: 'COMPLETED' },
      select: { amount: true },
    });

    // Calculate totals
    const totalInvoices = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalPaid = payments.reduce((sum, pay) => sum + pay.amount, 0);

    const balance = totalInvoices - totalPaid;

    return {
      balance,
      breakdown: {
        totalInvoices,
        totalPaid,
        outstandingInvoices: invoices.filter(inv => inv.paidAmount < inv.totalAmount).length,
      },
    };
  }
}
```

---

## 7. Payment Security

### 7.1 Callback Verification

```typescript
// payments/callback-verification.service.ts
import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class CallbackVerificationService {
  verifyMpesaCallback(callback: any, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.MPESA_CALLBACK_SECRET)
      .update(JSON.stringify(callback))
      .digest('base64');

    return signature === expectedSignature;
  }

  verifyMtnCallback(callback: any, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.MTN_CALLBACK_SECRET)
      .update(JSON.stringify(callback))
      .digest('base64');

    return signature === expectedSignature;
  }
}
```

### 7.2 Fraud Detection

```typescript
// payments/fraud-detection.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class FraudDetectionService {
  async checkPaymentRisk(payment: PaymentDto): Promise<{ risk: 'LOW' | 'MEDIUM' | 'HIGH'; reasons: string[] }> {
    const reasons: string[] = [];

    // Check payment velocity
    const recentPayments = await this.getRecentPayments(payment.tenantId, 24);
    if (recentPayments.length > 10) {
      reasons.push('High payment velocity');
    }

    // Check amount threshold
    if (payment.amount > 100000) {
      reasons.push('High amount threshold');
    }

    // Check IP reputation
    const ipReputation = await this.checkIpReputation(payment.ipAddress);
    if (ipReputation.score < 50) {
      reasons.push('Suspicious IP address');
    }

    // Determine risk level
    let risk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
    if (reasons.length >= 2) {
      risk = 'HIGH';
    } else if (reasons.length === 1) {
      risk = 'MEDIUM';
    }

    return { risk, reasons };
  }
}
```

---

## 8. Error Handling & Retry Logic

### 8.1 Retry Strategy

```typescript
// payments/retry.service.ts
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class PaymentRetryService {
  constructor(private paymentQueue: Queue) {}

  async scheduleRetry(paymentId: string, attempt: number): Promise<void> {
    const delay = this.calculateRetryDelay(attempt);

    await this.paymentQueue.add(
      'process-payment',
      { paymentId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay,
        },
        delay,
      },
    );
  }

  private calculateRetryDelay(attempt: number): number {
    // Exponential backoff: 1min, 5min, 15min
    const delays = [60000, 300000, 900000];
    return delays[Math.min(attempt, delays.length - 1)];
  }
}
```

---

## 9. Conclusion

This payment architecture provides a robust, secure, and flexible payment processing system for the Rental Property Management SaaS Platform. The design ensures:

- **Reliability:** Queue-based processing with retry logic
- **Security:** Callback verification and fraud detection
- **Integrity:** Transaction-based processing with duplicate prevention
- **Flexibility:** Support for multiple payment providers
- **Auditability:** Complete payment history and reconciliation

The architecture is designed to handle millions of transactions while maintaining financial integrity and security.

---

## Approval

**Payment Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
