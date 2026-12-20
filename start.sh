#!/bin/bash
set -e

if [ -z "$VNC_PASSWORD" ]; then
  echo "VNC_PASSWORD is not set. Refusing to start an open browser." >&2
  exit 1
fi

# Virtual screen
Xvfb :99 -screen 0 1280x800x24 &
sleep 2

# VNC server on the virtual screen, only reachable from inside the container
x11vnc -storepasswd "$VNC_PASSWORD" /tmp/vncpass >/dev/null 2>&1
x11vnc -display :99 -rfbauth /tmp/vncpass -forever -shared -localhost -rfbport 5900 -quiet &

# Web viewer (noVNC) on the port Railway gives us
websockify --web /usr/share/novnc "${PORT:-6080}" localhost:5900 &

# The browser itself (stays in the foreground)
exec node view.js
