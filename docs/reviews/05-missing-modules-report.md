# Missing Modules Report
**Date:** June 25, 2026
**Reviewer:** Principal Engineer
**Backend Version:** 1.0.0

## Executive Summary

The backend implementation has **6 core modules completed** but **8 critical modules remain unimplemented**. The missing modules are essential for the full rental property management functionality. Additionally, several supporting modules and features are missing.

## Module Completion Status

### Completed Modules (6/14)

| Module | Status | Completeness | Notes |
|--------|--------|--------------|-------|
| Authentication | ✅ COMPLETE | 100% | JWT, refresh tokens, password reset |
| Users | ✅ COMPLETE | 100% | CRUD, RBAC integration |
| Organizations | ✅ COMPLETE | 100% | CRUD, subscription support |
| Properties | ✅ COMPLETE | 100% | CRUD, buildings, occupancy stats |
| Units | ✅ COMPLETE | 100% | CRUD, property association |
| Tenants | ✅ COMPLETE | 100% | CRUD, KYC support |

### Missing Core Modules (8/14)

| Module | Priority | Complexity | Dependencies | Estimated Time |
|--------|----------|------------|--------------|----------------|
| Leases | CRITICAL | HIGH | Units, Tenants, Properties | 16-24 hours |
| Invoices | CRITICAL | HIGH | Leases, Tenants | 12-16 hours |
| Payments | CRITICAL | HIGH | Invoices, Tenants | 16-24 hours |
| Receipts | HIGH | MEDIUM | Payments | 8-12 hours |
| Expenses | MEDIUM | MEDIUM | Properties, Organizations | 8-12 hours |
| Maintenance Requests | MEDIUM | MEDIUM | Properties, Units | 12-16 hours |
| Notifications | HIGH | HIGH | All modules | 16-24 hours |
| Documents | MEDIUM | MEDIUM | All entities | 12-16 hours |

### Missing Supporting Modules

| Module | Priority | Complexity | Dependencies | Estimated Time |
|--------|----------|------------|--------------|----------------|
| M-Pesa Integration | CRITICAL | HIGH | Payments | 24-32 hours |
| Email Service | HIGH | MEDIUM | Notifications | 8-12 hours |
| SMS Service | HIGH | MEDIUM | Notifications | 8-12 hours |
| Reports/Analytics | MEDIUM | HIGH | All modules | 24-32 hours |
| Dashboard | MEDIUM | MEDIUM | All modules | 16-24 hours |

---

## Detailed Module Analysis

### 1. Leases Module - CRITICAL

**Status:** NOT IMPLEMENTED

**Purpose:** Manage rental agreements between tenants and units

**Required Features:**
- Lease CRUD operations
- Lease status management (DRAFT, ACTIVE, EXPIRED, TERMINATED)
- Lease term management (start date, end date)
- Rent amount and payment schedule
- Lease renewal functionality
- Lease termination workflow
- Deposit management
- Lease document generation
- Lease approval workflow

**Database Schema (Already Defined):**
```prisma
model Lease {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  tenantId          String
  tenant            Tenant @relation(fields: [tenantId], references: [id])
  unitId            String
  unit              Unit @relation(fields: [unitId], references: [id])
  leaseNumber       String
  startDate         DateTime
  endDate           DateTime
  rentAmount        Float
  rentCurrency      String    @default("KES")
  paymentFrequency  PaymentFrequency @default(MONTHLY)
  depositAmount     Float?
  depositPaid       Boolean   @default(false)
  status            LeaseStatus @default(DRAFT)
  terms             Json?
  documents         Json?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/leases/leases.module.ts`
- `src/modules/leases/leases.controller.ts`
- `src/modules/leases/leases.service.ts`
- `src/modules/leases/dto/create-lease.dto.ts`
- `src/modules/leases/dto/update-lease.dto.ts`
- `src/modules/leases/dto/lease-filter.dto.ts`
- `test/unit/modules/leases/leases.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/leases` - Create lease
- `GET /api/v1/leases` - List leases
- `GET /api/v1/leases/:id` - Get lease
- `PUT /api/v1/leases/:id` - Update lease
- `DELETE /api/v1/leases/:id` - Delete lease
- `POST /api/v1/leases/:id/renew` - Renew lease
- `POST /api/v1/leases/:id/terminate` - Terminate lease
- `GET /api/v1/leases/:id/documents` - Get lease documents

**Estimated Implementation Time:** 16-24 hours

---

### 2. Invoices Module - CRITICAL

**Status:** NOT IMPLEMENTED

**Purpose:** Generate and manage rental invoices

**Required Features:**
- Invoice CRUD operations
- Automatic invoice generation from leases
- Invoice status management (DRAFT, SENT, PAID, OVERDUE, VOID)
- Invoice line items
- Tax calculation
- Discount application
- Invoice PDF generation
- Invoice email delivery
- Payment application to invoices
- Credit note management

**Database Schema (Already Defined):**
```prisma
model Invoice {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  leaseId           String
  lease             Lease @relation(fields: [leaseId], references: [id])
  invoiceNumber     String
  issueDate         DateTime
  dueDate           DateTime
  amount            Float
  currency          String    @default("KES")
  taxAmount         Float     @default(0)
  discountAmount    Float     @default(0)
  totalAmount       Float
  status            InvoiceStatus @default(DRAFT)
  lineItems         Json?
  notes             String?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/invoices/invoices.module.ts`
- `src/modules/invoices/invoices.controller.ts`
- `src/modules/invoices/invoices.service.ts`
- `src/modules/invoices/dto/create-invoice.dto.ts`
- `src/modules/invoices/dto/update-invoice.dto.ts`
- `src/modules/invoices/dto/invoice-filter.dto.ts`
- `test/unit/modules/invoices/invoices.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/invoices` - Create invoice
- `GET /api/v1/invoices` - List invoices
- `GET /api/v1/invoices/:id` - Get invoice
- `PUT /api/v1/invoices/:id` - Update invoice
- `DELETE /api/v1/invoices/:id` - Delete invoice
- `POST /api/v1/invoices/:id/send` - Send invoice
- `GET /api/v1/invoices/:id/pdf` - Generate PDF
- `GET /api/v1/invoices/overdue` - Get overdue invoices

**Estimated Implementation Time:** 12-16 hours

---

### 3. Payments Module - CRITICAL

**Status:** NOT IMPLEMENTED

**Purpose:** Process and track rental payments

**Required Features:**
- Payment CRUD operations
- Payment method support (M-Pesa, Card, Cash, Bank Transfer)
- Payment status management (PENDING, COMPLETED, FAILED, REFUNDED)
- Payment reconciliation
- Payment receipt generation
- Payment refund processing
- Payment history tracking
- M-Pesa integration
- Payment webhook handling
- Payment dispute management

**Database Schema (Already Defined):**
```prisma
model Payment {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  tenantId          String
  tenant            Tenant @relation(fields: [tenantId], references: [id])
  invoiceId         String?
  invoice           Invoice? @relation(fields: [invoiceId], references: [id])
  paymentNumber     String
  amount            Float
  currency          String    @default("KES")
  method            PaymentMethod
  provider          String?
  providerReference String?
  status            PaymentStatus @default(PENDING)
  paidAt            DateTime?
  receiptNumber     String?
  notes             String?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/payments/payments.module.ts`
- `src/modules/payments/payments.controller.ts`
- `src/modules/payments/payments.service.ts`
- `src/modules/payments/dto/create-payment.dto.ts`
- `src/modules/payments/dto/update-payment.dto.ts`
- `src/modules/payments/dto/payment-filter.dto.ts`
- `src/modules/payments/providers/mpesa.service.ts`
- `test/unit/modules/payments/payments.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/payments` - Create payment
- `GET /api/v1/payments` - List payments
- `GET /api/v1/payments/:id` - Get payment
- `PUT /api/v1/payments/:id` - Update payment
- `DELETE /api/v1/payments/:id` - Delete payment
- `POST /api/v1/payments/mpesa/stk-push` - Initiate M-Pesa payment
- `POST /api/v1/payments/webhooks/mpesa` - M-Pesa webhook
- `GET /api/v1/payments/:id/receipt` - Generate receipt

**Estimated Implementation Time:** 16-24 hours

---

### 4. Receipts Module - HIGH

**Status:** NOT IMPLEMENTED

**Purpose:** Generate and manage payment receipts

**Required Features:**
- Receipt generation from payments
- Receipt PDF generation
- Receipt email delivery
- Receipt history
- Receipt reprint functionality

**Database Schema (Already Defined):**
```prisma
model Receipt {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  paymentId         String
  payment           Payment @relation(fields: [paymentId], references: [id])
  receiptNumber     String
  issuedAt          DateTime  @default(now())
  amount            Float
  currency          String    @default("KES")
  issuedBy          String
  notes             String?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/receipts/receipts.module.ts`
- `src/modules/receipts/receipts.controller.ts`
- `src/modules/receipts/receipts.service.ts`
- `src/modules/receipts/dto/create-receipt.dto.ts`
- `test/unit/modules/receipts/receipts.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/receipts` - Create receipt
- `GET /api/v1/receipts` - List receipts
- `GET /api/v1/receipts/:id` - Get receipt
- `GET /api/v1/receipts/:id/pdf` - Generate PDF
- `POST /api/v1/receipts/:id/email` - Email receipt

**Estimated Implementation Time:** 8-12 hours

---

### 5. Expenses Module - MEDIUM

**Status:** NOT IMPLEMENTED

**Purpose:** Track property-related expenses

**Required Features:**
- Expense CRUD operations
- Expense categories (maintenance, utilities, taxes, etc.)
- Expense approval workflow
- Expense attachment support
- Expense reporting
- Expense budget tracking

**Database Schema (Already Defined):**
```prisma
model Expense {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  propertyId        String?
  property          Property? @relation(fields: [propertyId], references: [id])
  category          String
  amount            Float
  currency          String    @default("KES")
  description       String
  date              DateTime
  status            ExpenseStatus @default(PENDING)
  approvedBy        String?
  approvedAt        DateTime?
  attachments       Json?
  notes             String?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/expenses/expenses.module.ts`
- `src/modules/expenses/expenses.controller.ts`
- `src/modules/expenses/expenses.service.ts`
- `src/modules/expenses/dto/create-expense.dto.ts`
- `src/modules/expenses/dto/update-expense.dto.ts`
- `test/unit/modules/expenses/expenses.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/expenses` - Create expense
- `GET /api/v1/expenses` - List expenses
- `GET /api/v1/expenses/:id` - Get expense
- `PUT /api/v1/expenses/:id` - Update expense
- `DELETE /api/v1/expenses/:id` - Delete expense
- `POST /api/v1/expenses/:id/approve` - Approve expense

**Estimated Implementation Time:** 8-12 hours

---

### 6. Maintenance Requests Module - MEDIUM

**Status:** NOT IMPLEMENTED

**Purpose:** Manage property maintenance requests

**Required Features:**
- Maintenance request CRUD operations
- Request status management (OPEN, IN_PROGRESS, COMPLETED, CANCELLED)
- Priority levels (LOW, MEDIUM, HIGH, URGENT)
- Assignment to maintenance staff
- Request tracking and updates
- Photo attachment support
- Completion verification
- Maintenance cost tracking

**Database Schema (Already Defined):**
```prisma
model MaintenanceRequest {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  propertyId        String
  property          Property @relation(fields: [propertyId], references: [id])
  unitId            String?
  unit              Unit? @relation(fields: [unitId], references: [id])
  tenantId          String?
  tenant            Tenant? @relation(fields: [tenantId], references: [id])
  title             String
  description       String
  priority          MaintenancePriority @default(MEDIUM)
  status            MaintenanceStatus @default(OPEN)
  assignedTo        String?
  completedAt       DateTime?
  cost              Float?
  photos            Json?
  notes             String?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/maintenance/maintenance.module.ts`
- `src/modules/maintenance/maintenance.controller.ts`
- `src/modules/maintenance/maintenance.service.ts`
- `src/modules/maintenance/dto/create-maintenance.dto.ts`
- `src/modules/maintenance/dto/update-maintenance.dto.ts`
- `test/unit/modules/maintenance/maintenance.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/maintenance` - Create request
- `GET /api/v1/maintenance` - List requests
- `GET /api/v1/maintenance/:id` - Get request
- `PUT /api/v1/maintenance/:id` - Update request
- `DELETE /api/v1/maintenance/:id` - Delete request
- `POST /api/v1/maintenance/:id/assign` - Assign request
- `POST /api/v1/maintenance/:id/complete` - Complete request

**Estimated Implementation Time:** 12-16 hours

---

### 7. Notifications Module - HIGH

**Status:** NOT IMPLEMENTED

**Purpose:** Send notifications to users and tenants

**Required Features:**
- Notification CRUD operations
- Notification types (EMAIL, SMS, PUSH, IN_APP)
- Notification templates
- Notification scheduling
- Notification delivery tracking
- Notification preferences
- Bulk notifications
- Notification history

**Database Schema (Already Defined):**
```prisma
model Notification {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  userId            String?
  user              User? @relation(fields: [userId], references: [id])
  tenantId          String?
  tenant            Tenant? @relation(fields: [tenantId], references: [id])
  type              NotificationType
  channel           NotificationChannel
  subject           String
  message           String
  status            NotificationStatus @default(PENDING)
  sentAt            DateTime?
  readAt            DateTime?
  error             String?
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/notifications/notifications.module.ts`
- `src/modules/notifications/notifications.controller.ts`
- `src/modules/notifications/notifications.service.ts`
- `src/modules/notifications/services/email.service.ts`
- `src/modules/notifications/services/sms.service.ts`
- `src/modules/notifications/dto/create-notification.dto.ts`
- `test/unit/modules/notifications/notifications.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/notifications` - Create notification
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/:id` - Get notification
- `PUT /api/v1/notifications/:id/read` - Mark as read
- `POST /api/v1/notifications/bulk` - Send bulk notifications
- `GET /api/v1/notifications/preferences` - Get preferences
- `PUT /api/v1/notifications/preferences` - Update preferences

**Estimated Implementation Time:** 16-24 hours

---

### 8. Documents Module - MEDIUM

**Status:** NOT IMPLEMENTED

**Purpose:** Manage document storage and retrieval

**Required Features:**
- Document upload (PDF, images, etc.)
- Document CRUD operations
- Document entity association (Property, Unit, Tenant, Lease, etc.)
- Document versioning
- Document access control
- Document expiration
- Document sharing
- Document preview

**Database Schema (Already Defined):**
```prisma
model Document {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  entityType        DocumentEntityType
  entityId          String
  fileName          String
  fileType          String
  fileSize          Int
  filePath          String
  uploadedBy        String
  expiresAt         DateTime?
  isPublic          Boolean   @default(false)
  metadata          Json?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}
```

**Required Files:**
- `src/modules/documents/documents.module.ts`
- `src/modules/documents/documents.controller.ts`
- `src/modules/documents/documents.service.ts`
- `src/modules/documents/dto/upload-document.dto.ts`
- `src/modules/documents/dto/update-document.dto.ts`
- `test/unit/modules/documents/documents.service.spec.ts`

**API Endpoints:**
- `POST /api/v1/documents/upload` - Upload document
- `GET /api/v1/documents` - List documents
- `GET /api/v1/documents/:id` - Get document
- `GET /api/v1/documents/:id/download` - Download document
- `DELETE /api/v1/documents/:id` - Delete document
- `GET /api/v1/documents/:id/preview` - Preview document

**Estimated Implementation Time:** 12-16 hours

---

### 9. M-Pesa Integration - CRITICAL

**Status:** NOT IMPLEMENTED

**Purpose:** Integrate M-Pesa payment gateway

**Required Features:**
- STK Push payment initiation
- Payment status query
- Payment reversal
- B2C payments (disbursements)
- C2B payments (receive money)
- Account balance query
- Transaction status callback handling
- Webhook signature verification
- Payment reconciliation

**Required Files:**
- `src/modules/payments/providers/mpesa.service.ts`
- `src/modules/payments/providers/mpesa.dto.ts`
- `src/modules/payments/providers/mpesa.controller.ts`

**Estimated Implementation Time:** 24-32 hours

---

### 10. Email Service - HIGH

**Status:** PARTIALLY IMPLEMENTED

**Current State:** Email service referenced but not implemented

**Required Features:**
- Email template system
- SMTP configuration
- Email queue processing
- Email delivery tracking
- Email bounce handling
- Email analytics

**Required Files:**
- `src/modules/notifications/services/email.service.ts`
- `src/modules/notifications/templates/`

**Estimated Implementation Time:** 8-12 hours

---

### 11. SMS Service - HIGH

**Status:** NOT IMPLEMENTED

**Purpose:** Send SMS notifications via Africa's Talking

**Required Features:**
- SMS sending
- SMS template system
- SMS delivery tracking
- SMS queue processing
- SMS analytics

**Required Files:**
- `src/modules/notifications/services/sms.service.ts`
- `src/modules/notifications/providers/africastalking.service.ts`

**Estimated Implementation Time:** 8-12 hours

---

### 12. Reports/Analytics - MEDIUM

**Status:** NOT IMPLEMENTED

**Purpose:** Generate business reports and analytics

**Required Features:**
- Occupancy reports
- Revenue reports
- Payment reports
- Expense reports
- Tenant reports
- Maintenance reports
- Custom report builder
- Report scheduling
- Report export (PDF, Excel)

**Estimated Implementation Time:** 24-32 hours

---

### 13. Dashboard - MEDIUM

**Status:** NOT IMPLEMENTED

**Purpose:** Provide overview metrics and KPIs

**Required Features:**
- Revenue metrics
- Occupancy metrics
- Payment metrics
- Maintenance metrics
- Tenant metrics
- Real-time dashboards
- Customizable widgets

**Estimated Implementation Time:** 16-24 hours

---

## Implementation Priority Order

### Phase 1: Core Business Logic (Critical Path)
1. Leases - 16-24 hours
2. Invoices - 12-16 hours
3. Payments - 16-24 hours
4. Receipts - 8-12 hours

**Total Phase 1:** 52-76 hours

### Phase 2: Payment Integration
5. M-Pesa Integration - 24-32 hours

**Total Phase 2:** 24-32 hours

### Phase 3: Communication
6. Notifications - 16-24 hours
7. Email Service - 8-12 hours
8. SMS Service - 8-12 hours

**Total Phase 3:** 32-48 hours

### Phase 4: Property Management
9. Maintenance Requests - 12-16 hours
10. Documents - 12-16 hours
11. Expenses - 8-12 hours

**Total Phase 4:** 32-44 hours

### Phase 5: Reporting & Analytics
12. Reports/Analytics - 24-32 hours
13. Dashboard - 16-24 hours

**Total Phase 5:** 40-56 hours

---

## Total Estimated Implementation Time

**Minimum:** 180 hours (22.5 working days)
**Maximum:** 256 hours (32 working days)

**Recommended Timeline:** 6-8 weeks with 2 developers

---

## Dependencies

### Module Dependency Graph

```
Authentication → Users → Organizations
                            ↓
Properties → Units → Leases → Invoices → Payments → Receipts
                            ↓
Tenants ──────────────→ Maintenance Requests
                            ↓
                      Notifications → Email/SMS Services
                            ↓
                      Documents
                            ↓
                      Expenses
                            ↓
                      Reports/Analytics
```

### External Dependencies

- **M-Pesa:** Requires Safaricom developer account and API credentials
- **Email:** Requires SMTP server (Gmail, SendGrid, AWS SES)
- **SMS:** Requires Africa's Talking account
- **File Storage:** Requires S3 or similar for document storage
- **PDF Generation:** Requires PDF library (pdfkit, puppeteer)

---

## Recommendations

### Immediate Actions

1. **Fix Prisma Client Generation** - Must be completed before any new modules
2. **Implement Leases Module** - Core business logic
3. **Implement Invoices Module** - Required for payments
4. **Implement Payments Module** - Required for revenue collection

### Short-term Actions (Next Sprint)

5. **Implement Receipts Module** - Payment completion
6. **Implement M-Pesa Integration** - Payment processing
7. **Implement Notifications Module** - Communication
8. **Implement Email/SMS Services** - Notification delivery

### Long-term Actions (Following Sprints)

9. **Implement Maintenance Requests** - Property management
10. **Implement Documents Module** - Document management
11. **Implement Expenses Module** - Expense tracking
12. **Implement Reports/Analytics** - Business intelligence
13. **Implement Dashboard** - User experience

---

## Conclusion

**8 critical modules remain unimplemented** with an estimated 180-256 hours of work remaining. The Leases, Invoices, and Payments modules are on the critical path and should be implemented first. M-Pesa integration is essential for the East African market and should be prioritized.

**Recommendation:** Fix the Prisma client generation issue first, then implement the core business modules (Leases, Invoices, Payments) before proceeding with supporting modules.

**Estimated Time to Complete All Missing Modules:** 180-256 hours (6-8 weeks)
