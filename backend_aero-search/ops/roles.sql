-- Запускает владелец БД через psql. Пароли задаются отдельно через \password.
CREATE ROLE aero_web LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE aero_backup LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO aero_web, aero_backup;
GRANT SELECT ON "User","Airport","Airline","Flight","SearchPrice","SearchHistory","ChosenRoute" TO aero_web;
GRANT INSERT ON "User","Airport","Airline","Flight","SearchPrice","SearchHistory","ChosenRoute" TO aero_web;
GRANT UPDATE ("isBlocked","passwordHash","updatedAt","sessionVersion") ON "User" TO aero_web;
GRANT UPDATE ("cityName","countryName","airportCode") ON "Airport" TO aero_web;
GRANT UPDATE ("departureDate") ON "SearchPrice" TO aero_web;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO aero_web;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO aero_backup;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO aero_backup;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO aero_backup;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO aero_backup;
