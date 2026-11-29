# Course Studio — API

**Repositories:** [Frontend](https://github.com/MidNight522/course-studio-web) · [API](https://github.com/MidNight522/course-studio-api)

A learning platform built as a personal portfolio project. Follow the instructions below to run it locally.
The API uses AdonisJS 7, PostgreSQL, and Bearer token authentication.

## Features

- Registration, sign-in, avatar uploads, and logout with current-token revocation.
- Create, edit, publish, and delete courses and lessons.
- USER, MODERATOR, and ADMIN roles with server-side authorization.
- Editor.js content: paragraphs, headings, code, images, nested lists, and checklists.
- HTML sanitization and protected image delivery.
- Gemini AI tutor and rate limits for authentication and AI requests.

## Requirements

Node.js 24 LTS, npm, and PostgreSQL. Use npm ci with package-lock.json.
The TypeScript loader requires Node.js 24 or later; Node.js 22 is not supported.
The nvm command below is only needed if you use nvm-windows. Otherwise, install Node.js 24 directly.

## Local setup (PowerShell)

```powershell
git clone https://github.com/MidNight522/course-studio-api.git
cd course-studio-api
nvm use 24.19.0
node -v
npm ci
Copy-Item .env.example .env
node ace generate:key
```

If .env already exists, keep your existing configuration instead of overwriting it.
Create a PostgreSQL database and configure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD,
and DB_DATABASE in .env. Set GEMINI_API_KEY to enable the AI tutor.
The generate:key command writes APP_KEY to your local .env file; keep this value private.

```powershell
node ace migration:run
node ace db:seed --files=database/seeders/role_seeder.ts
npm run dev
```

API base URL: http://localhost:3333/api/v1.
Use CORS_ORIGIN=http://localhost:3000 for the local frontend.
The seeder creates roles; it does not create an administrator account or demo courses.
New accounts receive the USER role and can create their own courses and lessons.
A fresh database starts with an empty catalog. Existing local courses and images are not included in this repository.
Start the [frontend](https://github.com/MidNight522/course-studio-web#readme) in a separate terminal.

## Checks

```powershell
npm run typecheck
npm test
npm run build
```

Functional tests require a separate local or test PostgreSQL database with migrations and roles applied.
Test records are rolled back using transactions. The persistent rate-limit test deletes only its own random key.
Never run tests against a production database. Configure a separate database through DB_* variables
in your local .env.test file, and keep that file out of Git.

## Production without Docker

```powershell
npm ci
npm run build
cd build
npm ci --omit=dev
```

Configure NODE_ENV=production, HOST=0.0.0.0, PORT, APP_URL, CORS_ORIGIN,
APP_KEY, SESSION_DRIVER=cookie, DB_*, and GEMINI_API_KEY on the hosting platform.
CORS_ORIGIN must be the exact frontend origin, without a path or trailing slash.
Then run these commands from the build directory:

```powershell
node ace.js migration:run --force
node bin/server.js
```

The production server lives inside build; npm start must be run from that directory.
Run migrations as a separate release step after backing up the database.

## Docker

```powershell
docker build -t course-studio-api .
docker volume create course-studio-uploads
```

Create a private .env.production file with your runtime configuration.
Set HOST=0.0.0.0 and a DB_HOST reachable from the container.
For PostgreSQL running on the host computer, Docker Desktop typically provides host.docker.internal.
Before starting the application, apply migrations using the same environment:

```powershell
docker run --rm --env-file .env.production course-studio-api node ace.js migration:run --force
docker run --rm --name course-studio-api --env-file .env.production -p 3333:3333 -v course-studio-uploads:/app/storage course-studio-api
```

Uploads are stored in storage/avatars, storage/course-covers, and storage/lesson-images.
Mount persistent storage at /app/storage and back it up alongside PostgreSQL.
Local users, courses, and uploaded images are not copied automatically during deployment.

## GitHub

Commit source files, migrations, tests, Dockerfile, .dockerignore, package-lock.json,
.env.example, and documentation. Keep environment files other than .env.example,
node_modules, build, storage, database dumps, and private keys out of Git.
Adding a file to .gitignore does not remove it from existing history. If a secret was committed,
remove it from history and rotate it.

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment details.

## AI model configuration

Set GEMINI_MODEL to choose a model available to your API project. The default is gemini-3.5-flash-lite.
Model availability can change; restart the API after updating environment variables.
Provider errors are mapped to safe messages without logging API keys or lesson content.
