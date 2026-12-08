import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

const API_TOKEN = import.meta.env.VITE_TRAVELPAYOUTS_TOKEN;

export const useSearch = () => {
  const navigate = useNavigate();

  const [cities, setCites] = useState([]);
  const [openFrom, setOpenFrom] = useState(false);
  const [openTo, setOpenTo] = useState(false);
  const [queryFrom, setQueryFrom] = useState("");
  const [queryTo, setQueryTo] = useState("");
  const [startDay, setStartDay] = useState(null);
  const [endDay, setEndDay] = useState(null);
  const [passengerSelection, setPassengerSelection] = useState({
    // serviceClass: "economy",
    serviceClass: "эконом",
    adults: 1,
    children: 0,
    infants: 0,
  });
  const [openDialog, setOpenDialog] = useState(false);
  const dialogRef = useRef(null);

  const [fromFocused, setFromFocused] = useState(false);
  const [toFocused, setToFocused] = useState(false);
  const [selectedFromId, setSelectedFromId] = useState(null);
  const [selectedToId, setSelectedToId] = useState(null);
  const originInputRef = useRef(null);
  const destinationInputRef = useRef(null);
  const dateInputRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          "https://api.travelpayouts.com/data/ru/cities.json",
        );

        if (!response.ok) {
          throw new Error(`Ошибка сети: ${response.status}`);
        }

        const data = await response.json();

        setCites(data);

        console.log("Загруженные города:", data);
      } catch (error) {
        console.error("Ошибка при получении данных:", error);
      }
    };

    fetchData();
  }, []);

  const filterOne =
    cities?.filter((city) =>
      (city.name || "").toLowerCase().includes(queryFrom.toLowerCase()),
    ) || [];

  const filterTwo =
    cities?.filter((city) =>
      (city.name || "").toLowerCase().includes(queryTo.toLowerCase()),
    ) || [];

  const selectFrom = (city) => {
    setQueryFrom(city.name);
    setSelectedFromId(city.code);
    setOpenFrom(false);

    setTimeout(() => {
      destinationInputRef.current?.focus();
    }, 300);
  };

  const selectTo = (city) => {
    setQueryTo(city.name);
    setSelectedToId(city.code);
    setOpenTo(false);

    setTimeout(() => {
      dateInputRef.current?.focus();
    }, 300);
  };

  const inputDirection = () => {
    if (!queryFrom) {
      originInputRef.current?.focus();
      return;
    }
    if (!queryTo) {
      destinationInputRef.current?.focus();
    }
  };

  const handleDestinations = (cityName) => {
    setQueryTo(cityName);

    // Ищем город в массиве по названию и сохраняем его IATA-код
    const found = cities.find(
      (c) => c.name?.toLowerCase() === cityName?.toLowerCase(),
    );
    if (found) {
      setSelectedToId(found.code);
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    setTimeout(() => {
      inputDirection();
    }, 300);
  };

  const handleKeyDown = (e, nextRef, isOpen, suggestions, onSelect) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen && suggestions?.length > 0) {
        onSelect(suggestions[0]);
        nextRef?.current?.focus();
      } else {
        nextRef?.current?.focus();
      }
    }
  };

  const handleSwap = () => {
    setQueryFrom(queryTo);
    setQueryTo(queryFrom);
    setSelectedFromId(selectedToId);
    setSelectedToId(selectedFromId);
  };

  const handleStartChange = (date) => {
    setStartDay(date);
    if (endDay && date > endDay) {
      setEndDay(null);
    }
  };

  const handleEndChange = (date) => {
    setEndDay(date);
  };

  const handleConfirmPassengerSelection = (selection) => {
    setPassengerSelection(selection);
  };

  const handleOpen = () => {
    setOpenDialog(true);
    // dialogRef.current.showModal();
  };
  const handleClose = (e) => {
    if (!e || e.target === e.currentTarget) {
      setOpenDialog(false);
    }
    // dialogRef.current.close();
  };
  useEffect(() => {
    if (!openDialog) return;

    const handleClickOutside = (e) => {
      if (dialogRef.current && !dialogRef.current.contains(e.target)) {
        setOpenDialog(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openDialog]);

  const increment = (passenger) => {
    setPassengerSelection((prev) => {
      return {
        ...prev,
        [passenger]: prev[passenger] + 1,
      };
    });
  };

  const decrement = (passenger) => {
    setPassengerSelection((prev) => {
      return {
        ...prev,
        [passenger]: Math.max(0, prev[passenger] - 1),
      };
    });
  };

  const totalPassenger =
    passengerSelection.adults +
    passengerSelection.children +
    passengerSelection.infants;

  const searchTicket = async (e) => {
    e.preventDefault();

    // 1. Автоподставляем ID, если пользователь ввел текст, но не кликнул по списку
    let finalFromId = selectedFromId;
    let finalToId = selectedToId;

    if (!finalFromId && filterOne.length > 0) {
      finalFromId = filterOne[0].code;
    }

    if (!finalToId && filterTwo.length > 0) {
      finalToId = filterTwo[0].code;
    }

    // 2. Если ID все еще нет (например, инпут пустой или город не найден) — сбрасываем запрос
    if (!finalFromId || !finalToId) {
      alert(
        "Пожалуйста, выберите корректные города вылета и назначения из списка!",
      );
      return;
    }

    const formattedStart = startDay ? format(startDay, "yyyy-MM-dd") : "";

    try {
      // 3. Отправляем гарантированно корректные finalFromId и finalToId
      const response = await fetch(
        `http://localhost:5000/api/search-tickets?origin=${finalFromId}&destination=${finalToId}&depart_date=${formattedStart}`,
      );

      const result = await response.json();
      console.log(result);

      if (!response.ok || !result.success) {
        console.error("Ошибка от API:", result);
        return;
      }

      const offers = result.data || [];
      console.log("Найденные билеты:", offers);
      fetch("http://localhost:5000/api/search-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: 1,
          exitCode: finalFromId,
          destinationCode: finalToId,
        }),
      })
        .then((res) => res.json())
        .then((result) => console.log("Ответ сервера на POST:", result))
        .catch((err) => console.error("Ошибка POST-запроса:", err));

      navigate("/result", { state: { offers } });
    } catch (error) {
      console.error("Ошибка соединения с сервером:", error);
    }
  };


  return {
    openFrom,
    setOpenFrom,
    openTo,
    setOpenTo,
    queryFrom,
    setQueryFrom,
    queryTo,
    setQueryTo,
    filterOne,
    filterTwo,
    handleSwap,
    selectFrom,
    selectTo,
    startDay,
    setStartDay,
    endDay,
    setEndDay,
    // handleDayts,
    passengerSelection,
    setPassengerSelection,
    handleConfirmPassengerSelection,
    handleOpen,
    handleClose,
    openDialog,
    setOpenDialog,
    dialogRef,
    decrement,
    increment,
    totalPassenger,
    fromFocused,
    setFromFocused,
    toFocused,
    setToFocused,
    handleStartChange,
    handleEndChange,
    searchTicket,
    handleDestinations,
    originInputRef,

    handleKeyDown,
    dateInputRef,
    destinationInputRef,

  };
};
