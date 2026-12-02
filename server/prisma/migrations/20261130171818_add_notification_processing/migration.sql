-- AlterEnum
ALTER TYPE "EmailDeliveryStatus" ADD VALUE 'PROCESSING';

-- AlterTable
ALTER TABLE "StudentNotification" ADD COLUMN     "processingAt" TIMESTAMP(3);
