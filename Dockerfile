FROM mcr.microsoft.com/playwright:v1.49.1-noble

RUN apt-get update && apt-get install -y --no-install-recommends \
      xvfb x11vnc novnc websockify \
    && rm -rf /var/lib/apt/lists/* \
    && ln -sf /usr/share/novnc/vnc.html /usr/share/novnc/index.html

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY view.js start.sh ./
RUN chmod +x start.sh

ENV DISPLAY=:99
CMD ["./start.sh"]
