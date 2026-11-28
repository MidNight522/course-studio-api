# Course Studio — API

Бэкенд платформы учебных курсов: AdonisJS 7, PostgreSQL и авторизация через Bearer-токены.
Фронтенд находится в отдельном проекте ai-courses-frontend.

## Возможности

- Регистрация, вход, профиль с аватаром и выход с отзывом текущего токена.
- Создание, редактирование, публикация и удаление курсов и уроков.
- Роли USER, MODERATOR и ADMIN; права проверяются на сервере.
- Контент Editor.js: текст, заголовки, код, изображения, списки и checklist.
- Очистка HTML-контента и защищённая выдача изображений.
- AI-помощник через Gemini; лимиты входа, регистрации и AI-запросов.

## Требования

Node.js 24 LTS, npm и PostgreSQL. Используйте package-lock.json и npm ci.
На Node 22 загрузчик TypeScript этого проекта не поддерживается.

## Локальный запуск (PowerShell)

~~~powershell
nvm use 24.19.0
node -v
npm ci
Copy-Item .env.example .env
node ace generate:key
~~~

Создайте отдельную базу PostgreSQL и заполните .env: DB_HOST, DB_PORT, DB_USER,
DB_PASSWORD, DB_DATABASE. Укажите GEMINI_API_KEY для работы AI.
Команда generate:key записывает APP_KEY в локальный .env; не публикуйте его.
Если .env уже существует, сохраните текущие настройки вместо копирования шаблона поверх него.

~~~powershell
node ace migration:run
node ace db:seed --files=database/seeders/role_seeder.ts
npm run dev
~~~

API: http://localhost:3333/api/v1. Для локального фронтенда CORS_ORIGIN=http://localhost:3000.
Сидер создаёт роли, но не администратора и не демо-курсы.
Не меняйте роль публичной регистрацией: новые аккаунты всегда получают USER.

## Проверки

~~~powershell
npm run typecheck
npm test
npm run build
~~~

Функциональные тесты требуют отдельной локальной/тестовой PostgreSQL с применёнными
миграциями и ролями. Они откатывают тестовые записи транзакциями; тест счётчиков
лимитов удаляет только собственный случайный ключ. Не запускайте тесты на production-базе.
Для отдельной БД задайте DB_* в своём .env.test; не добавляйте этот файл в Git.

## Production без Docker

~~~powershell
npm ci
npm run build
cd build
npm ci --omit=dev
~~~

Задайте окружение хостинга: NODE_ENV=production, HOST=0.0.0.0, PORT,
APP_URL, CORS_ORIGIN, APP_KEY, SESSION_DRIVER=cookie, DB_* и GEMINI_API_KEY.
CORS_ORIGIN — точный адрес фронтенда, без пути и завершающего слеша.
Затем из build выполните:

~~~powershell
node ace.js migration:run --force
node bin/server.js
~~~

Не запускайте npm start из корня исходников: production-сервер находится внутри build.
Миграции выполняются отдельным шагом релиза после резервной копии базы.

## Docker

~~~powershell
docker build -t course-studio-api .
docker volume create course-studio-uploads
docker run --rm --name course-studio-api --env-file .env.production -p 3333:3333 -v course-studio-uploads:/app/storage course-studio-api
~~~

.env.production создаётся локально/на сервере и не коммитится. Для контейнера
HOST=0.0.0.0; DB_HOST должен быть доступен из контейнера, а не указывать на localhost.
Docker Desktop: для PostgreSQL на компьютере обычно используется host.docker.internal.
Перед запуском сервера примените миграции отдельным контейнером с тем же окружением:

~~~powershell
docker run --rm --env-file .env.production course-studio-api node ace.js migration:run --force
~~~

Изображения находятся в storage/avatars, storage/course-covers и storage/lesson-images.
Требуется постоянный диск /app/storage и резервное копирование вместе с PostgreSQL.
Локальные пользователи, курсы и изображения не переносятся автоматически при деплое.

## GitHub

Коммитятся исходники, миграции, тесты, Dockerfile, .dockerignore, package-lock.json,
.env.example и документация. Не коммитьте .env*, кроме шаблона .env.example,
node_modules, build, storage, дампы базы и приватные ключи.
.gitignore не удаляет секреты, которые уже были закоммичены: их нужно убрать из истории и заменить.

Подробнее: [DEPLOYMENT.md](DEPLOYMENT.md).
