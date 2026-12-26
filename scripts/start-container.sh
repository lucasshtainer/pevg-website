#!/bin/sh
# The attached disk may belong to root. Hand it to the limited "node" user,
# then run the site as that user. If the host does not allow that, run as is.
dir="${DATA_DIR:-/var/data}"
as_node="setpriv --reuid=node --regid=node --init-groups"
if [ "$(id -u)" = 0 ] && $as_node true 2>/dev/null; then
  if [ -d "$dir" ]; then chown -R node:node "$dir" 2>/dev/null; fi
  if [ ! -d "$dir" ] || $as_node test -w "$dir"; then
    export HOME=/home/node
    exec $as_node sh "$0"
  fi
fi

node --import tsx scripts/migrate.ts
status=$?
if [ "$status" = 3 ]; then exec node scripts/setup-notice.mjs; fi
if [ "$status" != 0 ]; then exit "$status"; fi
node --import tsx scripts/disk-db.ts || exit 1
# exec, and no npm in between, so the host's stop signal reaches the site.
exec node node_modules/next/dist/bin/next start
