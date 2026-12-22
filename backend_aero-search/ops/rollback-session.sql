-- Выполнять на копии, подготовленной из исходных трёх миграций.
BEGIN;
DROP INDEX "Flight_flightNum_exitCode_destinationCode_airlineCode_departureDate_key";
DROP INDEX "SearchPrice_flightId_price_key";
DROP INDEX "ChosenRoute_userId_airportId_exitCode_destinationCode_key";
ALTER TABLE "User" DROP COLUMN "sessionVersion";
COMMIT;
