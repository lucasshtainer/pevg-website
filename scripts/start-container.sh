#!/bin/sh
# The attached disk may belong to root. Hand it to the limited "node" user,
# then run the site as that user. If the host does not allow that, run as is.
dir="${DATA_DIR:-/var/data}"
if [ "$(id -u)" = 0 ] && setpriv --reuid=node --regid=node --init-groups true 2>/dev/null; then
  if [ -d "$dir" ]; then chown -R node:node "$dir" 2>/dev/null; fi
  if [ ! -d "$dir" ] || setpriv --reuid=node --regid=node --init-groups test -w "$dir"; then
    export HOME=/home/node
    exec setpriv --reuid=node --regid=node --init-groups npm run start:hosted
  fi
fi
exec npm run start:hosted
