#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
state=${BACKUP_STATE:-"$HOME/.local/state/aero-backup"}
mkdir -p "$state"
log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >> "$state/backup.log"; }
step="настройки подключения"
tmp=
cleanup() {
  rc=$?
  if [[ -n "$tmp" ]]; then rm -f -- "$tmp"; fi
  if ((rc)); then log "ОШИБКА: $step"; fi
}
trap cleanup EXIT
exec 9>"$state/run.lock"
flock -n 9 || { step="другая операция уже выполняется"; exit 1; }
if [[ -f "${BACKUP_CONFIG:-$HOME/.config/aero-backup.conf}" ]]; then
  source "${BACKUP_CONFIG:-$HOME/.config/aero-backup.conf}"
fi
: "${PGDATABASE:?Укажите PGDATABASE}"
export PGDATABASE PGHOST PGPORT PGUSER PGPASSFILE
name="aero-$(date -u +%Y%m%dT%H%M%S%NZ).dump"
log "СТАРТ $name"
step="создание архива $name"
tmp=$(mktemp "$state/.partial.XXXXXX")
pg_dump --no-password --format=custom --file="$tmp"
pg_restore --list "$tmp" >/dev/null
mv -- "$tmp" "$state/$name"
tmp=
log "ЛОКАЛЬНАЯ КОПИЯ $name"
find "$state" -maxdepth 1 -type f -name 'aero-*.dump' -mmin +10080 -delete
root=$(cd -- "$(dirname -- "$0")/../../.." && pwd)
if [[ -f "$root/.local/yandex.enabled" ]]; then
  step="передача на Яндекс Диск"
  rclone=("$root/.local/rclone-package/usr/bin/rclone" --config "$root/.local/yandex.conf")
  cloud="aero-yandex:Курсовая-Авиапоиск/Резервные-копии"
  "${rclone[@]}" copyto "$state/$name" "$cloud/$name"
  step="проверка содержимого облачной копии"
  "${rclone[@]}" cat "$cloud/$name" | cmp -s "$state/$name" -
  step="ротация архивов на Яндекс Диске"
  "${rclone[@]}" delete "$cloud" --max-depth 1 --min-age 7d --include 'aero-????????T?????????*Z.dump'
  log "УСПЕХ Яндекс Диск $name"
  exit 0
fi
step="удалённый узел не настроен"
[[ -n "${BACKUP_HOST:-}" && -n "${BACKUP_DIR:-}" ]]
step="некорректный SSH-адрес или каталог"
[[ "$BACKUP_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9@._-]*$ && "$BACKUP_DIR" =~ ^/[a-zA-Z0-9._/-]+$ && "$BACKUP_DIR" != *..* ]]
step="передача или ротация на удалённом узле"
ssh_opts=(-o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=10)
scp "${ssh_opts[@]}" "$state/$name" "$BACKUP_HOST:$BACKUP_DIR/.$name.partial"
ssh "${ssh_opts[@]}" "$BACKUP_HOST" "cd '$BACKUP_DIR' && chmod 600 '.$name.partial' && mv '.$name.partial' '$name' && find . -maxdepth 1 -type f -name 'aero-*.dump' -mmin +10080 -delete"
log "УСПЕХ $name"
