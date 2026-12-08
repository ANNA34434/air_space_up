const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const { getLocationInfo, getAirlineName } = require("./dictionaries");

// const { PrismaClient } = require("./generated/prisma"); // или "@prisma/client", если не меняла output в schema.prisma
// const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/search-tickets", async (req, res) => {
  try {
    const { origin, destination, depart_date } = req.query;
    const token = process.env.VITE_TRAVELPAYOUTS_TOKEN;

    if (!token) {
      return res.status(500).json({ error: "Токен не найден в .env" });
    }

    const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${origin}&destination=${destination}&departure_at=${depart_date}&unique=false&sorting=price&token=${token}`;

    const response = await fetch(url);
    const data = await response.json();

    res.status(response.status).json(data);
  } catch (error) {
    console.error("Ошибка сервера:", error);
    res.status(500).json({ error: "Внутренняя ошибка сервера" });
  }
});

app.post("/api/search-history", (req, res) => {
  const { userId, exitCode, destinationCode } = req.body;

  // Выводим пришедшие данные в терминал сервера
  console.log("POST /api/search-history получил:", req.body);

  if (!exitCode || !destinationCode) {
    return res.status(400).json({ error: "Не хватает данных" });
  }

  // Отвечаем браузеру, чтобы увидеть результат в консоли страницы
  res.status(200).json({
    message: "Сервер успешно получил данные!",
    received: { userId, exitCode, destinationCode },
  });
});

app.post("/api/chosen-routes", (req, res) => {
  const {
    userId = 1,
    airline,
    flight_number,
    origin,
    origin_airport,
    destination,
    destination_airport,
    departure_at,
    duration,
    price,
  } = req.body || {};

  const airlineCode = airline ? String(airline).trim().toUpperCase() : null;
  const originCode = origin ? String(origin).trim().toUpperCase() : null;
  const destinationCode = destination
    ? String(destination).trim().toUpperCase()
    : null;

  const originAirportCode = origin_airport
    ? String(origin_airport).trim().toUpperCase()
    : originCode;
  const destinationAirportCode = destination_airport
    ? String(destination_airport).trim().toUpperCase()
    : destinationCode;

  const airlineName = getAirlineName(airlineCode);
  const originInfo = getLocationInfo(originAirportCode);
  const destinationInfo = getLocationInfo(destinationAirportCode);

  const departureDate = departure_at ? new Date(departure_at) : null;
  const validDepartureDate =
    departureDate && !Number.isNaN(departureDate.getTime())
      ? departureDate
      : null;

  const durationMinutes =
    duration !== undefined && duration !== null && duration !== ""
      ? Number(duration)
      : null;

  const arrivalDate =
    validDepartureDate && typeof durationMinutes === "number" && !Number.isNaN(durationMinutes)
      ? new Date(validDepartureDate.getTime() + durationMinutes * 60000)
      : null;

  const numericPrice =
    price !== undefined && price !== null && price !== ""
      ? Number(price)
      : null;

  // 1. Данные для таблицы Airline
  const airlineData = {
    airlineCode,
    airlineName,
  };

  // 2. Данные для таблицы Airport (вылет и прилёт)
  const airportsData = {
    originAirport: {
      airportCode: originAirportCode,
      cityName: originInfo.cityName,
      countryName: originInfo.countryName,
    },
    destinationAirport: {
      airportCode: destinationAirportCode,
      cityName: destinationInfo.cityName,
      countryName: destinationInfo.countryName,
    },
  };

  // 3. Данные для таблицы Flight
  const flightData = {
    flightNum: flight_number ? String(flight_number) : null,
    airlineCode,
    originAirportCode,
    destinationAirportCode,
    exitCode: originCode,
    destinationCode,
    departureDate: validDepartureDate ? validDepartureDate.toISOString() : null,
    arrivalDate: arrivalDate ? arrivalDate.toISOString() : null,
    duration: durationMinutes,
  };

  // 4. Данные для таблицы ChosenRoute
  const chosenRouteData = {
    userId: Number(userId),
    exitCode: originCode,
    destinationCode,
    originAirportCode,
    destinationAirportCode,
    flightNum: flight_number ? String(flight_number) : null,
    price: numericPrice,
  };

  // 5. Данные для таблицы SearchPrice / истории цены
  const priceHistoryData = {
    airlineCode,
    exitCode: originCode,
    destinationCode,
    price: numericPrice,
    departureDate: validDepartureDate ? validDepartureDate.toISOString() : null,
    capturedAt: new Date().toISOString(),
  };

  const preparedForTables = {
    airline: airlineData,
    airports: airportsData,
    flight: flightData,
    chosenRoute: chosenRouteData,
    priceHistory: priceHistoryData,
  };

  console.log(" Данные, подготовленные для вставки в таблицы базы данных:");
  console.dir(preparedForTables, { depth: null });

  res.status(201).json({
    ok: true,
    preparedForTables,
  });
});



app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
