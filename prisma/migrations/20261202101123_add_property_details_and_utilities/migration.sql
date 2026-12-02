-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "balconies" INTEGER,
ADD COLUMN     "baths" INTEGER,
ADD COLUMN     "beds" INTEGER,
ADD COLUMN     "drawingRooms" INTEGER,
ADD COLUMN     "electricityBillInfo" TEXT,
ADD COLUMN     "floorNumber" TEXT,
ADD COLUMN     "hasLift" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasParking" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "serviceCharge" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "sqft" INTEGER,
ADD COLUMN     "waterBillInfo" TEXT;
