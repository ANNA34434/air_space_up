import { useState, useEffect, useContext } from "react";
import label from "../../assets/label.png";
import passenger from "../../assets/passenger.png";
import { AuthContext } from "../../context/AuthContext";

function Passenger() {
  const { user } = useContext(AuthContext);

  const [lastName, setLastName] = useState(user?.lastName || "");
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [patronymic, setPatronymic] = useState(user?.patronymic || "");
  const [statusMessage, setStatusMessage] = useState("");

  const [targetUserId, setTargetUserId] = useState("");
  const [airportId, setAirportId] = useState("");
  const [cityName, setCityName] = useState("");
  const [countryName, setCountryName] = useState("");

  useEffect(() => {
    setLastName(user?.lastName || "");
    setFirstName(user?.firstName || "");
    setPatronymic(user?.patronymic || "");
  }, [user]);


  const handleSaveProfile = (e) => {
    e.preventDefault();
    console.log("Данные профиля:", { lastName, firstName, patronymic });
    setStatusMessage("Данные профиля обновлены (локально)");
  };

  const handleToggleBlock = async (isBlocked) => {
    setStatusMessage("");
    try {
      const res = await fetch(
        `http://localhost:5000/api/users/${targetUserId}/block`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isBlocked: Boolean(isBlocked) }),
        }
      );
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage(data.error || "Ошибка при изменении блокировки");
        return;
      }

      setStatusMessage(data.message || "Статус блокировки изменён");
    } catch (err) {
      console.error("Ошибка блокировки:", err);
      setStatusMessage("Ошибка сети при запросе блокировки");
    }
  };

  const handleUpdateAirport = async () => {
    setStatusMessage("");
    try {
      const res = await fetch(
        `http://localhost:5000/api/airports/${airportId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ cityName, countryName }),
        }
      );
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage(data.error || "Ошибка при обновлении аэропорта");
        return;
      }

      setStatusMessage(data.message || "Аэропорт обновлён");
    } catch (err) {
      console.error("Ошибка обновления аэропорта:", err);
      setStatusMessage("Ошибка сети при обновлении аэропорта");
    }
  };
  return (
    <div className="flex flex-col items-center mt-10 gap-6">
      <form
        onSubmit={handleSaveProfile}
        className="flex flex-col w-140 min-h-130 shadow-2xl p-4 gap-5"
      >
        <div className="flex flex-col items-center">
          <div className="relative w-24 h-24">
            <div className="w-full h-full rounded-full overflow-hidden bg-gray-200">
              <img
                className="rounded-full w-full border-2 border-gray-300"
                src={passenger}
                alt="Аватар"
              />
            </div>
            <input type="file" className="hidden" id="avatar-upload" />
            <label
              className="absolute b-0 r-0 cursor-pointer -mt-10 ml-12"
              htmlFor="avatar-upload"
            >
              <img
                className="rounded-full w-10 h-10 p-1"
                src={label}
                alt="label"
              />
            </label>
          </div>
          <h2 className="font-bold text-2xl mt-2">Личный кабинет</h2>
          <p className="text-xs">Управление персональными данными</p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-xs">Фамилия</p>
            <input
              className="w-full h-12 rounded-md bg-gray-200 p-2"
              type="text"
              placeholder="Введите свою фамилию"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs">Имя</p>
            <input
              className="w-full h-12 rounded-md bg-gray-200 p-2"
              type="text"
              placeholder="Введите свое имя"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs">Отчество</p>
            <input
              className="w-full h-12 rounded-md bg-gray-200 p-2"
              type="text"
              placeholder="Введите свое отчество"
              value={patronymic}
              onChange={(e) => setPatronymic(e.target.value)}
            />
          </div>
          <button
            className="w-full h-10 text-white bg-primary-hover hover:bg-primary-after rounded-2xl mt-2"
            type="submit"
          >
            Сохранить изменения
          </button>
        </div>

        {statusMessage && (
          <p className="text-sm text-center font-medium">{statusMessage}</p>
        )}
      </form>

      {user?.role === "ADMIN" && (
        <div className="role-panel flex flex-col gap-2 p-4 shadow-md w-140">
          <h3 className="font-bold">Блокировка пользователей (ADMIN)</h3>
          <input
            type="number"
            placeholder="ID пользователя"
            value={targetUserId}
            onChange={(e) => setTargetUserId(e.target.value)}
            className="border p-2 rounded"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => handleToggleBlock(true)}>
              Заблокировать
            </button>
            <button type="button" onClick={() => handleToggleBlock(false)}>
              Разблокировать
            </button>
          </div>
        </div>
      )}

      {user?.role === "EMPLOYEE" && (
        <div className="role-panel flex flex-col gap-2 p-4 shadow-md w-140">
          <h3 className="font-bold">Изменение аэропорта (EMPLOYEE)</h3>
          <input
            type="number"
            placeholder="ID аэропорта"
            value={airportId}
            onChange={(e) => setAirportId(e.target.value)}
            className="border p-2 rounded"
          />
          <input
            type="text"
            placeholder="Город"
            value={cityName}
            onChange={(e) => setCityName(e.target.value)}
            className="border p-2 rounded"
          />
          <input
            type="text"
            placeholder="Страна"
            value={countryName}
            onChange={(e) => setCountryName(e.target.value)}
            className="border p-2 rounded"
          />
          <button type="button" onClick={handleUpdateAirport}>
            Сохранить
          </button>
        </div>
      )}
    </div>
  );
}

export default Passenger;