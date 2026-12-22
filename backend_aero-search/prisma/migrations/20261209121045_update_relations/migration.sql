/*
  Warnings:

  - You are about to drop the column `ArrivalDate` on the `Flight` table. All the data in the column will be lost.
  - You are about to drop the column `flightId` on the `SearchHistory` table. All the data in the column will be lost.
  - You are about to drop the column `Price` on the `SearchPrice` table. All the data in the column will be lost.
  - Added the required column `arrivalDate` to the `Flight` table without a default value. This is not possible if the table is not empty.
  - Added the required column `price` to the `SearchPrice` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ChosenRoute" DROP CONSTRAINT "ChosenRoute_airportId_fkey";

-- DropForeignKey
ALTER TABLE "ChosenRoute" DROP CONSTRAINT "ChosenRoute_userId_fkey";

-- DropForeignKey
ALTER TABLE "Flight" DROP CONSTRAINT "Flight_airlineId_fkey";

-- DropForeignKey
ALTER TABLE "Flight" DROP CONSTRAINT "Flight_airportId_fkey";

-- DropForeignKey
ALTER TABLE "SearchHistory" DROP CONSTRAINT "SearchHistory_userId_fkey";

-- DropForeignKey
ALTER TABLE "SearchPrice" DROP CONSTRAINT "SearchPrice_flightId_fkey";

-- AlterTable
ALTER TABLE "ChosenRoute" ALTER COLUMN "airportId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Flight" DROP COLUMN "ArrivalDate",
ADD COLUMN     "arrivalDate" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "airportId" DROP NOT NULL,
ALTER COLUMN "airlineId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "SearchHistory" DROP COLUMN "flightId";

-- AlterTable
ALTER TABLE "SearchPrice" DROP COLUMN "Price",
ADD COLUMN     "price" INTEGER NOT NULL,
ALTER COLUMN "flightId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "patronymic" TEXT;

-- AddForeignKey
ALTER TABLE "SearchHistory" ADD CONSTRAINT "SearchHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChosenRoute" ADD CONSTRAINT "ChosenRoute_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChosenRoute" ADD CONSTRAINT "ChosenRoute_airportId_fkey" FOREIGN KEY ("airportId") REFERENCES "Airport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flight" ADD CONSTRAINT "Flight_airportId_fkey" FOREIGN KEY ("airportId") REFERENCES "Airport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flight" ADD CONSTRAINT "Flight_airlineId_fkey" FOREIGN KEY ("airlineId") REFERENCES "Airline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchPrice" ADD CONSTRAINT "SearchPrice_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "Flight"("id") ON DELETE SET NULL ON UPDATE CASCADE;
