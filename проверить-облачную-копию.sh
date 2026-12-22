#!/usr/bin/env bash
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
rclone=(.local/rclone-package/usr/bin/rclone --config "$PWD/.local/yandex.conf")
cloud="aero-yandex:Курсовая-Авиапоиск/Резервные-копии"
name=$("${rclone[@]}" lsf "$cloud" --files-only --max-depth 1 --include 'aero-*.dump' | LC_ALL=C sort | tail -1)
[[ "$name" =~ ^aero-[0-9]{8}T[0-9]{15}Z\.dump$ ]] || { echo 'Архив для восстановления не найден'; exit 1; }
dir=$(mktemp -d "$PWD/.local/restore.XXXXXXXX")
"${rclone[@]}" copyto "$cloud/$name" "$dir/$name"
if [[ -f ".local/backups/$name" ]]; then cmp ".local/backups/$name" "$dir/$name"; fi
export PGHOST=127.0.0.1 PGPORT=55464 PGUSER=aero_owner
PGPASSWORD=$(<.local/owner-password)
export PGPASSWORD
db="aero_demo_$(date -u +%Y%m%d_%H%M%S)_$$"
createdb -T template0 "$db"
pg_restore --single-transaction --exit-on-error --no-owner --no-acl -d "$db" "$dir/$name"
manifest=backend_aero-search/ops/manifest.sql
psql -XAt -v ON_ERROR_STOP=1 -d "$db" -f "$manifest" > "$dir/restored.txt"
psql -XAt -v ON_ERROR_STOP=1 -d aero_search_db -f "$manifest" > "$dir/current.txt"
echo "Архив $name восстановлен в отдельную БД $db."
if diff -u "$dir/current.txt" "$dir/restored.txt"; then
  echo 'Данные таблиц, состояния последовательностей и результаты проверок целостности совпали.'
else
  echo 'Содержимое отличается от текущей рабочей базы. Для демонстрации создайте свежий архив и повторите проверку до следующих изменений данных.'
  exit 1
fi
