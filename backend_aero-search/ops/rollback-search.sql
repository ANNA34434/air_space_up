BEGIN;
DROP INDEX airport_document_gin;
DROP TRIGGER airport_document_update ON "Airport";
DROP FUNCTION airport_document();
ALTER TABLE "Airport" DROP COLUMN document;
COMMIT;
