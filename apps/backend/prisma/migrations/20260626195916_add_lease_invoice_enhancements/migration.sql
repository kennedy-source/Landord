/*
  Warnings:

  - You are about to drop the column `lateFee` on the `invoices` table. All the data in the column will be lost.
  - Added the required column `billingEndDate` to the `invoices` table without a default value. This is not possible if the table is not empty.
  - Added the required column `billingStartDate` to the `invoices` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "EscalationType" AS ENUM ('FIXED_AMOUNT', 'PERCENTAGE', 'CPI_INDEXED');

-- CreateEnum
CREATE TYPE "DepositStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID', 'REFUNDED', 'FORFEITED');

-- CreateEnum
CREATE TYPE "AmendmentType" AS ENUM ('RENT_INCREASE', 'RENT_DECREASE', 'TERM_EXTENSION', 'TERM_REDUCTION', 'UNIT_CHANGE', 'TENANT_CHANGE', 'OTHER');

-- CreateEnum
CREATE TYPE "MeterType" AS ENUM ('ELECTRICITY', 'WATER', 'GAS');

-- CreateEnum
CREATE TYPE "InvoiceItemType" AS ENUM ('RENT', 'WATER', 'ELECTRICITY', 'GAS', 'SERVICE_CHARGE', 'LATE_FEE', 'DISCOUNT', 'MAINTENANCE', 'PARKING', 'OTHER');

-- AlterEnum
ALTER TYPE "InvoiceStatus" ADD VALUE 'WRITTEN_OFF';

-- AlterEnum
ALTER TYPE "InvoiceType" ADD VALUE 'DEPOSIT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LeaseStatus" ADD VALUE 'PENDING_TERMINATION';
ALTER TYPE "LeaseStatus" ADD VALUE 'SUSPENDED';

-- AlterTable
ALTER TABLE "invoices" DROP COLUMN "lateFee",
ADD COLUMN     "balanceDue" DOUBLE PRECISION,
ADD COLUMN     "billingEndDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "billingStartDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "discountAmount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "electricityAmount" DOUBLE PRECISION,
ADD COLUMN     "electricityRate" DOUBLE PRECISION,
ADD COLUMN     "electricityUnits" DOUBLE PRECISION,
ADD COLUMN     "gracePeriodEndsAt" TIMESTAMP(3),
ADD COLUMN     "isProrated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lateFeeAmount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "lateFeeCalculation" JSONB,
ADD COLUMN     "paidAmount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "prorationDays" INTEGER,
ADD COLUMN     "prorationReason" TEXT,
ADD COLUMN     "rentAmount" DOUBLE PRECISION,
ADD COLUMN     "serviceAmount" DOUBLE PRECISION,
ADD COLUMN     "taxAmount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "utilityAmount" DOUBLE PRECISION,
ADD COLUMN     "waterAmount" DOUBLE PRECISION,
ADD COLUMN     "waterRate" DOUBLE PRECISION,
ADD COLUMN     "waterUnits" DOUBLE PRECISION,
ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "leases" ADD COLUMN     "autoRenew" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "depositPaid" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "depositRefundAmount" DOUBLE PRECISION,
ADD COLUMN     "depositRefundDate" TIMESTAMP(3),
ADD COLUMN     "depositStatus" "DepositStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "escalationEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "escalationPeriod" INTEGER,
ADD COLUMN     "escalationRate" DOUBLE PRECISION,
ADD COLUMN     "escalationType" "EscalationType",
ADD COLUMN     "gracePeriodDays" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "noticePeriodDays" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "renewalTermMonths" INTEGER,
ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- CreateTable
CREATE TABLE "lease_amendments" (
    "id" TEXT NOT NULL,
    "leaseId" TEXT NOT NULL,
    "amendmentNumber" TEXT NOT NULL,
    "type" "AmendmentType" NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "oldRentAmount" DOUBLE PRECISION,
    "newRentAmount" DOUBLE PRECISION,
    "oldEndDate" TIMESTAMP(3),
    "newEndDate" TIMESTAMP(3),
    "changes" JSONB,
    "reason" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lease_amendments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rent_history" (
    "id" TEXT NOT NULL,
    "leaseId" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "rentAmount" DOUBLE PRECISION NOT NULL,
    "rentCurrency" TEXT NOT NULL,
    "reason" TEXT,
    "amendmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rent_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meter_readings" (
    "id" TEXT NOT NULL,
    "leaseId" TEXT NOT NULL,
    "type" "MeterType" NOT NULL,
    "previousReading" DOUBLE PRECISION,
    "currentReading" DOUBLE PRECISION NOT NULL,
    "readingDate" TIMESTAMP(3) NOT NULL,
    "units" TEXT NOT NULL DEFAULT 'kWh',
    "readBy" TEXT,
    "notes" TEXT,
    "photos" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meter_readings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_items" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "itemType" "InvoiceItemType" NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "taxRate" DOUBLE PRECISION DEFAULT 0,
    "taxAmount" DOUBLE PRECISION DEFAULT 0,
    "discountRate" DOUBLE PRECISION DEFAULT 0,
    "discountAmount" DOUBLE PRECISION DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lease_amendments_leaseId_idx" ON "lease_amendments"("leaseId");

-- CreateIndex
CREATE INDEX "lease_amendments_effectiveDate_idx" ON "lease_amendments"("effectiveDate");

-- CreateIndex
CREATE UNIQUE INDEX "lease_amendments_leaseId_amendmentNumber_key" ON "lease_amendments"("leaseId", "amendmentNumber");

-- CreateIndex
CREATE INDEX "rent_history_leaseId_idx" ON "rent_history"("leaseId");

-- CreateIndex
CREATE INDEX "rent_history_effectiveDate_idx" ON "rent_history"("effectiveDate");

-- CreateIndex
CREATE INDEX "meter_readings_leaseId_idx" ON "meter_readings"("leaseId");

-- CreateIndex
CREATE INDEX "meter_readings_type_idx" ON "meter_readings"("type");

-- CreateIndex
CREATE INDEX "meter_readings_readingDate_idx" ON "meter_readings"("readingDate");

-- CreateIndex
CREATE INDEX "invoice_items_invoiceId_idx" ON "invoice_items"("invoiceId");

-- CreateIndex
CREATE INDEX "invoices_billingStartDate_idx" ON "invoices"("billingStartDate");

-- CreateIndex
CREATE INDEX "invoices_billingEndDate_idx" ON "invoices"("billingEndDate");

-- AddForeignKey
ALTER TABLE "lease_amendments" ADD CONSTRAINT "lease_amendments_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_history" ADD CONSTRAINT "rent_history_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
