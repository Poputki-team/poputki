/*
  Warnings:

  - You are about to drop the column `type` on the `Notification` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "PassengerRequestStatus" AS ENUM ('ACTIVE', 'CLOSED', 'CANCELLED', 'EXPIRED');

-- AlterTable
ALTER TABLE "Notification" DROP COLUMN "type";

-- DropEnum
DROP TYPE "NotificationType";

-- CreateTable
CREATE TABLE "PassengerRequest" (
    "id" TEXT NOT NULL,
    "passengerId" TEXT NOT NULL,
    "fromCityId" TEXT NOT NULL,
    "toCityId" TEXT NOT NULL,
    "departureFrom" TIMESTAMP(3) NOT NULL,
    "departureTo" TIMESTAMP(3),
    "price" DECIMAL(10,2),
    "description" VARCHAR(500),
    "status" "PassengerRequestStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PassengerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PassengerRequest_status_departureFrom_idx" ON "PassengerRequest"("status", "departureFrom");

-- CreateIndex
CREATE INDEX "PassengerRequest_fromCityId_toCityId_departureFrom_idx" ON "PassengerRequest"("fromCityId", "toCityId", "departureFrom");

-- CreateIndex
CREATE INDEX "PassengerRequest_passengerId_createdAt_idx" ON "PassengerRequest"("passengerId", "createdAt");

-- AddForeignKey
ALTER TABLE "PassengerRequest" ADD CONSTRAINT "PassengerRequest_passengerId_fkey" FOREIGN KEY ("passengerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassengerRequest" ADD CONSTRAINT "PassengerRequest_fromCityId_fkey" FOREIGN KEY ("fromCityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassengerRequest" ADD CONSTRAINT "PassengerRequest_toCityId_fkey" FOREIGN KEY ("toCityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
