# Notification Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** NOTIF-ARCH-001

---

## 1. Notification Architecture Overview

### 1.1 Notification Goals

- **Reliability:** 99% delivery rate for critical notifications
- **Multi-Channel:** Support SMS, Email, WhatsApp, Push
- **Asynchronous:** Non-blocking notification processing
- **Scalability:** Handle millions of notifications
- **Personalization:** User-specific preferences
- **Scheduling:** Support scheduled notifications

### 1.2 Supported Channels

**SMS:**
- Africa's Talking
- Twilio
- Local SMS gateways

**Email:**
- SendGrid
- AWS SES
- Mailgun

**WhatsApp:**
- Meta WhatsApp Business API

**Push Notifications:**
- Firebase Cloud Messaging (FCM)
- Apple Push Notification Service (APNs)

**In-App:**
- WebSocket-based real-time notifications

---

## 2. Notification Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           EVENT SOURCES                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  Payment     │  │  Invoice     │  │  Lease       │  │  Maintenance │   │
│  │  Events      │  │  Events      │  │  Events      │  │  Events      │   │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘   │
│         │                 │                 │                 │             │
└─────────┼─────────────────┼─────────────────┼─────────────────┼─────────────┘
          │                 │                 │                 │
          └─────────────────┴─────────────────┴─────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        NOTIFICATION SERVICE                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  Notification Controller  |  Notification Service  |  Template Engine│   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        MESSAGE QUEUE (BullMQ)                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Notification Queue                                   │   │
│  │  - SMS Queue  - Email Queue  - WhatsApp Queue  - Push Queue          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
          ▼                 ▼                 ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  SMS Worker     │ │  Email Worker   │ │  WhatsApp Worker│
└─────────────────┘ └─────────────────┘ └─────────────────┘
          │                 │                 │
          └─────────────────┼─────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      EXTERNAL PROVIDERS                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  SMS Gateway │  │  Email       │  │  WhatsApp    │  │  FCM/APNs    │   │
│  │  (Africa's   │  │  Service     │  │  Business    │  │  (Push)      │   │
│  │   Talking)   │  │  (SendGrid)  │  │   API        │  │              │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           RECIPIENTS                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                    │
│  │  Tenant      │  │  Landlord    │  │  Property    │                    │
│  │  Mobile App  │  │  Web App     │  │  Manager     │                    │
│  └──────────────┘  └──────────────┘  └──────────────┘                    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Notification Types

### 3.1 Rent Reminders

**Schedule:**
- 7 days before due date
- 3 days before due date
- On due date
- 3 days overdue
- 7 days overdue
- 14 days overdue

**Channels:** SMS, Email, Push, In-App

### 3.2 Payment Confirmations

**Trigger:** Successful payment

**Channels:** SMS, Email, Push, In-App

### 3.3 Maintenance Updates

**Trigger:** Maintenance request status change

**Channels:** SMS, Email, Push, In-App

### 3.4 Lease Expiry Alerts

**Schedule:**
- 30 days before expiry
- 14 days before expiry
- 7 days before expiry
- On expiry date

**Channels:** SMS, Email, Push, In-App

### 3.5 Property Notices

**Trigger:** Landlord posts notice

**Channels:** SMS, Email, Push, In-App

---

## 4. Notification Service Implementation

### 4.1 Notification Service

```typescript
// notifications/notification.service.ts
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class NotificationService {
  constructor(
    @InjectQueue('notifications') private notificationQueue: Queue,
    private prisma: PrismaService,
  ) {}

  async enqueue(data: NotificationJobData): Promise<void> {
    // Get user preferences
    const preferences = await this.getUserPreferences(data.recipientId, data.recipientType);

    // Determine channels based on preferences
    const channels = this.determineChannels(data.type, preferences);

    // Create notification record
    const notification = await this.prisma.notification.create({
      data: {
        organizationId: data.organizationId,
        type: data.type,
        recipientId: data.recipientId,
        recipientType: data.recipientType,
        channels,
        subject: data.subject,
        message: data.message,
        data: data.data,
        scheduledFor: data.scheduledFor,
      },
    });

    // Enqueue notification job
    await this.notificationQueue.add(
      'send-notification',
      {
        notificationId: notification.id,
        channels,
        recipient: data.recipient,
        organizationId: data.organizationId,
      },
      {
        delay: data.scheduledFor ? data.scheduledFor.getTime() - Date.now() : 0,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 60000,
        },
      },
    );
  }

  private determineChannels(type: NotificationType, preferences: UserPreferences): string[] {
    const defaultChannels = ['IN_APP'];
    
    switch (type) {
      case 'RENT_REMINDER':
        return preferences.rentReminderChannels || defaultChannels;
      case 'PAYMENT_CONFIRMATION':
        return preferences.paymentConfirmationChannels || ['SMS', 'EMAIL'];
      case 'MAINTENANCE_UPDATE':
        return preferences.maintenanceUpdateChannels || defaultChannels;
      case 'LEASE_EXPIRY':
        return preferences.leaseExpiryChannels || ['SMS', 'EMAIL'];
      default:
        return defaultChannels;
    }
  }

  private async getUserPreferences(recipientId: string, recipientType: string): Promise<UserPreferences> {
    // Fetch user preferences from database
    // This should be cached
    return {
      rentReminderChannels: ['SMS', 'EMAIL', 'PUSH'],
      paymentConfirmationChannels: ['SMS', 'EMAIL'],
      maintenanceUpdateChannels: ['PUSH', 'IN_APP'],
      leaseExpiryChannels: ['SMS', 'EMAIL'],
    };
  }
}
```

### 4.2 Notification Worker

```typescript
// notifications/notification.worker.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('notifications')
export class NotificationWorker {
  private readonly logger = new Logger(NotificationWorker.name);

  @Process('send-notification')
  async sendNotification(job: Job<NotificationJobData>) {
    const { notificationId, channels, recipient, organizationId } = job.data;

    const results = [];

    // Send via each channel
    for (const channel of channels) {
      try {
        let result;

        switch (channel) {
          case 'SMS':
            result = await this.smsService.send(recipient.phone, job.data.message);
            break;
          case 'EMAIL':
            result = await this.emailService.send(recipient.email, job.data.subject, job.data.message);
            break;
          case 'WHATSAPP':
            result = await this.whatsappService.send(recipient.phone, job.data.message);
            break;
          case 'PUSH':
            result = await this.pushService.send(recipient.deviceToken, job.data);
            break;
          case 'IN_APP':
            result = await this.inAppService.send(recipient.userId, job.data);
            break;
        }

        results.push({ channel, success: true, result });
      } catch (error) {
        this.logger.error(`Failed to send ${channel} notification: ${error.message}`);
        results.push({ channel, success: false, error: error.message });
      }
    }

    // Update notification record
    await this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: results.every(r => r.success) ? 'DELIVERED' : 'PARTIALLY_DELIVERED',
        deliveryResults: results,
        sentAt: new Date(),
      },
    });

    return results;
  }
}
```

---

## 5. Channel Implementations

### 5.1 SMS Service

```typescript
// notifications/channels/sms.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class SmsService {
  private apiKey = process.env.AFRICASTALKING_API_KEY;
  private username = process.env.AFRICASTALKING_USERNAME;
  private baseUrl = 'https://api.africastalking.com/version1/messaging';

  async send(phone: string, message: string): Promise<{ messageId: string; status: string }> {
    const payload = {
      username: this.username,
      to: phone,
      message,
      from: process.env.SMS_SENDER_ID,
    };

    const response = await axios.post(this.baseUrl, payload, {
      auth: {
        username: this.username,
        password: this.apiKey,
      },
    });

    return {
      messageId: response.data.SMSMessageData.Recipients[0].messageId,
      status: response.data.SMSMessageData.Recipients[0].status,
    };
  }

  async getDeliveryStatus(messageId: string): Promise<string> {
    const response = await axios.get(`${this.baseUrl}/status`, {
      params: { username: this.username, messageId },
      auth: {
        username: this.username,
        password: this.apiKey,
      },
    });

    return response.data.SMSMessageData.Recipients[0].status;
  }
}
```

### 5.2 Email Service

```typescript
// notifications/channels/email.service.ts
import { Injectable } from '@nestjs/common';
import * as SendGrid from '@sendgrid/mail';

@Injectable()
export class EmailService {
  private sendGrid: SendGrid.MailService;

  constructor() {
    this.sendGrid = SendGrid;
    this.sendGrid.setApiKey(process.env.SENDGRID_API_KEY);
  }

  async send(to: string, subject: string, html: string, text?: string): Promise<{ messageId: string }> {
    const msg = {
      to,
      from: process.env.EMAIL_FROM,
      subject,
      text,
      html,
    };

    const response = await this.sendGrid.send(msg);

    return { messageId: response[0].headers['x-message-id'] };
  }

  async sendTemplate(to: string, templateId: string, dynamicData: any): Promise<{ messageId: string }> {
    const msg = {
      to,
      from: process.env.EMAIL_FROM,
      templateId,
      dynamicTemplateData: dynamicData,
    };

    const response = await this.sendGrid.send(msg);

    return { messageId: response[0].headers['x-message-id'] };
  }
}
```

### 5.3 WhatsApp Service

```typescript
// notifications/channels/whatsapp.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class WhatsAppService {
  private accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  private phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  private baseUrl = `https://graph.facebook.com/v18.0/${this.phoneNumberId}/messages`;

  async send(phone: string, message: string): Promise<{ messageId: string }> {
    const payload = {
      messaging_product: 'whatsapp',
      to: phone,
      type: 'text',
      text: { body: message },
    };

    const response = await axios.post(this.baseUrl, payload, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return { messageId: response.data.messages[0].id };
  }

  async sendTemplate(phone: string, templateName: string, parameters: any[]): Promise<{ messageId: string }> {
    const payload = {
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: parameters.map(p => ({ type: 'text', text: p })),
          },
        ],
      },
    };

    const response = await axios.post(this.baseUrl, payload, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return { messageId: response.data.messages[0].id };
  }
}
```

### 5.4 Push Notification Service

```typescript
// notifications/channels/push.service.ts
import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';

@Injectable()
export class PushService {
  private fcm: admin.messaging.Messaging;

  constructor() {
    const serviceAccount = require(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    this.fcm = admin.messaging();
  }

  async send(deviceToken: string, data: any): Promise<{ messageId: string }> {
    const message: admin.messaging.Message = {
      token: deviceToken,
      notification: {
        title: data.title,
        body: data.body,
      },
      data: data.data,
    };

    const response = await this.fcm.send(message);

    return { messageId: response };
  }

  async sendMulticast(tokens: string[], data: any): Promise<{ successCount: number; failureCount: number }> {
    const message: admin.messaging.MulticastMessage = {
      tokens,
      notification: {
        title: data.title,
        body: data.body,
      },
      data: data.data,
    };

    const response = await this.fcm.sendMulticast(message);

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  }
}
```

### 5.5 In-App Notification Service

```typescript
// notifications/channels/in-app.service.ts
import { Injectable } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class InAppService {
  constructor(private notificationsGateway: NotificationsGateway) {}

  async send(userId: string, data: any): Promise<void> {
    this.notificationsGateway.sendToUser(userId, {
      type: data.type,
      title: data.title,
      body: data.body,
      data: data.data,
      timestamp: new Date(),
    });
  }
}
```

---

## 6. Template System

### 6.1 Template Engine

```typescript
// notifications/template.service.ts
import { Injectable } from '@nestjs/common';
import * as Handlebars from 'handlebars';

@Injectable()
export class TemplateService {
  private templates: Map<string, HandlebarsTemplateDelegate> = new Map();

  constructor() {
    this.loadTemplates();
  }

  private loadTemplates() {
    // Load templates from database or files
    const rentReminderTemplate = Handlebars.compile(`
      Dear {{tenantName}},

      This is a reminder that your rent of {{amount}} {{currency}} is due on {{dueDate}}.

      Please ensure payment is made on time to avoid late fees.

      Regards,
      {{organizationName}}
    `);

    this.templates.set('RENT_REMINDER', rentReminderTemplate);
  }

  render(templateName: string, data: any): string {
    const template = this.templates.get(templateName);
    if (!template) {
      throw new Error(`Template not found: ${templateName}`);
    }
    return template(data);
  }
}
```

---

## 7. Scheduled Notifications

### 7.1 Cron Jobs

```typescript
// notifications/scheduler.service.ts
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class NotificationSchedulerService {
  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async sendRentReminders() {
    // Get invoices due in 7 days
    const invoicesDueIn7Days = await this.prisma.invoice.findMany({
      where: {
        dueDate: {
          gte: new Date(),
          lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
        status: 'PENDING',
      },
      include: { tenant: true },
    });

    for (const invoice of invoicesDueIn7Days) {
      await this.notificationService.enqueue({
        type: 'RENT_REMINDER',
        organizationId: invoice.organizationId,
        recipientId: invoice.tenantId,
        recipientType: 'TENANT',
        subject: 'Rent Payment Reminder',
        message: this.templateService.render('RENT_REMINDER', {
          tenantName: invoice.tenant.firstName,
          amount: invoice.totalAmount,
          currency: invoice.currency,
          dueDate: invoice.dueDate,
          organizationName: invoice.organization.name,
        }),
        data: { invoiceId: invoice.id },
      });
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async sendLeaseExpiryAlerts() {
    // Get leases expiring in 30 days
    const leasesExpiring = await this.prisma.lease.findMany({
      where: {
        endDate: {
          gte: new Date(),
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
        status: 'ACTIVE',
      },
      include: { tenant: true },
    });

    for (const lease of leasesExpiring) {
      await this.notificationService.enqueue({
        type: 'LEASE_EXPIRY',
        organizationId: lease.organizationId,
        recipientId: lease.tenantId,
        recipientType: 'TENANT',
        subject: 'Lease Expiry Notice',
        message: `Your lease expires on ${lease.endDate}. Please contact your landlord for renewal.`,
        data: { leaseId: lease.id },
      });
    }
  }
}
```

---

## 8. User Preferences

### 8.1 Preference Management

```typescript
// notifications/preferences.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class NotificationPreferencesService {
  constructor(private prisma: PrismaService) {}

  async getPreferences(userId: string): Promise<NotificationPreferences> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });

    return user?.preferences || this.getDefaultPreferences();
  }

  async updatePreferences(userId: string, preferences: Partial<NotificationPreferences>): Promise<void> {
    const currentPreferences = await this.getPreferences(userId);
    const updatedPreferences = { ...currentPreferences, ...preferences };

    await this.prisma.user.update({
      where: { id: userId },
      data: { preferences: updatedPreferences },
    });
  }

  private getDefaultPreferences(): NotificationPreferences {
    return {
      rentReminderChannels: ['SMS', 'EMAIL', 'PUSH'],
      paymentConfirmationChannels: ['SMS', 'EMAIL'],
      maintenanceUpdateChannels: ['PUSH', 'IN_APP'],
      leaseExpiryChannels: ['SMS', 'EMAIL'],
      propertyNoticeChannels: ['EMAIL', 'IN_APP'],
      quietHours: { start: '22:00', end: '08:00' },
    };
  }
}
```

---

## 9. Delivery Tracking

### 9.1 Delivery Status

```typescript
// notifications/delivery.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DeliveryTrackingService {
  constructor(private prisma: PrismaService) {}

  async trackDelivery(notificationId: string, channel: string, status: string, metadata?: any): Promise<void> {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
      select: { deliveryResults: true },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    const deliveryResults = notification.deliveryResults || [];
    const existingResult = deliveryResults.find(r => r.channel === channel);

    if (existingResult) {
      existingResult.status = status;
      existingResult.metadata = metadata;
    } else {
      deliveryResults.push({ channel, status, metadata });
    }

    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { deliveryResults },
    });
  }

  async getDeliveryStatus(notificationId: string): Promise<any> {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
      select: { deliveryResults: true, status: true },
    });

    return {
      overallStatus: notification.status,
      channelStatus: notification.deliveryResults,
    };
  }
}
```

---

## 10. Rate Limiting

### 10.1 Per-Channel Rate Limiting

```typescript
// notifications/rate-limit.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

@Injectable()
export class NotificationRateLimitService {
  constructor(@InjectRedis() private redis: Redis) {}

  async checkRateLimit(channel: string, recipientId: string): Promise<{ allowed: boolean; remaining: number }> {
    const key = `rate_limit:${channel}:${recipientId}`;
    const limit = this.getLimit(channel);
    const window = 60; // 1 minute

    const current = await this.redis.incr(key);
    
    if (current === 1) {
      await this.redis.expire(key, window);
    }

    return {
      allowed: current <= limit,
      remaining: Math.max(0, limit - current),
    };
  }

  private getLimit(channel: string): number {
    const limits = {
      SMS: 10,
      EMAIL: 20,
      WHATSAPP: 10,
      PUSH: 50,
      IN_APP: 100,
    };
    return limits[channel] || 10;
  }
}
```

---

## 11. Conclusion

This notification architecture provides a robust, scalable, and flexible notification system for the Rental Property Management SaaS Platform. The design ensures:

- **Reliability:** Queue-based processing with retry logic
- **Multi-Channel:** Support for SMS, Email, WhatsApp, Push, and In-App
- **Personalization:** User-specific preferences and templates
- **Scalability:** Asynchronous processing with BullMQ
- **Tracking:** Complete delivery tracking and status updates

The architecture is designed to handle millions of notifications while maintaining high delivery rates and user satisfaction.

---

## Approval

**Notification Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
