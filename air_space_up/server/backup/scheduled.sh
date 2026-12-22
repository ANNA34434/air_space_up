#!/usr/bin/env bash
set -eu
root=$(cd -- "$(dirname -- "$0")/../../.." && pwd)
export BACKUP_STATE="${BACKUP_STATE:-$root/.local/backups}"
export BACKUP_CONFIG="${BACKUP_CONFIG:-$root/.local/backup.conf}"
exec "$root/air_space_up/server/backup/run.sh"
