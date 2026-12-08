import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  // 1. Пользователь (для тестов/отчётов)
  const passwordHash = await bcrypt.hash("123456", 10);
  const user = await prisma.user.upsert({
    where: { email: "test@example.com" },
    update: {},
    create: {
      email: "test@example.com",
      fullName: "Тестовый Клиент",
      passwordHash,
      role: "CLIENT",
    },
  });

  // 2. Авиакомпании
  const su = await prisma.airline.upsert({
    where: { airlineCode: "SU" },
    update: {},
    create: { airlineCode: "SU", airlineName: "Аэрофлот" },
  });

  // 3. Аэропорты
  const svo = await prisma.airport.upsert({
    where: { airportCode: "SVO" },
    update: {},
    create: {
      airportCode: "SVO",
      cityName: "Москва",
      countryName: "Россия",
    },
  });

  const aer = await prisma.airport.upsert({
    where: { airportCode: "AER" },
    update: {},
    create: {
      airportCode: "AER",
      cityName: "Сочи",
      countryName: "Россия",
    },
  });

  // 4. Рейс
  const flight = await prisma.flight.create({
    data: {
      flightNum: "SU-1120",
      exitCode: "MOW",
      destinationCode: "AER",
      airlineCode: su.airlineCode,
      departureDate: new Date("2026-12-20T10:00:00Z"),
      arrivalDate: new Date("2026-12-20T12:30:00Z"),
      airportId: svo.id,
      airlineId: su.id,
    },
  });

  // 5. История поиска, выбранный маршрут и цена
  await prisma.searchHistory.create({
    data: {
      userId: user.id,
      exitCode: "MOW",
      destinationCode: "AER",
    },
  });

  await prisma.chosenRoute.create({
    data: {
      userId: user.id,
      airportId: aer.id,
      exitCode: "MOW",
      destinationCode: "AER",
    },
  });

  await prisma.searchPrice.create({
    data: {
      flightId: flight.id,
      airlineCode: su.airlineCode,
      exitCode: "MOW",
      destinationCode: "AER",
      price: 8500,
    },
  });

  console.log("Сид успешно выполнен!");
}

main()
  .catch((e) => {
    console.error("Ошибка сида:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });