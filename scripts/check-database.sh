#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Run on an empty cluster with no network, host mounts or persistent storage.
cat test/database/local-auth.sql supabase/migrations/*.sql test/database/reading-sync.sql |
  docker run --rm -i --network none --user postgres postgres:17.12-alpine sh -ec '
    initdb -D /tmp/db -A trust -U postgres --no-locale -E UTF8 >/dev/null
    pg_ctl -D /tmp/db -l /tmp/log -o "-k /tmp -c listen_addresses=" -w start
    psql -X -h /tmp -U postgres -v ON_ERROR_STOP=1
  '
