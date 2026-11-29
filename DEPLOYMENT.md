# Production deployment

## Runtime and build

Use Node.js 24 LTS. Install with npm ci using package-lock.json.
Build: npm run build. The deployable application is the build directory.
Inside build, install production dependencies with npm ci --omit=dev.
Start inside build with node bin/server.js (or npm start).
The root source tree does not contain bin/server.js; do not run the production start script there.

## Environment

Configure real values using .env.example as the list of required settings. Never commit .env.
Set NODE_ENV=production, HOST=0.0.0.0, PORT to the hosting platform's port,
APP_URL to the public HTTPS backend URL, and CORS_ORIGIN to the exact HTTPS frontend origin.
Multiple CORS origins are comma-separated; no paths or trailing slashes.
Use a newly generated, stable APP_KEY for the production environment and SESSION_DRIVER=cookie.
Provide DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_DATABASE; enable DB_SSL when the database requires verified TLS.
Provide a working GEMINI_API_KEY through the host's secret settings. Never put secrets into NEXT_PUBLIC variables.

## Database and existing content

Back up PostgreSQL before schema changes. For a fresh database, run node ace.js migration:run --force
from the build directory as a one-off release step, before starting the web service.
Migrations create the default USER role; the idempotent role seeder adds the other named roles if needed.
Do not run test fixtures against production and do not run rollback/fresh commands on existing data.
To retain current users, courses, demo lessons and tokens, transfer a PostgreSQL dump and restore it
into the target database, then apply pending migrations. Keep the same password hashes.
Creating an empty production database will not copy local courses automatically.

## Uploaded files

The application stores files in storage/avatars, storage/course-covers and storage/lesson-images.
Mount a persistent disk at /app/storage when using the supplied Dockerfile.
Copy the existing local storage directory to that disk when migrating existing data.
A plain ephemeral filesystem will lose images during redeployment. Use one backend replica with this local-disk setup.
Back up PostgreSQL and storage together, and verify restoring them before inviting users.
A deployment with multiple backend replicas needs shared storage or object storage first.

## Docker

Build from the backend root: docker build -t ai-courses-api .
Secrets, local uploads and node_modules are excluded by .dockerignore.
Pass runtime environment variables securely and mount /app/storage persistently.
Docker Desktop was not running during the local deployment review, so the image build still needs verification on the target host.

## Release checks

Verify HTTPS, registration, login, course and lesson CRUD, uploading and viewing images,
logout and the rejection of a revoked token. Check the real AI provider with a short passage.
Repeat the upload/read check after a restart or redeploy to confirm storage persistence.
Configure the reverse proxy's trusted IP handling for the selected host before relying on IP rate limits.
Do not trust arbitrary forwarded headers from the public Internet.

## AI model configuration

Set GEMINI_MODEL to choose a model available to your API project. The default is gemini-3.5-flash-lite.
Model availability can change; restart the API after updating environment variables.
Provider errors are mapped to safe messages without logging API keys or lesson content.
