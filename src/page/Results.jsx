import { useState, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import airline from "../assets/airline.png";
import airline2 from "../assets/airline2.png";


// Форматирование времени (например, "2026-10-12T11:00:00Z" -> "11:00")
const formatTime = (isoString) => {
  if (!isoString) return "--:--";
  const date = new Date(isoString);
  return date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
};

// Форматирование даты ("12 окт.")
const formatDate = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
};

// Форматирование длительности в минутах (475 -> "7ч 55м")
const formatDuration = (minutes) => {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}ч ${m}м`;
};

// Подпись пересадок
const getTransfersText = (transfers) => {
  if (!transfers || transfers === 0) return "Прямой рейс";
  if (transfers === 1) return "1 пересадка";
  if (transfers < 5) return `${transfers} пересадки`;
  return `${transfers} пересадок`;
};

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuth, setIsAuth } = useContext(AuthContext);

  // Данные, пришедшие со страницы поиска
  const offers = location.state?.offers || [];
  const searchParams = location.state?.searchParams || {};

  // Состояние для направления в верхней шапке (берем из searchParams или первого билета)
  const [origin, setOrigin] = useState(
    searchParams.origin || offers[0]?.origin || "MOW"
  );
  const [destination, setDestination] = useState(
    searchParams.destination || offers[0]?.destination || "LED"
  );
  const [isEditingRoute, setIsEditingRoute] = useState(false);

  // Какая карточка сейчас раскрыта по кнопке "Подробнее"
  const [expandedIndex, setExpandedIndex] = useState(null);

  const departureLabel = searchParams.departureDate || formatDate(offers[0]?.departure_at) || "Дата вылета";
  const returnLabel = searchParams.returnDate || formatDate(offers[0]?.return_at) || "";
  const passengersLabel = searchParams.passengers || "1 пассажир, Эконом";

  const toggleDetails = (index) => {
    setExpandedIndex((prev) => (prev === index ? null : index));
  };

  // Поменять местами Откуда и Куда
  const handleSwapRoute = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  // Применить новое направление
  const handleApplyRoute = (e) => {
    e.preventDefault();
    setIsEditingRoute(false);
    // Переходим на главную с уже подставленными кодами ИЛИ вызываем здесь твой fetch к API
    navigate("/", { state: { origin, destination } });
  };

  // Выбор билета
  // Выбор билета
  const handleSelectTicket = async (offer) => {
    const savedUser = JSON.parse(sessionStorage.getItem("user") || "null");

    if (!isAuth && !savedUser?.id) {
      navigate("/login");
      return;
    }

    const payload = {
      userId: savedUser?.id,
      airline: offer.airline,
      flight_number: offer.flight_number,
      origin: offer.origin || origin,
      origin_airport: offer.origin_airport || offer.origin || origin,
      destination: offer.destination || destination,
      destination_airport:
        offer.destination_airport || offer.destination || destination,
      departure_at: offer.departure_at,
      duration: offer.duration,
      price: offer.price,
    };

    try {
      const response = await fetch("http://localhost:5000/api/chosen-routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        sessionStorage.removeItem("user");
        setIsAuth(false);
        navigate("/login");
        return;
      }

      const rawText = await response.text();
      console.log("Статус ответа:", response.status);

      try {
        const data = JSON.parse(rawText);
        console.log("Ответ /api/chosen-routes:", data);
      } catch {
        console.log("Сервер вернул не JSON:", rawText);
      }
    } catch (error) {
      console.error("Ошибка сети при отправке выбранного билета:", error);
    }

    if (offer.link) {
      window.open(`https://www.aviasales.ru${offer.link}`, "_blank");
    }
  };

  return (
    <div className="flex flex-col min-h-screen w-full bg-surface text-text-primary">
      {/* Верхняя строка */}
      <div className="w-full bg-primary text-text-on-dark px-6 py-3 shadow-sm">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Направление (обычный вид или редактирование) */}
            {isEditingRoute ? (
              <form
                onSubmit={handleApplyRoute}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                  placeholder="Откуда"
                  className="w-28 px-3 py-1.5 rounded-lg bg-white text-text-primary text-sm font-semibold outline-none"
                />
                <button
                  type="button"
                  onClick={handleSwapRoute}
                  title="Поменять местами"
                  className="px-2 py-1 text-white/80 hover:text-white cursor-pointer"
                >
                  ⇄
                </button>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value.toUpperCase())}
                  placeholder="Куда"
                  className="w-28 px-3 py-1.5 rounded-lg bg-white text-text-primary text-sm font-semibold outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-primary-after hover:bg-primary-hover text-white text-sm font-medium cursor-pointer"
                >
                  Найти
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingRoute(false)}
                  className="px-2 py-1.5 text-sm text-white/75 hover:text-white cursor-pointer"
                >
                  Отмена
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 font-bold text-lg">
                <img
                  className="h-6 w-6 object-contain"
                  src={airline}
                  alt="airline"
                />
                <span>{origin}</span>
                <span className="text-white/60">&mdash;</span>
                <span>{destination}</span>
              </div>
            )}

            <div className="hidden sm:block h-6 w-px bg-white/25" />

            {/* Даты */}
            <div className="flex items-center gap-1.5 text-sm text-white/90">
              <span>{departureLabel}</span>
              {returnLabel && (
                <>
                  <span>&mdash;</span>
                  <span>{returnLabel}</span>
                </>
              )}
            </div>

            <div className="hidden sm:block h-6 w-px bg-white/25" />

            {/* Пассажиры */}
            <div className="text-sm text-white/90">{passengersLabel}</div>
          </div>

          {/* Кнопка "Изменить поиск" */}
          {!isEditingRoute && (
            <button
              onClick={() => setIsEditingRoute(true)}
              className="px-5 py-2 rounded-xl bg-primary-after hover:bg-primary-hover text-white text-sm font-medium transition cursor-pointer"
            >
              Изменить поиск
            </button>
          )}
        </div>
      </div>

      {/* Список билетов */}
      <div className="max-w-5xl w-full mx-auto p-6 flex flex-col gap-5">
        <p className="text-sm text-text-secondary">
          Найдено билетов: <span className="font-semibold text-text-primary">{offers.length}</span>
        </p>

        {offers.length === 0 ? (
          <div className="bg-surface-container rounded-xl p-10 text-center shadow-md border border-outline/40">
            <p className="text-lg font-semibold mb-2">Билеты не найдены</p>
            <p className="text-sm text-text-secondary mb-5">
              Попробуйте изменить направление или даты перелёта.
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-6 py-2.5 rounded-xl bg-primary-after hover:bg-primary-hover text-white font-medium cursor-pointer"
            >
              Вернуться к поиску
            </button>
          </div>
        ) : (
          offers.map((offer, index) => {
            const transfersCount = offer.transfers ?? 0;
            const isDirect = transfersCount === 0;
            const isExpanded = expandedIndex === index;

            // Время прилёта: если API не отдало arrival_at, считаем от departure_at + duration
            const arrivalIso =
              offer.arrival_at ||
              (offer.departure_at && offer.duration
                ? new Date(
                  new Date(offer.departure_at).getTime() + offer.duration * 60000
                ).toISOString()
                : null);

            return (
              <div
                key={offer.id || `${offer.flight_number}-${index}`}
                className="bg-surface-container rounded-xl shadow-md border border-outline/30 overflow-hidden transition"
              >
                {/* Основная часть карточки */}
                <div className="flex flex-col md:flex-row items-center justify-between p-6 gap-6">
                  {/* Авиакомпания */}
                  <div className="flex items-center gap-3 w-full md:w-44 shrink-0">
                    <div className="h-12 w-12 rounded-full bg-surface flex items-center justify-center border border-outline/30 overflow-hidden shrink-0">
                      <img
                        className="h-8 w-8 object-contain"
                        src={
                          offer.airline
                            ? `https://pics.avs.io/80/80/${offer.airline}.png`
                            : airline
                        }
                        alt={offer.airline || "Airline"}
                      />
                    </div>
                    <div>
                      <p className="font-bold text-text-primary leading-tight">
                        {offer.airline_name || offer.airline || "Авиакомпания"}
                      </p>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {offer.flight_number ? `Рейс ${offer.flight_number}` : "Эконом"}
                      </p>
                    </div>
                  </div>

                  {/* Маршрут: Вылет — Линия — Прилёт */}
                  <div className="flex flex-1 items-center justify-between w-full gap-4">
                    {/* Вылет */}
                    <div className="text-left min-w-24">
                      <p className="text-2xl font-bold text-text-primary">
                        {formatTime(offer.departure_at)}
                      </p>
                      <p className="text-sm font-semibold text-text-primary">
                        {offer.origin_airport || offer.origin}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {formatDate(offer.departure_at)}
                      </p>
                    </div>

                    {/* Центр: длительность и пересадки */}
                    <div className="flex-1 flex flex-col items-center px-2">
                      <p className="text-xs text-text-secondary mb-1">
                        {formatDuration(offer.duration)}
                      </p>

                      <div className="flex items-center w-full max-w-48">
                        <div className="h-px flex-1 bg-outline" />
                        {isDirect ? (
                          <img
                            className="w-4 h-4 mx-2 object-contain"
                            src={airline2}
                            alt="direct"
                          />
                        ) : (
                          <span className="w-2.5 h-2.5 mx-2 rounded-full bg-error shrink-0" />
                        )}
                        <div className="h-px flex-1 bg-outline" />
                      </div>

                      <p
                        className={`text-xs font-medium mt-1 ${isDirect ? "text-primary-after" : "text-error"
                          }`}
                      >
                        {getTransfersText(transfersCount)}
                        {!isDirect && offer.transfer_airport
                          ? ` (${offer.transfer_airport})`
                          : ""}
                      </p>
                    </div>

                    {/* Прилёт */}
                    <div className="text-right min-w-24">
                      <p className="text-2xl font-bold text-text-primary">
                        {formatTime(arrivalIso)}
                      </p>
                      <p className="text-sm font-semibold text-text-primary">
                        {offer.destination_airport || offer.destination}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {formatDate(arrivalIso)}
                      </p>
                    </div>
                  </div>

                  {/* Разделитель */}
                  <div className="hidden md:block self-stretch w-px bg-outline/50" />

                  {/* Цена и кнопки */}
                  <div className="flex flex-col items-end justify-between w-full md:w-44 shrink-0">
                    <div className="text-right mb-3">
                      <p className="text-2xl font-bold text-text-primary">
                        {offer.price?.toLocaleString("ru-RU")} ₽
                      </p>
                      <p className="text-xs text-text-secondary">
                        Итого за 1 взрослого
                      </p>
                    </div>

                    <button
                      onClick={() => handleSelectTicket(offer)}
                      className="w-full py-2.5 rounded-xl bg-primary-after hover:bg-primary-hover text-white font-medium transition cursor-pointer"
                    >
                      Выбрать
                    </button>

                    <button
                      onClick={() => toggleDetails(index)}
                      className="w-full mt-2 text-xs font-medium text-primary-after hover:underline cursor-pointer"
                    >
                      {isExpanded ? "Свернуть ▲" : "Подробнее ▼"}
                    </button>
                  </div>
                </div>

                {/* Раскрывающийся блок "Подробнее" */}
                {isExpanded && (
                  <div className="border-t border-outline/40 bg-surface/60 px-6 py-4 flex flex-col sm:flex-row justify-between gap-4 text-sm">
                    {/* Таймлайн маршрута */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
                        <span className="font-semibold">
                          {formatTime(offer.departure_at)}
                        </span>
                        <span>• {offer.origin_airport || offer.origin}</span>
                        <span className="text-text-secondary text-xs">
                          ({formatDate(offer.departure_at)})
                        </span>
                      </div>

                      {!isDirect && (
                        <div className="ml-1 pl-4 border-l-2 border-dashed border-error/50 py-1">
                          <div className="inline-block bg-error/10 text-error text-xs font-medium px-3 py-1 rounded-lg">
                            {getTransfersText(transfersCount)}
                            {offer.transfer_airport
                              ? ` в ${offer.transfer_airport}`
                              : ""}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
                        <span className="font-semibold">
                          {formatTime(arrivalIso)}
                        </span>
                        <span>• {offer.destination_airport || offer.destination}</span>
                        <span className="text-text-secondary text-xs">
                          ({formatDate(arrivalIso)})
                        </span>
                      </div>
                    </div>

                    {/* Краткая инфа справа */}
                    <div className="flex flex-col justify-center sm:items-end text-xs text-text-secondary gap-1">
                      <p>
                        Авиакомпания:{" "}
                        <span className="font-medium text-text-primary">
                          {offer.airline_name || offer.airline || "—"}
                        </span>
                      </p>
                      {offer.flight_number && (
                        <p>
                          Номер рейса:{" "}
                          <span className="font-medium text-text-primary">
                            {offer.flight_number}
                          </span>
                        </p>
                      )}
                      {offer.duration && (
                        <p>
                          В пути:{" "}
                          <span className="font-medium text-text-primary">
                            {formatDuration(offer.duration)}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Results;