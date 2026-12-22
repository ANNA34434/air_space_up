const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const { getLocationInfo, getAirlineName } = require("./dictionaries");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET) < 32) throw new Error("Настройте JWT_SECRET длиной не менее 32 байт");

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());

// Проверка авторизации по cookie
const authenticate = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: "Необходима авторизация" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, role: true, email: true, sessionVersion: true, isBlocked: true },
    });
    if (!dbUser || dbUser.sessionVersion !== decoded.version) {
      return res.status(401).json({ error: "Пользователь не найден" });
    }
    if (dbUser.isBlocked) {
      return res.status(403).json({ error: "Учётная запись заблокирована" });
    }
    req.user = { userId: dbUser.id, role: dbUser.role, email: dbUser.email };

    next();
  } catch {
    return res.status(401).json({ error: "Сессия истекла или токен недействителен" });
  }
};

// Проверка роли пользователя
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Необходима авторизация" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Недостаточно прав для этого действия" });
    }

    next();
  };
};

app.get("/api/search-tickets", async (req, res) => {
  try {
    const { origin, destination, depart_date } = req.query;
    const token = process.env.TRAVELPAYOUTS_TOKEN;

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

app.post("/api/search-history", authenticate, async (req, res) => {
  try {
    const { exitCode, destinationCode } = req.body || {};

    if (!exitCode || !destinationCode) {
      return res.status(400).json({ error: "Не хватает данных" });
    }

    const record = await prisma.searchHistory.create({
      data: {
        userId: req.user.userId,
        exitCode: String(exitCode).trim().toUpperCase(),
        destinationCode: String(destinationCode).trim().toUpperCase(),
      },
    });

    res.status(201).json(record);
  } catch (err) {
    if (err.code === "P2003") {
      return res.status(400).json({ error: "Пользователь для истории поиска не найден" });
    }
    console.error("Ошибка POST /api/search-history:", err);
    res.status(500).json({ error: "Ошибка сохранения истории поиска" });
  }
});

app.post("/api/users", async (req, res) => {
  try {
    const { lastName, firstName, patronymic, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Не хватает email или пароля" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        lastName: lastName || null,
        firstName: firstName || null,
        patronymic: patronymic || null,
        role: "CLIENT",
      },
    });

    return res.status(201).json({
      message: "Пользователь успешно создан",
      user: {
        id: user.id,
        email: user.email,
        lastName: user.lastName,
        firstName: user.firstName,
        patronymic: user.patronymic,
        role: user.role,
      },
    });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Пользователь с таким email уже существует" });
    }
    console.error("Ошибка POST /api/users:", err);
    return res.status(500).json({ error: "Ошибка сервера при создании пользователя" });
  }
});

// Вход в систему с использованием JWT и cookie.
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: "Введите email и пароль" });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({ error: "Неверный email или пароль" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ error: "Учётная запись заблокирована" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Неверный email или пароль" });
    }

    const token = jwt.sign(
      { userId: user.id, version: user.sessionVersion },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
    secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.json({
      message: "Вход выполнен успешно",
      user: {
        id: user.id,
        email: user.email,
        lastName: user.lastName,
        firstName: user.firstName,
        patronymic: user.patronymic,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Ошибка POST /api/auth/login:", err);
    return res.status(500).json({ error: "Ошибка сервера при входе" });
  }
});

// Выход из системы (очистка cookie)
app.post("/api/auth/logout", authenticate, async (req, res) => {
  await prisma.user.update({where:{id:req.user.userId},data:{sessionVersion:{increment:1}}});
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  return res.json({ message: "Выход выполнен" });
});

// Смена пароля для авторизованного пользователя
app.post("/api/auth/change-password", authenticate, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body || {};

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: "Введите старый и новый пароль" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: "Новый пароль должен быть не короче 6 символов" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });

    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    const isOldPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isOldPasswordValid) {
      return res.status(401).json({ error: "Неверный текущий пароль" });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newPasswordHash, sessionVersion: { increment: 1 } },
    });

    return res.json({ message: "Пароль успешно изменён" });
  } catch (err) {
    console.error("Ошибка POST /api/auth/change-password:", err);
    return res.status(500).json({ error: "Ошибка сервера при смене пароля" });
  }
});

app.post("/api/chosen-routes", authenticate, async (req, res) => {
  try {
    const {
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

    const departureDate = departure_at ? new Date(departure_at) : new Date();
    const validDepartureDate = !Number.isNaN(departureDate.getTime())
      ? departureDate
      : new Date();

    const durationMinutes =
      duration !== undefined && duration !== null && duration !== ""
        ? Number(duration)
        : 0;

    const arrivalDate = new Date(validDepartureDate.getTime() + durationMinutes * 60000);

    const numericPrice =
      price !== undefined && price !== null && price !== ""
        ? Math.round(Number(price))
        : 0;

    const airlineRecord = airlineCode
      ? await prisma.airline.upsert({
          where: { airlineCode },
          update: {},
          create: { airlineCode, airlineName },
        })
      : null;

    const originAirportRecord = originAirportCode
      ? await prisma.airport.upsert({
          where: { airportCode: originAirportCode },
          update: {},
          create: {
            airportCode: originAirportCode,
            cityName: originInfo.cityName,
            countryName: originInfo.countryName,
          },
        })
      : null;

    if (destinationAirportCode && destinationAirportCode !== originAirportCode) {
      await prisma.airport.upsert({
        where: { airportCode: destinationAirportCode },
        update: {},
        create: {
          airportCode: destinationAirportCode,
          cityName: destinationInfo.cityName,
          countryName: destinationInfo.countryName,
        },
      });
    }

    const flightNum = flight_number ? String(flight_number) : "0";
    const normalizedOrigin = originCode || "";
    const normalizedDestination = destinationCode || "";
    const normalizedAirline = airlineCode || "";

    let flight = await prisma.flight.findFirst({
      where: {
        flightNum,
        exitCode: normalizedOrigin,
        destinationCode: normalizedDestination,
        airlineCode: normalizedAirline,
        departureDate: validDepartureDate,
      },
    });

    if (!flight) {
      flight = await prisma.flight.create({
        data: {
          flightNum,
          exitCode: normalizedOrigin,
          destinationCode: normalizedDestination,
          airlineCode: normalizedAirline,
          departureDate: validDepartureDate,
          arrivalDate,
          airportId: originAirportRecord ? originAirportRecord.id : null,
          airlineId: airlineRecord ? airlineRecord.id : null,
        },
      });
    }

    const existingPrice = await prisma.searchPrice.findFirst({
      where: {
        flightId: flight.id,
        price: numericPrice,
      },
    });

    if (!existingPrice) {
      await prisma.searchPrice.create({
        data: {
          flightId: flight.id,
          airlineCode: normalizedAirline,
          exitCode: normalizedOrigin,
          destinationCode: normalizedDestination,
          price: numericPrice,
          departureDate: validDepartureDate,
        },
      });
    } else {
      await prisma.searchPrice.update({
        where: { id: existingPrice.id },
        data: { departureDate: validDepartureDate },
      });
    }

    const originAirportId = originAirportRecord ? originAirportRecord.id : null;
    let chosenRoute = await prisma.chosenRoute.findFirst({
      where: {
        userId: req.user.userId,
        airportId: originAirportId,
        exitCode: normalizedOrigin,
        destinationCode: normalizedDestination,
      },
    });

    if (!chosenRoute) {
      chosenRoute = await prisma.chosenRoute.create({
        data: {
          userId: req.user.userId,
          airportId: originAirportId,
          exitCode: normalizedOrigin,
          destinationCode: normalizedDestination,
        },
      });
    }

    res.status(201).json({
      ok: true,
      chosenRoute,
      flight,
    });
  } catch (err) {
    console.error("Ошибка POST /api/chosen-routes:", err);
    res.status(500).json({ error: "Ошибка сохранения выбранного маршрута" });
  }
});

// Роль администратора: блокировка / разблокировка пользователя
app.patch("/api/users/:id/block", authenticate, authorizeRoles("ADMIN"), async (req, res) => {
  try {
    const targetUserId = Number(req.params.id);
    const { isBlocked } = req.body || {};

    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      return res.status(400).json({ error: "Некорректный ID пользователя" });
    }

    if (typeof isBlocked !== "boolean") {
      return res.status(400).json({ error: "Поле isBlocked должно быть true или false" });
    }

    if (req.user.userId === targetUserId && isBlocked) {
      return res.status(400).json({ error: "Нельзя заблокировать собственный аккаунт" });
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { isBlocked, sessionVersion: { increment: 1 } },
      select: { id: true, email: true, role: true, isBlocked: true },
    });

    return res.json({
      message: isBlocked ? "Пользователь заблокирован" : "Пользователь разблокирован",
      user: updatedUser,
    });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Пользователь не найден" });
    }
    console.error("Ошибка PATCH /api/users/:id/block:", err);
    return res.status(500).json({ error: "Ошибка сервера при изменении статуса блокировки" });
  }
});

// Роль сотрудника: изменение данных аэропорта (cityName, countryName, airportCode)
app.patch("/api/airports/:id", authenticate, authorizeRoles("EMPLOYEE"), async (req, res) => {
  try {
    const airportId = Number(req.params.id);
    const { cityName, countryName, airportCode } = req.body || {};

    if (!Number.isInteger(airportId) || airportId <= 0) {
      return res.status(400).json({ error: "Некорректный ID аэропорта" });
    }

    const dataToUpdate = {};
    if (typeof cityName === "string" && cityName.trim()) {
      dataToUpdate.cityName = cityName.trim();
    }
    if (typeof countryName === "string" && countryName.trim()) {
      dataToUpdate.countryName = countryName.trim();
    }
    if (typeof airportCode === "string" && airportCode.trim()) {
      dataToUpdate.airportCode = airportCode.trim().toUpperCase();
    }

    if (Object.keys(dataToUpdate).length === 0) {
      return res.status(400).json({ error: "Передай хотя бы одно поле для обновления" });
    }

    const updatedAirport = await prisma.airport.update({
      where: { id: airportId },
      data: dataToUpdate,
    });

    return res.json({
      message: "Данные аэропорта обновлены",
      airport: updatedAirport,
    });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Аэропорт не найден" });
    }
    console.error("Ошибка PATCH /api/airports/:id:", err);
    return res.status(500).json({ error: "Ошибка сервера при обновлении аэропорта" });
  }
});

require("./course")(app, prisma, authenticate, authorizeRoles);

app.listen(PORT, process.env.LISTEN_HOST || "127.0.0.1", () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});