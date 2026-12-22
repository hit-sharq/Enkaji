-- CreateEnum
CREATE TYPE "DraftApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "GroupDealStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GroupCommitmentStatus" AS ENUM ('PENDING', 'CHECKOUT', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BackhaulStatus" AS ENUM ('ACTIVE', 'BOOKED', 'COMPLETED', 'EXPIRED');

-- DropForeignKey
ALTER TABLE "payout_requests" DROP CONSTRAINT "payout_requests_sellerId_fkey";

-- DropForeignKey
ALTER TABLE "pesapal_payments" DROP CONSTRAINT "pesapal_payments_orderId_fkey";

-- DropForeignKey
ALTER TABLE "pesapal_payments" DROP CONSTRAINT "pesapal_payments_userId_fkey";

-- DropForeignKey
ALTER TABLE "seller_payouts" DROP CONSTRAINT "seller_payouts_sellerId_fkey";

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "carrierName" TEXT,
ADD COLUMN     "deliveryOtp" TEXT,
ADD COLUMN     "driverOrConductorPhone" TEXT,
ADD COLUMN     "platformCommission" DECIMAL(65,30) NOT NULL DEFAULT 0,
ADD COLUMN     "sellerContactUnlocked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sellerPayoutAmount" DECIMAL(65,30) NOT NULL DEFAULT 0,
ADD COLUMN     "transportMode" TEXT,
ADD COLUMN     "vehiclePlate" TEXT,
ADD COLUMN     "waybillPhotoUrl" TEXT;

-- AlterTable
ALTER TABLE "seller_profiles" DROP COLUMN "bankDetails",
DROP COLUMN "taxId",
ADD COLUMN     "accountName" TEXT,
ADD COLUMN     "accountNumber" TEXT,
ADD COLUMN     "bankCode" TEXT,
ADD COLUMN     "businessRegistrationNumber" TEXT,
ADD COLUMN     "etimsPin" TEXT,
ADD COLUMN     "etimsReady" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isBusinessVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isLocationVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kraPin" TEXT,
ADD COLUMN     "paystackSubaccountCode" TEXT,
ADD COLUMN     "paystackSubaccountId" TEXT,
ADD COLUMN     "platformCommissionPercent" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
ADD COLUMN     "subaccountVerified" BOOLEAN NOT NULL DEFAULT false;

-- DropTable
DROP TABLE "payout_requests";

-- DropTable
DROP TABLE "pesapal_ipns";

-- DropTable
DROP TABLE "pesapal_payments";

-- DropTable
DROP TABLE "pesapal_refunds";

-- DropTable
DROP TABLE "seller_payouts";

-- DropEnum
DROP TYPE "PayoutMethod";

-- DropEnum
DROP TYPE "PayoutRequestStatus";

-- DropEnum
DROP TYPE "PayoutStatus";

-- DropEnum
DROP TYPE "PesapalPaymentMethod";

-- DropEnum
DROP TYPE "PesapalPaymentStatus";

-- CreateTable
CREATE TABLE "draft_approval_orders" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "totalAmount" DECIMAL(65,30) NOT NULL,
    "status" "DraftApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "orderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "draft_approval_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "leadTime" TEXT,
    "notes" TEXT,
    "status" "QuoteStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_deals" (
    "id" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "targetQuantity" INTEGER NOT NULL,
    "currentQuantity" INTEGER NOT NULL DEFAULT 0,
    "pricePerUnit" DECIMAL(65,30) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "county" TEXT,
    "status" "GroupDealStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "group_deals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_commitments" (
    "id" TEXT NOT NULL,
    "groupDealId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" "GroupCommitmentStatus" NOT NULL DEFAULT 'PENDING',
    "checkoutReference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "group_commitments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backhaul_listings" (
    "id" TEXT NOT NULL,
    "transporterId" TEXT NOT NULL,
    "originCounty" TEXT NOT NULL,
    "destinationCounty" TEXT NOT NULL,
    "departureDate" TIMESTAMP(3) NOT NULL,
    "capacityTons" DECIMAL(65,30) NOT NULL,
    "availableSpace" DECIMAL(65,30) NOT NULL,
    "discountedRate" DECIMAL(65,30) NOT NULL,
    "contactPhone" TEXT,
    "notes" TEXT,
    "status" "BackhaulStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "backhaul_listings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "draft_approval_orders_token_key" ON "draft_approval_orders"("token");

-- CreateIndex
CREATE INDEX "draft_approval_orders_token_idx" ON "draft_approval_orders"("token");

-- CreateIndex
CREATE INDEX "draft_approval_orders_buyerId_status_idx" ON "draft_approval_orders"("buyerId", "status");

-- CreateIndex
CREATE INDEX "quotes_rfqId_status_idx" ON "quotes"("rfqId", "status");

-- CreateIndex
CREATE INDEX "quotes_sellerId_status_idx" ON "quotes"("sellerId", "status");

-- CreateIndex
CREATE INDEX "group_deals_sellerId_status_idx" ON "group_deals"("sellerId", "status");

-- CreateIndex
CREATE INDEX "group_deals_productId_status_idx" ON "group_deals"("productId", "status");

-- CreateIndex
CREATE INDEX "group_deals_status_expiresAt_idx" ON "group_deals"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "group_commitments_groupDealId_status_idx" ON "group_commitments"("groupDealId", "status");

-- CreateIndex
CREATE INDEX "group_commitments_buyerId_status_idx" ON "group_commitments"("buyerId", "status");

-- CreateIndex
CREATE INDEX "backhaul_listings_originCounty_destinationCounty_status_idx" ON "backhaul_listings"("originCounty", "destinationCounty", "status");

-- CreateIndex
CREATE INDEX "backhaul_listings_status_departureDate_idx" ON "backhaul_listings"("status", "departureDate");

-- AddForeignKey
ALTER TABLE "draft_approval_orders" ADD CONSTRAINT "draft_approval_orders_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_approval_orders" ADD CONSTRAINT "draft_approval_orders_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "rfqs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_deals" ADD CONSTRAINT "group_deals_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_deals" ADD CONSTRAINT "group_deals_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_commitments" ADD CONSTRAINT "group_commitments_groupDealId_fkey" FOREIGN KEY ("groupDealId") REFERENCES "group_deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_commitments" ADD CONSTRAINT "group_commitments_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backhaul_listings" ADD CONSTRAINT "backhaul_listings_transporterId_fkey" FOREIGN KEY ("transporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

