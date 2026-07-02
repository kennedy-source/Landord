# Database Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** DB-ARCH-001

---

## 1. Database Overview

### 1.1 Database Technology

**Primary Database:** PostgreSQL 15+

**Rationale:**
- ACID compliance (critical for financial transactions)
- Row-Level Security (perfect for multi-tenancy)
- JSONB support (flexible schemas)
- Full-text search capabilities
- Geospatial queries (future location features)
- Strong reliability and consistency
- Excellent replication support
- Open source with active community

### 1.2 Multi-Tenancy Strategy

**Approach:** Shared Database, Shared Schema with Row-Level Security

**Implementation:**
- Every table includes `organization_id` column
- Row-Level Security (RLS) policies enforce tenant isolation
- Application-level validation as defense-in-depth
- Tenant context injected via middleware
- All queries automatically filtered by `organization_id`

**Benefits:**
- Cost-effective for SaaS
- Easier maintenance
- Good performance for 100K tenants
- Strong isolation via RLS
- Easier cross-tenant analytics

---

## 2. Complete Database Schema

### 2.1 Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
  previewFeatures = ["fullTextSearch", "fullTextIndex"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================
// ORGANIZATION & USER MANAGEMENT
// ============================================

model Organization {
  id                String    @id @default(cuid())
  name              String
  slug              String    @unique
  email             String    @unique
  phone             String?
  address           String?
  country           String
  logo              String?
  branding          Json?
  settings          Json      @default("{}")
  subscriptionId    String?
  subscription      Subscription? @relation(fields: [subscriptionId], references: [id])
  status            OrganizationStatus @default(ACTIVE)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  deletedAt         DateTime?

  // Relations
  users             User[]
  properties        Property[]
  tenants           Tenant[]
  leases            Lease[]
  invoices          Invoice[]
  payments          Payment[]
  receipts          Receipt[]
  expenses          Expense[]
  maintenanceRequests MaintenanceRequest[]
  notifications     Notification[]
  documents         Document[]
  auditLogs         AuditLog[]

  @@index([slug])
  @@index([email])
  @@index([country])
  @@index([status])
  @@index([subscriptionId])
  @@map("organizations")
}

enum OrganizationStatus {
  ACTIVE
  SUSPENDED
  TRIAL
  CANCELLED
}

model User {
  id                String    @id @default(cuid())
  email             String    @unique
  passwordHash      String
  firstName         String
  lastName          String
  phone             String?
  avatar            String?
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  role              UserRole
  permissions       Json      @default("[]")
  mfaEnabled        Boolean   @default(false)
  mfaSecret         String?
  lastLoginAt       DateTime?
  lastLoginIp       String?
  emailVerified     Boolean   @default(false)
  emailVerifiedAt   DateTime?
  status            UserStatus @default(ACTIVE)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  deletedAt         DateTime?

  // Relations
  refreshTokens     RefreshToken[]
  auditLogs         AuditLog[]

  @@unique([organizationId, email])
  @@index([organizationId])
  @@index([email])
  @@index([role])
  @@index([status])
  @@map("users")
}

enum UserRole {
  SUPER_ADMIN
  LANDLORD
  PROPERTY_MANAGER
  ACCOUNTANT
  CARETAKER
  TENANT
  SUPPORT_AGENT
}

enum UserStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
  PENDING_VERIFICATION
}

model RefreshToken {
  id                String    @id @default(cuid())
  token             String    @unique
  userId            String
  user              User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt         DateTime
  createdAt         DateTime  @default(now())
  revokedAt         DateTime?

  @@index([userId])
  @@index([token])
  @@index([expiresAt])
  @@map("refresh_tokens")
}

// ============================================
// ROLE & PERMISSION MANAGEMENT
// ============================================

model Role {
  id                String    @id @default(cuid())
  name              String    @unique
  description       String?
  permissions       Json      @default("[]")
  isSystem          Boolean   @default(false)
  organizationId    String?   // Null for system roles
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@unique([organizationId, name])
  @@index([organizationId])
  @@map("roles")
}

model Permission {
  id                String    @id @default(cuid())
  name              String    @unique
  description       String?
  resource          String
  action            String
  category          String
  createdAt         DateTime  @default(now())

  @@index([resource])
  @@index([category])
  @@map("permissions")
}

// ============================================
// PROPERTY MANAGEMENT
// ============================================

model Property {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  name              String
  slug              String
  address           String
  city              String
  country           String
  postalCode        String?
  type              PropertyType
  description       String?   @db.Text
  amenities         Json?     @default("[]")
  photos            Json?     @default("[]")
  totalUnits        Int       @default(0)
  occupiedUnits     Int       @default(0)
  status            PropertyStatus @default(ACTIVE)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  deletedAt         DateTime?

  // Relations
  buildings          Building[]
  units              Unit[]

  @@unique([organizationId, slug])
  @@index([organizationId])
  @@index([city])
  @@index([country])
  @@index([type])
  @@index([status])
  @@map("properties")
}

enum PropertyType {
  RESIDENTIAL
  COMMERCIAL
  MIXED_USE
  INDUSTRIAL
  LAND
}

enum PropertyStatus {
  ACTIVE
  INACTIVE
  UNDER_MAINTENANCE
  SOLD
}

model Building {
  id                String    @id @default(cuid())
  organizationId    String
  propertyId        String
  property          Property  @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  name              String
  floors            Int?
  totalUnits        Int       @default(0)
  yearBuilt         Int?
  description       String?   @db.Text
  photos            Json?     @default("[]")
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  // Relations
  units             Unit[]

  @@index([organizationId])
  @@index([propertyId])
  @@map("buildings")
}

model Unit {
  id                String    @id @default(cuid())
  organizationId    String
  propertyId        String
  property          Property  @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  buildingId        String?
  building          Building? @relation(fields: [buildingId], references: [id], onDelete: SetNull)
  unitNumber        String
  floor             Int?
  type              UnitType
  size              Float?    // in square meters
  bedrooms          Int?
  bathrooms         Int?
  rentAmount        Decimal   @db.Decimal(10, 2)
  currency          String    @default("KES")
  amenities         Json?     @default("[]")
  features          Json?     @default("[]")
  photos            Json?     @default("[]")
  status            UnitStatus @default(VACANT)
  currentTenantId   String?
  currentTenant     Tenant?   @relation("UnitTenant", fields: [currentTenantId], references: [id], onDelete: SetNull)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  // Relations
  leases            Lease[]
  maintenanceRequests MaintenanceRequest[]

  @@unique([propertyId, unitNumber])
  @@index([organizationId])
  @@index([propertyId])
  @@index([buildingId])
  @@index([status])
  @@index([currentTenantId])
  @@map("units")
}

enum UnitType {
  STUDIO
  ONE_BEDROOM
  TWO_BEDROOM
  THREE_BEDROOM
  FOUR_BEDROOM
  PENTHOUSE
  OFFICE
  RETAIL
  WAREHOUSE
  OTHER
}

enum UnitStatus {
  VACANT
  OCCUPIED
  RESERVED
  MAINTENANCE
  UNAVAILABLE
}

// ============================================
// TENANT MANAGEMENT
// ============================================

model Tenant {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  userId            String?   // If tenant has user account
  user              User?     @relation("TenantUser", fields: [userId], references: [id], onDelete: SetNull)
  firstName         String
  lastName          String
  email             String?
  phone             String
  idNumber          String?   // National ID
  idType            String?   // ID type (passport, national ID, etc.)
  idDocument        String?   // URL to ID document
  dateOfBirth       DateTime?
  occupation        String?
  employer          String?
  emergencyContactName String?
  emergencyContactPhone String?
  currentUnitId     String?
  currentUnit       Unit?     @relation("UnitTenant", fields: [currentUnitId], references: [id])
  balance           Decimal   @default(0) @db.Decimal(10, 2)
  currency          String    @default("KES")
  notes             String?   @db.Text
  status            TenantStatus @default(ACTIVE)
  moveInDate        DateTime?
  moveOutDate       DateTime?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  deletedAt         DateTime?

  // Relations
  leases            Lease[]
  invoices          Invoice[]
  payments          Payment[]
  maintenanceRequests MaintenanceRequest[]
  communications    Communication[]

  @@unique([organizationId, phone])
  @@index([organizationId])
  @@index([email])
  @@index([phone])
  @@index([currentUnitId])
  @@index([status])
  @@map("tenants")
}

enum TenantStatus {
  ACTIVE
  INACTIVE
  EVICTED
  MOVED_OUT
  PENDING
}

// ============================================
// LEASE MANAGEMENT
// ============================================

model Lease {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  leaseNumber       String    @unique
  tenantId          String
  tenant            Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  unitId            String
  unit              Unit      @relation(fields: [unitId], references: [id], onDelete: Cascade)
  startDate         DateTime
  endDate           DateTime
  rentAmount        Decimal   @db.Decimal(10, 2)
  currency          String    @default("KES")
  depositAmount     Decimal   @db.Decimal(10, 2)
  paymentFrequency  PaymentFrequency @default(MONTHLY)
  paymentDay        Int       @default(1) // Day of month rent is due
  lateFeePercentage Decimal?  @db.Decimal(5, 2)
  lateFeeGracePeriod Int?     // Days before late fee applies
  terms             String?   @db.Text
  documentUrl       String?
  documentSigned    Boolean   @default(false)
  documentSignedAt  DateTime?
  status            LeaseStatus @default(ACTIVE)
  autoRenew         Boolean   @default(false)
  renewalNoticeDays Int       @default(30)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  // Relations
  invoices          Invoice[]

  @@unique([organizationId, leaseNumber])
  @@index([organizationId])
  @@index([tenantId])
  @@index([unitId])
  @@index([startDate])
  @@index([endDate])
  @@index([status])
  @@map("leases")
}

enum PaymentFrequency {
  WEEKLY
  BI_WEEKLY
  MONTHLY
  QUARTERLY
  YEARLY
}

enum LeaseStatus {
  DRAFT
  ACTIVE
  EXPIRED
  TERMINATED
  RENEWED
}

// ============================================
// FINANCIAL MANAGEMENT
// ============================================

model Invoice {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  invoiceNumber     String    @unique
  leaseId           String?
  lease             Lease?    @relation(fields: [leaseId], references: [id], onDelete: SetNull)
  tenantId          String
  tenant            Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  type              InvoiceType
  description       String?
  items             Json      @default("[]") // Array of invoice items
  subtotal          Decimal   @default(0) @db.Decimal(10, 2)
  taxAmount         Decimal   @default(0) @db.Decimal(10, 2)
  discountAmount    Decimal   @default(0) @db.Decimal(10, 2)
  totalAmount       Decimal   @default(0) @db.Decimal(10, 2)
  currency          String    @default("KES")
  dueDate           DateTime
  issueDate         DateTime  @default(now())
  paidAmount        Decimal   @default(0) @db.Decimal(10, 2)
  balance           Decimal   @default(0) @db.Decimal(10, 2)
  status            InvoiceStatus @default(PENDING)
  lateFeeApplied    Boolean   @default(false)
  lateFeeAmount     Decimal?  @db.Decimal(10, 2)
  notes             String?   @db.Text
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  // Relations
  payments          Payment[]

  @@unique([organizationId, invoiceNumber])
  @@index([organizationId])
  @@index([leaseId])
  @@index([tenantId])
  @@index([dueDate])
  @@index([status])
  @@map("invoices")
}

enum InvoiceType {
  RENT
  LATE_FEE
  UTILITY
  MAINTENANCE
  OTHER
}

enum InvoiceStatus {
  DRAFT
  PENDING
  PARTIALLY_PAID
  PAID
  OVERDUE
  CANCELLED
  VOID
}

model Payment {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  paymentNumber     String    @unique
  invoiceId         String?
  invoice           Invoice?  @relation(fields: [invoiceId], references: [id], onDelete: SetNull)
  tenantId          String
  tenant            Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  amount            Decimal   @db.Decimal(10, 2)
  currency          String    @default("KES")
  paymentMethod     PaymentMethod
  provider          String?   // M-Pesa, Stripe, etc.
  providerTransactionId String?
  providerMetadata  Json?     @default("{}")
  referenceNumber   String?
  description       String?
  status            PaymentStatus @default(PENDING)
  processedAt       DateTime?
  verifiedAt        DateTime?
  failureReason     String?
  notes             String?   @db.Text
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  // Relations
  receipt           Receipt?

  @@unique([organizationId, paymentNumber])
  @@unique([provider, providerTransactionId])
  @@index([organizationId])
  @@index([invoiceId])
  @@index([tenantId])
  @@index([status])
  @@index([provider])
  @@index([createdAt])
  @@map("payments")
}

enum PaymentMethod {
  MPESA
  MOBILE_MONEY
  BANK_TRANSFER
  CARD
  CASH
  CHEQUE
  OTHER
}

enum PaymentStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  CANCELLED
  REFUNDED
}

model Receipt {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  receiptNumber     String    @unique
  paymentId         String    @unique
  payment           Payment   @relation(fields: [paymentId], references: [id], onDelete: Cascade)
  tenantId          String
  amount            Decimal   @db.Decimal(10, 2)
  currency          String    @default("KES")
  description       String?
  issuedBy          String?   // User ID
  issuedAt          DateTime  @default(now())
  documentUrl       String?
  notes             String?   @db.Text
  createdAt         DateTime  @default(now())

  @@unique([organizationId, receiptNumber])
  @@index([organizationId])
  @@index([paymentId])
  @@index([tenantId])
  @@index([issuedAt])
  @@map("receipts")
}

model Expense {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  expenseNumber     String    @unique
  propertyId        String?
  category          ExpenseCategory
  subcategory       String?
  description       String
  amount            Decimal   @db.Decimal(10, 2)
  currency          String    @default("KES")
  expenseDate       DateTime
  vendor            String?
  receiptUrl        String?
  receiptNumber     String?
  notes             String?   @db.Text
  approvedBy        String?   // User ID
  approvedAt        DateTime?
  status            ExpenseStatus @default(PENDING)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@unique([organizationId, expenseNumber])
  @@index([organizationId])
  @@index([propertyId])
  @@index([category])
  @@index([expenseDate])
  @@index([status])
  @@map("expenses")
}

enum ExpenseCategory {
  MAINTENANCE
  UTILITIES
  TAXES
  INSURANCE
  SALARIES
  MARKETING
  LEGAL
  CLEANING
  SECURITY
  OTHER
}

enum ExpenseStatus {
  PENDING
  APPROVED
  REJECTED
  PAID
}

// ============================================
// MAINTENANCE MANAGEMENT
// ============================================

model MaintenanceRequest {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  requestNumber     String    @unique
  propertyId        String?
  unitId            String?
  unit              Unit?     @relation(fields: [unitId], references: [id], onDelete: SetNull)
  tenantId          String?
  tenant            Tenant?   @relation(fields: [tenantId], references: [id], onDelete: SetNull)
  title             String
  description       String    @db.Text
  category          MaintenanceCategory
  priority          MaintenancePriority @default(MEDIUM)
  status            MaintenanceStatus @default(PENDING)
  photos            Json?     @default("[]")
  assignedTo        String?   // Technician ID
  assignedAt        DateTime?
  estimatedCost     Decimal?  @db.Decimal(10, 2)
  actualCost        Decimal?  @db.Decimal(10, 2)
  currency          String    @default("KES")
  scheduledDate     DateTime?
  startedAt         DateTime?
  completedAt       DateTime?
  resolutionNotes   String?   @db.Text
  createdBy         String?   // User ID
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@unique([organizationId, requestNumber])
  @@index([organizationId])
  @@index([propertyId])
  @@index([unitId])
  @@index([tenantId])
  @@index([status])
  @@index([priority])
  @@index([assignedTo])
  @@map("maintenance_requests")
}

enum MaintenanceCategory {
  PLUMBING
  ELECTRICAL
  HVAC
  STRUCTURAL
  APPLIANCE
  PEST_CONTROL
  CLEANING
  SECURITY
  LANDSCAPING
  OTHER
}

enum MaintenancePriority {
  LOW
  MEDIUM
  HIGH
  EMERGENCY
}

enum MaintenanceStatus {
  PENDING
  ASSIGNED
  IN_PROGRESS
  ON_HOLD
  COMPLETED
  CANCELLED
}

// ============================================
// NOTIFICATION MANAGEMENT
// ============================================

model Notification {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  type              NotificationType
  recipientId       String?   // User ID or Tenant ID
  recipientType     RecipientType
  channels          Json      @default("[]") // SMS, EMAIL, WHATSAPP, PUSH
  subject           String?
  message           String    @db.Text
  data              Json?     @default("{}")
  templateId        String?
  status            NotificationStatus @default(PENDING)
  scheduledFor      DateTime?
  sentAt            DateTime?
  deliveryResults   Json?     @default("[]")
  retryCount        Int       @default(0)
  error             String?   @db.Text
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([organizationId])
  @@index([recipientId])
  @@index([type])
  @@index([status])
  @@index([scheduledFor])
  @@map("notifications")
}

enum NotificationType {
  RENT_REMINDER
  PAYMENT_CONFIRMATION
  MAINTENANCE_UPDATE
  LEASE_EXPIRY
  PROPERTY_NOTICE
  SYSTEM_ANNOUNCEMENT
  PAYMENT_OVERDUE
  RECEIPT_ISSUED
  INVOICE_ISSUED
}

enum RecipientType {
  USER
  TENANT
  ORGANIZATION
}

enum NotificationStatus {
  PENDING
  SENDING
  SENT
  DELIVERED
  FAILED
  CANCELLED
}

// ============================================
// DOCUMENT MANAGEMENT
// ============================================

model Document {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  name              String
  type              DocumentType
  category          String?
  description       String?
  fileUrl           String
  fileSize          Int
  mimeType          String
  relatedEntityType String?   // PROPERTY, UNIT, TENANT, LEASE, etc.
  relatedEntityId   String?
  uploadedBy        String?   // User ID
  expiresAt         DateTime?
  isPublic          Boolean   @default(false)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([organizationId])
  @@index([type])
  @@index([relatedEntityType, relatedEntityId])
  @@index([uploadedBy])
  @@map("documents")
}

enum DocumentType {
  LEASE_AGREEMENT
  ID_DOCUMENT
  RECEIPT
  INVOICE
  MAINTENANCE_REPORT
  PROPERTY_PHOTO
  INSURANCE
  CONTRACT
  OTHER
}

// ============================================
// COMMUNICATION MANAGEMENT
// ============================================

model Communication {
  id                String    @id @default(cuid())
  organizationId    String
  tenantId          String
  tenant            Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  senderId          String?   // User ID
  senderType        SenderType
  subject           String?
  message           String    @db.Text
  direction         CommunicationDirection
  status            CommunicationStatus @default(SENT)
  sentAt            DateTime  @default(now())
  readAt            DateTime?
  attachments       Json?     @default("[]")

  @@index([organizationId])
  @@index([tenantId])
  @@index([senderId])
  @@index([direction])
  @@index([status])
  @@map("communications")
}

enum SenderType {
  LANDLORD
  PROPERTY_MANAGER
  SYSTEM
  TENANT
}

enum CommunicationDirection {
  INBOUND
  OUTBOUND
}

enum CommunicationStatus {
  DRAFT
  SENT
  DELIVERED
  READ
  FAILED
}

// ============================================
// SUBSCRIPTION MANAGEMENT
// ============================================

model Subscription {
  id                String    @id @default(cuid())
  organizationId    String    @unique
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  plan              SubscriptionPlan
  status            SubscriptionStatus @default(ACTIVE)
  startDate         DateTime  @default(now())
  endDate           DateTime?
  billingCycle      BillingCycle @default(MONTHLY)
  amount            Decimal   @db.Decimal(10, 2)
  currency          String    @default("USD")
  unitLimit         Int
  featureLimit      Json      @default("{}")
  paymentMethodId   String?
  lastPaymentAt     DateTime?
  nextBillingDate   DateTime?
  cancelAt          DateTime?
  cancelReason      String?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([organizationId])
  @@index([plan])
  @@index([status])
  @@index([nextBillingDate])
  @@map("subscriptions")
}

enum SubscriptionPlan {
  FREE
  STARTER
  PROFESSIONAL
  ENTERPRISE
}

enum SubscriptionStatus {
  ACTIVE
  TRIAL
  PAST_DUE
  CANCELLED
  EXPIRED
}

enum BillingCycle {
  MONTHLY
  YEARLY
}

// ============================================
// AUDIT LOGGING
// ============================================

model AuditLog {
  id                String    @id @default(cuid())
  organizationId    String
  organization      Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  userId            String?
  user              User?     @relation(fields: [userId], references: [id], onDelete: SetNull)
  action            String
  entityType        String
  entityId          String?
  changes           Json?     @default("{}")
  ipAddress         String?
  userAgent         String?
  timestamp         DateTime  @default(now())

  @@index([organizationId])
  @@index([userId])
  @@index([action])
  @@index([entityType])
  @@index([timestamp])
  @@map("audit_logs")
}

// ============================================
// SYSTEM SETTINGS
// ============================================

model SystemSetting {
  id                String    @id @default(cuid())
  key               String    @unique
  value             Json
  description       String?
  category          String
  isPublic          Boolean   @default(false)
  updatedAt         DateTime  @updatedAt

  @@index([category])
  @@map("system_settings")
}
```

---

## 3. Entity Relationship Diagram

```
┌─────────────────┐
│  Organization   │
│  ─────────────  │
│  id (PK)        │
│  name           │
│  slug           │
│  subscriptionId │
└────────┬────────┘
         │
         │ 1
         │
         │ N
         ├──────────────────────┬──────────────────────┬──────────────────────┐
         │                      │                      │                      │
         ▼                      ▼                      ▼                      ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│     User        │    │    Property     │    │     Tenant      │    │  Subscription   │
│  ─────────────  │    │  ─────────────  │    │  ─────────────  │    │  ─────────────  │
│  id (PK)        │    │  id (PK)        │    │  id (PK)        │    │  id (PK)        │
│  orgId (FK)     │    │  orgId (FK)     │    │  orgId (FK)     │    │  orgId (FK,UK) │
│  email          │    │  name           │    │  firstName      │    │  plan           │
│  role           │    │  address        │    │  lastName       │    │  status         │
└────────┬────────┘    └────────┬────────┘    └────────┬────────┘    └─────────────────┘
         │                      │                      │
         │                      │ 1                    │ 1
         │                      │                      │
         │                      │ N                    │ N
         │                      │                      │
         │              ┌───────┴───────┐      ┌───────┴───────┐
         │              │               │      │               │
         │              ▼               ▼      ▼               ▼
         │      ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
         │      │   Building  │  │    Unit     │  │    Lease    │
         │      │ ─────────── │  │ ─────────── │  │ ─────────── │
         │      │ id (PK)     │  │ id (PK)     │  │ id (PK)     │
         │      │ propId (FK) │  │ propId (FK) │  │ tenantId(FK)│
         │      └──────┬──────┘  │ unitId (FK) │  │ unitId (FK) │
         │             │         └──────┬──────┘  └──────┬──────┘
         │             │                │                 │
         │             │                │ 1               │ 1
         │             │                │                 │
         │             │                │ N               │ N
         │             │                │                 │
         │             │                │         ┌───────┴───────┐
         │             │                │         │               │
         │             │                │         ▼               ▼
         │             │                │  ┌─────────────┐  ┌─────────────┐
         │             │                │  │   Invoice   │  │   Payment   │
         │             │                │  │ ─────────── │  │ ─────────── │
         │             │                │  │ id (PK)     │  │ id (PK)     │
         │             │                │  │ leaseId(FK) │  │ invoiceId   │
         │             │                │  │ tenantId(FK)│  │ tenantId(FK)│
         │             │                │  └──────┬──────┘  └──────┬──────┘
         │             │                │         │                 │
         │             │                │         │                 │
         │             │                │         │                 │
         │             │                │         └────────┬────────┘
         │             │                │                  │
         │             │                │                  │ 1
         │             │                │                  │
         │             │                │                  │
         │             │                │                  │ N
         │             │                │                  │
         │             │                │                  ▼
         │             │                │         ┌─────────────┐
         │             │                │         │   Receipt   │
         │             │                │         │ ─────────── │
         │             │                │         │ id (PK)     │
         │             │                │         │ paymentId   │
         │             │                │         └─────────────┘
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │                │
         │             │             ┌───┴───┐
         │             │             │       │
         │             │             │       │
         │             │             ▼       ▼
         │             │      ┌─────────────┐
         │             │      │ Maintenance │
         │             │      │   Request   │
         │             │      │ ─────────── │
         │             │      │ id (PK)     │
         │             │      │ unitId (FK) │
         │             │      │ tenantId(FK)│
         │             │      └─────────────┘
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │
         │             │            
