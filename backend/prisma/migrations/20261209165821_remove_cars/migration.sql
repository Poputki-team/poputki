-- DropForeignKey
ALTER TABLE "Car" DROP CONSTRAINT "Car_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "Ride" DROP CONSTRAINT "Ride_carId_fkey";

-- DropForeignKey
ALTER TABLE "RideTemplate" DROP CONSTRAINT "RideTemplate_carId_fkey";

-- AlterTable
ALTER TABLE "Ride" DROP COLUMN "carId";

-- AlterTable
ALTER TABLE "RideTemplate" DROP COLUMN "carId";

-- DropTable
DROP TABLE "Car";

