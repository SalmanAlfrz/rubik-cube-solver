# Hosting

## Everything in Docker

`compose.yaml` runs the website, PostgreSQL, and a one-time job that applies migrations and adds the starting lessons and patterns. Create `.env.docker` (ignored by Git) with your own values:

```dotenv
# Letters and digits only: it becomes part of a connection string.
POSTGRES_PASSWORD=a-long-random-password
# At least 32 random characters.
BETTER_AUTH_SECRET=another-long-random-value
# The address people open in their browser. The camera needs https or localhost.
BETTER_AUTH_URL=http://localhost:3000
```

`node -p "crypto.randomBytes(32).toString('hex')"` prints a good value for the first two. Then:

```sh
docker compose --env-file .env.docker up -d --build
```

Run the same command again after an update. `docker compose --env-file .env.docker down` stops everything and keeps the database volume. The database is only reachable from the other containers.

To make an account an admin, sign up in the app first and then run:

```sh
docker compose --env-file .env.docker exec postgres psql -U app -d app -c "UPDATE \"user\" SET role = 'admin' WHERE email = 'you@example.com'"
```

The rest of this page is about hosting the parts separately.

## Vercel with Neon

`vercel.json` holds the settings: servers in Singapore, and a build that first applies migrations and fills empty lesson and pattern tables. A new project needs two private values, both for production:

- `DATABASE_URL`: added by the Neon database from Vercel's Storage tab. Choose Singapore there too, because every page asks the database.
- `BETTER_AUTH_SECRET`: at least 32 random characters.

`BETTER_AUTH_URL` is not needed. The app uses the project's production domain, or the deployment's own address for a preview (`vercelUrl` in `src/lib/app-url.ts`). Signing in and solving only work at that address. Set the variable when the app should answer at another domain.

Three things differ from a server that keeps running:

- The solver does not start with the server. The page for filling in colors calls `GET /api/solve?size=3`, which prepares the tables while people are still busy. Someone who opens a solution link on a sleeping server waits a few seconds longer.
- Idle database connections are closed before a server is paused (`src/db/index.ts`).
- `output: "standalone"` is only for Docker and is left out.

The Vercel project is connected to the GitHub repository, so every push to `main` goes online by itself.

To make an account an admin, run `npm run role:set` with the production `DATABASE_URL` in the environment of that one command.

## Separate hosting

Run the app on a Node.js-compatible host connected to a persistent PostgreSQL service. The application's filesystem does not hold your database.

## Production environment

Set private values through your host:

```dotenv
DATABASE_URL=postgresql://user:password@database-host:5432/app
BETTER_AUTH_SECRET=your-random-secret-at-least-32-characters
BETTER_AUTH_URL=https://your-app.example
# Optional direct connection when the runtime URL uses a pooler:
MIGRATION_DATABASE_URL=postgresql://user:password@direct-host:5432/app
```

Keep provider-required TLS settings. Do not disable certificate verification. The example credentials are placeholders, not defaults.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run build
npm start
```

`db:seed` adds lessons and patterns that are missing and never changes existing ones; run it once for a new database. The solver builds its tables in two background threads when the server starts, which takes 5 to 10 seconds and about 120 MB of memory.

Apply migrations once per release. `MIGRATION_DATABASE_URL` takes precedence only for migration/Drizzle tooling; the app uses `DATABASE_URL`. Use a role with schema permissions for migrations and the permissions needed by your application at runtime. Auth migrations contain `public` tables and a Drizzle migration-history schema.

## Docker image

`Dockerfile` builds two targets from one `next build`. The default `runner` target ships `.next/standalone`: a minimal server, the traced runtime files, and nothing else. The `migrator` target adds `drizzle-orm`, the committed SQL, and the starting content, so a release can migrate before the new app starts.

```sh
docker build -t my-app .
docker build --target migrator -t my-app-migrate .
```

`next build` reads `DATABASE_URL` and `BETTER_AUTH_SECRET` while collecting page data, so the builder stage sets throwaway placeholders on that single command. They are not stored in image metadata and are never used at runtime. Pass real values to the running container instead; do not put secrets in `--build-arg`, `ENV`, or the image.

```sh
docker run --rm \
  -e DATABASE_URL="$DATABASE_URL" \
  my-app-migrate

docker run -d -p 3000:3000 \
  -e DATABASE_URL="$DATABASE_URL" \
  -e BETTER_AUTH_SECRET="$BETTER_AUTH_SECRET" \
  -e BETTER_AUTH_URL="https://your-app.example" \
  my-app
```

`BETTER_AUTH_URL` must be the origin browsers actually use, including the port. Cookie-authenticated mutations reject any other origin. Behind a proxy or load balancer, set it to the public URL, not the container address.

The app listens on `PORT` (default `3000`) and `HOSTNAME` (default `0.0.0.0`), and runs as the unprivileged `node` user. The `HEALTHCHECK` requests a static asset, so it reports liveness only: a database outage will not restart a healthy process. Add your own readiness probe if your platform needs one that checks PostgreSQL.

Rebuild the image for each release. The image holds no data, so scale it horizontally and keep the connection-pool guidance below in mind. Set `ARG NODE_VERSION` to pin a specific Node.js tag.

## Connection pooling

The app uses a shared node-postgres pool with at most five connections per process and a connection timeout. Development hot reloads reuse that pool. Multiple instances multiply the connection count: use your database provider's recommended pooler and tune the pool size to the deployment. Verify your host supports Node.js and TCP PostgreSQL connections. No Edge-specific driver is included.

## Local Docker versus hosted data

`compose.dev.yaml` is a local convenience. It publishes PostgreSQL on loopback only and stores data in a named volume. `npm run db:down` keeps that volume. Do not delete volumes containing data you need.

Use PostgreSQL backups or your provider's backup service and test restoration. Docker volumes are persistence, not backups. On hosted services, setup does not provision a database or purchase resources; supply an existing connection.

Account emails are not verified by the base. Add an email provider for verification and password recovery when needed. Reassess shared auth rate limiting when scaling to multiple app instances.

References: [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql), [node-postgres pooling](https://node-postgres.com/features/pooling), [Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle), [PostgreSQL Docker image](https://hub.docker.com/_/postgres).
