#!/usr/bin/env bash
set -eu
umask 077
cd -- "$(dirname -- "$0")"
rclone=.local/rclone-package/usr/bin/rclone
config="$PWD/.local/yandex.conf"
if [[ ! -x "$rclone" ]]; then
  mkdir -p .local/rclone-package
  ( cd .local/rclone-package && apt-get download rclone && dpkg-deb -x rclone*.deb . )
fi
if ! "$rclone" --config "$config" listremotes | grep -Fxq 'aero-yandex:'; then
  "$rclone" --config "$config" config create aero-yandex yandex >/dev/null
fi
"$rclone" --config "$config" mkdir 'aero-yandex:Курсовая-Авиапоиск/Резервные-копии'
touch .local/yandex.enabled
echo 'Диск подключён. В приложении откройте Сервисы → Резервные копии → Создать копию.'
