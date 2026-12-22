-- По одной детерминированной строке на каждую таблицу и последовательность.
SELECT format(
  'SELECT %L, count(*), md5(coalesce(string_agg(to_jsonb(t)::text, chr(10) ORDER BY to_jsonb(t)::text COLLATE "C"),'''')) FROM %I.%I t',
  tablename,schemaname,tablename)
FROM pg_tables WHERE schemaname='public' ORDER BY tablename
\gexec
SELECT format('SELECT %L, last_value, is_called FROM %I.%I',sequencename,schemaname,sequencename)
FROM pg_sequences WHERE schemaname='public' ORDER BY sequencename
\gexec
SELECT 'unvalidated constraints',count(*) FROM pg_constraint WHERE connamespace='public'::regnamespace AND NOT convalidated;
SELECT 'invalid indexes',count(*) FROM pg_index WHERE indrelid IN (SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace) AND NOT indisvalid;
