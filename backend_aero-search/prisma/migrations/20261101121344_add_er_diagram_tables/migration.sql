-- CreateTable
CREATE TABLE "SearchHistory" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "flightId" INTEGER NOT NULL,
    "exitCode" TEXT NOT NULL,
    "destinationCode" TEXT NOT NULL,
    "searchDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SearchHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchPrice" (
    "id" SERIAL NOT NULL,
    "flightId" INTEGER NOT NULL,
    "airlineCode" TEXT NOT NULL,
    "exitCode" TEXT NOT NULL,
    "destinationCode" TEXT NOT NULL,
    "Price" INTEGER NOT NULL,
    "departureDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SearchPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChosenRoute" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "airportId" INTEGER NOT NULL,
    "exitCode" TEXT NOT NULL,
    "destinationCode" TEXT NOT NULL,

    CONSTRAINT "ChosenRoute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flight" (
    "id" SERIAL NOT NULL,
    "airportId" INTEGER NOT NULL,
    "airlineId" INTEGER NOT NULL,
    "flightNum" TEXT NOT NULL,
    "exitCode" TEXT NOT NULL,
    "destinationCode" TEXT NOT NULL,
    "airlineCode" TEXT NOT NULL,
    "departureDate" TIMESTAMP(3) NOT NULL,
    "ArrivalDate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Flight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Airport" (
    "id" SERIAL NOT NULL,
    "cityName" TEXT NOT NULL,
    "countryName" TEXT NOT NULL,
    "airportCode" TEXT NOT NULL,

    CONSTRAINT "Airport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Airline" (
    "id" SERIAL NOT NULL,
    "airlineName" TEXT NOT NULL,
    "airlineCode" TEXT NOT NULL,

    CONSTRAINT "Airline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Airport_airportCode_key" ON "Airport"("airportCode");

-- CreateIndex
CREATE UNIQUE INDEX "Airline_airlineCode_key" ON "Airline"("airlineCode");

-- AddForeignKey
ALTER TABLE "SearchHistory" ADD CONSTRAINT "SearchHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchPrice" ADD CONSTRAINT "SearchPrice_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "Flight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChosenRoute" ADD CONSTRAINT "ChosenRoute_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChosenRoute" ADD CONSTRAINT "ChosenRoute_airportId_fkey" FOREIGN KEY ("airportId") REFERENCES "Airport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flight" ADD CONSTRAINT "Flight_airportId_fkey" FOREIGN KEY ("airportId") REFERENCES "Airport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flight" ADD CONSTRAINT "Flight_airlineId_fkey" FOREIGN KEY ("airlineId") REFERENCES "Airline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
