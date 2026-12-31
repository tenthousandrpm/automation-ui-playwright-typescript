# Playwright TypeScript UI Test Framework

A portfolio-grade end-to-end test automation framework built with [Playwright](https://playwright.dev) and TypeScript.

## Target Application

The test suite runs against the [RealWorld](https://github.com/realworld-apps/realworld) demo app:

- **Frontend:** [realworld-react-fsd](https://github.com/tenthousandrpm/realworld-react-fsd) — React 18 + TypeScript
- **Backend:** [realworld-django-ninja](https://github.com/tenthousandrpm/realworld-django-ninja) — Django Ninja + PostgreSQL

## Project Structure

```
.
├── .github/workflows/  # CI workflow
├── config/             # Typed environment config
├── fixtures/           # Custom Playwright fixtures
├── pages/              # Page Object Models
├── tests/              # Test specs
├── apps/               # The application under test (Git submodules)
├── Dockerfile          # Playwright test runner image
├── docker-compose.yml  # The application and the test runner
├── Makefile            # Commands to run everything with Docker
└── playwright.config.ts
```

## Getting Started

You need Git, [Docker](https://www.docker.com/) with Docker Compose, and Make. Node.js and the browsers run in a container, which uses the host's network. On Docker Desktop, [enable host networking](https://docs.docker.com/engine/network/drivers/host/#docker-desktop) first.

```bash
git clone https://github.com/tenthousandrpm/automation-ui-playwright-typescript.git
cd automation-ui-playwright-typescript
make test
```

`make test` fetches the application, starts it, and runs the whole suite in Chromium, Firefox and WebKit. The first run takes several minutes, because it builds the images. Afterwards, open `playwright-report/index.html` in a browser to see the results.

| Command                          | What it does                                     |
| -------------------------------- | ------------------------------------------------ |
| `make test`                      | Start the application and run all tests          |
| `make test ARGS="--grep @smoke"` | The same, with options for `playwright test`     |
| `make up`                        | Start the application and wait until it is ready |
| `make down`                      | Stop the application and keep its data           |

While the application runs, you can open it yourself:

| Service  | URL                        |
| -------- | -------------------------- |
| Frontend | http://localhost:4100      |
| API      | http://localhost:8000/api  |
| API Docs | http://localhost:8000/docs |

Both `make up` and `make test` check out the version of the application that this repo pins. If you work on a branch in `apps/`, switch back to it afterwards.

## Development

To write and debug tests, run them with Node.js 22+ on your machine, against the application in Docker:

```bash
make up
npm install
npx playwright install --with-deps
npm test
```

By default the database is left untouched between runs. Pass `PRECLEAN=true` to flush and re-seed it before the suite starts — useful when you want a guaranteed clean slate:

```bash
PRECLEAN=true npm test
```

### Named scripts

| Script                     | What it runs                               |
| -------------------------- | ------------------------------------------ |
| `npm test`                 | All tests                                  |
| `npm run test:smoke`       | `@smoke` tests only                        |
| `npm run test:regression`  | `@regression` tests only                   |
| `npm run test:headed`      | All tests in headed mode                   |
| `npm run test:debug`       | All tests in debug mode                    |
| `npm run check:flaky`      | Fail if any test passed only after retries |
| `npm run test:check-flaky` | Test `check:flaky` on saved results        |
| `npm run lint`             | Check for lint errors                      |
| `npm run lint:fix`         | Auto-fix lint errors                       |
| `npm run format`           | Format all files with Prettier             |
| `npm run format:check`     | Check formatting without writing           |

### Run a specific browser

```bash
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit
```

### View reports

Each test run produces three reports:

| Report          | Command                          | Notes                          |
| --------------- | -------------------------------- | ------------------------------ |
| Playwright HTML | `npx playwright show-report`     | Built-in interactive report    |
| Allure          | See below                        | Rich dashboard with trends     |
| JUnit XML       | `test-results/junit-results.xml` | For CI/CD platform integration |

**Allure report (needs Java, which the devcontainer has):**

```bash
npx allure generate allure-results --clean
npx allure open --port 5252
```

Then open `http://localhost:5252` in your browser. Port 5252 is pre-forwarded by the devcontainer.

Traces, screenshots, and videos are captured automatically on failure.

## Test Tagging

Tests are tagged with `@smoke` or `@regression` using Playwright's annotation API:

- **`@smoke`** — critical happy-path tests; CI runs them on every pull request and every push to `main`
- **`@regression`** — broader coverage; CI runs them once a week, together with the smoke tests

## Test setup requirements

The test fixtures use `GET /csrf/` on the backend to acquire Django's CSRF cookie before running any mutating API calls. This endpoint is defined in `config/urls.py` and must be reachable at `serverUrl` (derived from `API_URL`). It does not require the Django admin panel to be enabled.

## Configuration

The defaults for a local run are in `.env`. It is committed on purpose, because it holds no real secrets. To change a value, set an environment variable, which takes precedence over the file:

```bash
FRONTEND_PORT=4200 make test
```

`make test` always tests the application it starts, so it ignores `BASE_URL` and `API_URL` and uses the ports instead. It also ignores `HEADLESS` and `PRECLEAN`, because the container has no display and no access to Docker. With `npm test`, set `BASE_URL` and `API_URL` to match if you change a port.

| Variable             | Default                     | Description                                          |
| -------------------- | --------------------------- | ---------------------------------------------------- |
| `BASE_URL`           | `http://localhost:4100`     | Frontend URL for Playwright                          |
| `API_URL`            | `http://localhost:8000/api` | Backend API URL for fixtures                         |
| `HEADLESS`           | `true`                      | Run browsers headlessly                              |
| `PRECLEAN`           | `false`                     | Flush and re-seed the database before the suite runs |
| `TEST_USER_USERNAME` | `testuser`                  | Test user seeded before suite runs                   |
| `TEST_USER_EMAIL`    | `test@example.com`          | Test user seeded before suite runs                   |
| `TEST_USER_PASSWORD` | `password123`               | Test user seeded before suite runs                   |
| `FRONTEND_PORT`      | `4100`                      | Frontend port                                        |
| `API_PORT`           | `8000`                      | Backend API port                                     |
| `DB_USER`            | `postgres`                  | PostgreSQL user                                      |
| `DB_PASSWORD`        | `postgres`                  | PostgreSQL password                                  |
| `DB_NAME`            | `realworld`                 | PostgreSQL database name                             |
| `SECRET_KEY`         | `dev-secret-key-...`        | Django secret key                                    |

## CI

The framework ships with a GitHub Actions workflow (`.github/workflows/playwright.yml`) that:

1. Runs ESLint and Prettier checks, and tests `check:flaky` on saved results (the UI tests are blocked if this fails)
2. Checks out the repo with submodules
3. Spins up the full stack via Docker Compose (when targeting localhost)
4. Builds the Playwright container and runs the tests in it
5. Fails the build if any test passed only after retries (`check:flaky`)
6. Generates an Allure report from the raw results
7. Uploads four downloadable artifacts: `playwright-report`, `allure-report`, `junit-results`, and `json-results`

### What runs when

| Trigger                              | Tests                                              |
| ------------------------------------ | -------------------------------------------------- |
| Pull request to `main`               | `@smoke`                                           |
| Push to `main`                       | `@smoke`                                           |
| Schedule, every Monday at 04:23 UTC  | All tests                                          |
| Manual run (**Run workflow** button) | `@smoke`, or all tests if you set `tests` to `all` |

All of them run in Chromium, Firefox and WebKit, and upload the same reports. A failing test makes the run fail.

GitHub [disables the schedule](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) of a public repo after 60 days without activity. To enable it again, open the workflow in the **Actions** tab.

### Running against a different target

The workflow accepts `base_url` and `api_url` inputs via `workflow_dispatch`, so you can point it at any environment without changing code:

```
base_url: https://staging.myapp.com
api_url:  https://staging.myapp.com/api
```

When `base_url` is not localhost, the Docker Compose stack is skipped entirely.

### Running the container against a different target

`--no-deps` runs only the test container, without starting the application:

```bash
docker compose build tests
mkdir -p playwright-report test-results allure-results
RUN_AS="$(id -u):$(id -g)" docker compose run --rm --no-deps \
  -e BASE_URL=https://staging.myapp.com \
  -e API_URL=https://staging.myapp.com/api \
  tests
```

## Contributing

### Pre-commit hooks

This repo uses [husky](https://typicode.github.io/husky/) to run type checking and linting before every commit. The hooks run on the **host machine**, not inside Docker, so Node.js must be installed locally even if you run tests via Docker.

**macOS (Homebrew):**

```bash
brew install node
```

**Verify:**

```bash
node --version  # should print v22 or higher
```

Once node is available, run `npm install` from the repo root — husky wires itself up automatically via the `prepare` script. From that point on, every `git commit` will:

1. Type-check the whole project with `tsc --noEmit`
2. Auto-fix and re-stage any lint or formatting issues on staged `.ts` files

If node is not found on the host, the hook prints a warning and exits cleanly so commits are never blocked.

## Design

- **Page Object Model** — all locators and actions live in `pages/`, tests never use raw selectors
- **Custom fixtures** — `authenticatedPage` logs in through the UI and navigates via nav links to preserve the Redux store across page transitions
- **Typed config** — `config/env.ts` is the single source of truth for environment variables
- **Portable test runner** — the `Dockerfile` packages the entire framework; point `BASE_URL` at any target
- **Linting & formatting** — ESLint + Prettier enforce consistent code style; run `npm run lint` and `npm run format:check` in CI
