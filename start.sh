#!/usr/bin/env bash
set -eu
root=$(cd -- "$(dirname -- "$0")" && pwd)
if ! pg_isready -q -h 127.0.0.1 -p 55464; then
  /usr/lib/postgresql/16/bin/pg_ctl -D "$root/.local/pgdata" -l "$root/.local/postgres.log" start
fi
cd "$root/air_space_up"
PORT=5010 node server/index.js &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
AERO_API_PORT=5010 npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
