FROM mcr.microsoft.com/playwright:v1.66.1-jammy

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ENTRYPOINT ["npx", "playwright", "test"]