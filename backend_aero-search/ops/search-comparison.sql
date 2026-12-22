-- Для воспроизводимого сравнения обе выборки используют один снимок.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT "airportCode","cityName" FROM "Airport" WHERE document @@ plainto_tsquery('russian','Москвы') ORDER BY 1;
SELECT "airportCode","cityName" FROM "Airport" WHERE concat_ws(' ',"cityName","countryName","airportCode") ILIKE '%Москвы%' ORDER BY 1;
EXPLAIN (ANALYZE,BUFFERS) SELECT id FROM "Airport" WHERE document @@ plainto_tsquery('russian','Москвы');
EXPLAIN (ANALYZE,BUFFERS) SELECT id FROM "Airport" WHERE concat_ws(' ',"cityName","countryName","airportCode") ILIKE '%Москвы%';
COMMIT;
