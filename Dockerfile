FROM mcr.microsoft.com/playwright:v1.49.0-jammy
WORKDIR /app
COPY package.json run.js ./
RUN npm install
COPY ext ./ext
CMD ["xvfb-run","-a","node","run.js"]
