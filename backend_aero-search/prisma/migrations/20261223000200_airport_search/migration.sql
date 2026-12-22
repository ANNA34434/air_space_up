BEGIN;
ALTER TABLE "Airport" ADD COLUMN document tsvector;
CREATE FUNCTION airport_document() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.document := setweight(to_tsvector('russian', NEW."cityName"), 'A') ||
    setweight(to_tsvector('russian', NEW."countryName"), 'B') ||
    setweight(to_tsvector('simple', NEW."airportCode"), 'A');
  RETURN NEW;
END;
$$;
CREATE TRIGGER airport_document_update BEFORE INSERT OR UPDATE ON "Airport"
FOR EACH ROW EXECUTE FUNCTION airport_document();
UPDATE "Airport" SET "cityName" = "cityName";
ALTER TABLE "Airport" ALTER COLUMN document SET NOT NULL;
CREATE INDEX airport_document_gin ON "Airport" USING gin(document);
COMMIT;
