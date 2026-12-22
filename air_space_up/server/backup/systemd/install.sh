#!/usr/bin/env bash
set -eu
here=$(cd -- "$(dirname -- "$0")" && pwd)
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$units"
cat > "$units/aero-course-backup.service" <<EOF
[Unit]
Description=Архивация учебной БД авиапоиска

[Service]
Type=oneshot
ExecStart="$here/../scheduled.sh"
EOF
install -m 644 "$here/aero-course-backup.timer" "$units/aero-course-backup.timer"
systemctl --user daemon-reload
systemctl --user enable --now aero-course-backup.timer
systemctl --user list-timers aero-course-backup.timer
