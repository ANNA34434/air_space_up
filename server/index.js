const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const { getLocationInfo, getAirlineName } = require("./dictionaries");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");

// const { PrismaClient } = require("./generated/prisma"); // или "@prisma/client", если не меняла output в schema.prisma
// const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_key";

app.use(
  cors({
    origin: "http://localhost:5173", // порт фронтенда
    credentials: true,
  })
);
app.use(cookieParser());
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

app.post("/api/users", async (req, res) => {
  try {
    const { lastName, firstName, patronymic, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Не хватает email или пароля" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // const user = await prisma.user.create({
    //   data: {
    //     email,
    //     passwordHash,
    //     lastName: lastName || null,
    //     firstName: firstName || null,
    //     patronymic: patronymic || null,
    //   },
    // });

    // ЗАГЛУШКА
    const user = {
      id: Date.now(),
      email,
      lastName: lastName || null,
      firstName: firstName || null,
      patronymic: patronymic || null,
      role: "CLIENT",
    };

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

    // const user = await prisma.user.findUnique({
    //   where: { email },
    // });

    // ЗАГЛУШКА
    const mockPasswordHash = await bcrypt.hash(password, 10);
    const user = {
      id: 1,
      email,
      passwordHash: mockPasswordHash,
      lastName: "Тест",
      firstName: "Пользователь",
      patronymic: null,
      role: "CLIENT", // на Windows можно временно поменять на "ADMIN" или "EMPLOYEE" для проверки ролей
      isBlocked: false,
    };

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
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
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
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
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

    // const user = await prisma.user.findUnique({
    //   where: { id: req.user.userId },
    // });

    // if (!user) {
    //   return res.status(404).json({ error: "Пользователь не найден" });
    // }

    // const isOldPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);
    // if (!isOldPasswordValid) {
    //   return res.status(401).json({ error: "Неверный текущий пароль" });
    // }

    // const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // await prisma.user.update({
    //   where: { id: user.id },
    //   data: { passwordHash: newPasswordHash },
    // });

    // ЗАГЛУШКА
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    console.log("Заглушка смены пароля для userId:", req.user.userId, "новый хеш:", newPasswordHash);

    return res.json({ message: "Пароль успешно изменён" });
  } catch (err) {
    console.error("Ошибка POST /api/auth/change-password:", err);
    return res.status(500).json({ error: "Ошибка сервера при смене пароля" });
  }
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

// Проверка авторизации по cookie
const authenticate = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: "Необходима авторизация" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;

    // const dbUser = await prisma.user.findUnique({
    //   where: { id: decoded.userId },
    //   select: { id: true, role: true, isBlocked: true },
    // });
    // if (!dbUser) {
    //   return res.status(401).json({ error: "Пользователь не найден" });
    // }
    // if (dbUser.isBlocked) {
    //   return res.status(403).json({ error: "Учётная запись заблокирована" });
    // }
    // req.user = { userId: dbUser.id, role: dbUser.role };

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

    // Не даём админу случайно заблокировать самого себя
    if (req.user.userId === targetUserId && isBlocked) {
      return res.status(400).json({ error: "Нельзя заблокировать собственный аккаунт" });
    }
    // const updatedUser = await prisma.user.update({
    //   where: { id: targetUserId },
    //   data: { isBlocked },
    //   select: { id: true, email: true, role: true, isBlocked: true },
    // });
    // return res.json({
    //   message: isBlocked ? "Пользователь заблокирован" : "Пользователь разблокирован",
    //   user: updatedUser,
    // });

    console.log("ADMIN блокировка пользователя:", { targetUserId, isBlocked });
    return res.json({
      message: isBlocked
        ? "Заглушка: пользователь заблокирован"
        : "Заглушка: пользователь разблокирован",
      user: { id: targetUserId, isBlocked },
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
    // const updatedAirport = await prisma.airport.update({
    //   where: { id: airportId },
    //   data: dataToUpdate,
    // });
    // return res.json({
    //   message: "Данные аэропорта обновлены",
    //   airport: updatedAirport,
    // });

    console.log("EMPLOYEE обновление аэропорта:", { airportId, dataToUpdate });
    return res.json({
      message: "Заглушка: данные аэропорта обновлены",
      airport: { id: airportId, ...dataToUpdate },
    });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Аэропорт не найден" });
    }
    console.error("Ошибка PATCH /api/airports/:id:", err);
    return res.status(500).json({ error: "Ошибка сервера при обновлении аэропорта" });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
