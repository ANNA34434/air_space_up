BEGIN;
ALTER TABLE "User" ADD COLUMN "sessionVersion" integer NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS "Flight_flightNum_exitCode_destinationCode_airlineCode_departureDate_key" ON "Flight" ("flightNum","exitCode","destinationCode","airlineCode","departureDate");
CREATE UNIQUE INDEX IF NOT EXISTS "SearchPrice_flightId_price_key" ON "SearchPrice" ("flightId","price");
CREATE UNIQUE INDEX IF NOT EXISTS "ChosenRoute_userId_airportId_exitCode_destinationCode_key" ON "ChosenRoute" ("userId","airportId","exitCode","destinationCode");
COMMIT;
