const LOCATIONS = {
    MOW: { cityName: "Москва", countryName: "Россия" },
    SVO: { cityName: "Москва", countryName: "Россия" },
    DME: { cityName: "Москва", countryName: "Россия" },
    LED: { cityName: "Санкт-Петербург", countryName: "Россия" },
    AER: { cityName: "Сочи", countryName: "Россия" },
    KZN: { cityName: "Казань", countryName: "Россия" },
    IST: { cityName: "Стамбул", countryName: "Турция" },
    TYO: { cityName: "Токио", countryName: "Япония" },
    NRT: { cityName: "Токио", countryName: "Япония" },
};

const AIRLINES = {
    SU: "Аэрофлот",
    S7: "S7 Airlines",
    DP: "Победа",
    U6: "Уральские авиалинии",
    FV: "Россия",
    HU: "Hainan Airlines",
    TK: "Turkish Airlines",
    EK: "Emirates",
    LH: "Lufthansa",
};

function getLocationInfo(code) {
    if (!code) {
        return { cityName: "Неизвестно", countryName: "Не указана" };
    }
    const normalized = String(code).trim().toUpperCase();
    return (
        LOCATIONS[normalized] || {
            cityName: normalized,
            countryName: "Не указана",
        }
    );
}

function getAirlineName(code) {
    if (!code) {
        return "Неизвестная авиакомпания";
    }
    const normalized = String(code).trim().toUpperCase();
    return AIRLINES[normalized] || normalized;
}

module.exports = {
    LOCATIONS,
    AIRLINES,
    getLocationInfo,
    getAirlineName,
};