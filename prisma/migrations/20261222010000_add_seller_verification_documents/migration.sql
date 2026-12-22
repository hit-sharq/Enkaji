-- AlterTable
ALTER TABLE "seller_profiles" ADD COLUMN     "businessRegistrationDocumentUrl" TEXT,
ADD COLUMN     "cr12DocumentUrl" TEXT,
ADD COLUMN     "directorIdDocumentUrl" TEXT,
ADD COLUMN     "kraPinDocumentUrl" TEXT,
ADD COLUMN     "verificationNotes" TEXT,
ADD COLUMN     "verificationStatus" TEXT DEFAULT 'pending',
ADD COLUMN     "verificationSubmittedAt" TIMESTAMP(3);

