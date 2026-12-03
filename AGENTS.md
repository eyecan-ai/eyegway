# Working on Eyegway

Eyegway routes data between processes through named hubs stored in a Redis-compatible
server. It ships a Python package with a CLI and REST server, plus a separate Svelte
web UI. Start with [README.md](README.md) for usage, then choose the relevant guide
from the [knowledge index](docs/knowledge/index.md). Work from the repository root
and preserve unrelated changes.

## Find the responsible layer

| Task | Start here |
| --- | --- |
| Hub behavior (push/pop/last, freezing, variables) | `eyegway/hubs/sync.py` **and** `eyegway/hubs/asyn.py`; they are parallel implementations and must stay in step. |
| Redis keys, settings, `HubsConfig` | `eyegway/hubs/__init__.py`. |
| Redis list/variable primitives | `eyegway/communication/` (sync and `async_` variants). |
| Message serialization, images, NumPy | `eyegway/packers/`. |
| Pipelime sample conversion | `eyegway/hubs/connectors/pipelime.py`. |
| HTTP API | `eyegway/hubs/rest/api.py`. |
| CLI | `eyegway/cli/hubs.py`; entry point `eyegway.cli.main:cli`. |
| Web UI | `web/eyegway-svelte/` (own `package.json`, Yarn, Node 22). |
| Packaging and deliverables | `pyproject.toml`, `Taskfile.yml`, `dockerfiles/`, `.github/workflows/release.yml`, `ARTIFACTS.yaml`. |

Read [architecture](docs/knowledge/architecture.md) for the layers and
[wire format and contracts](docs/knowledge/wire-format-and-contracts.md) before
changing Redis keys, extension codes, packers, or REST payloads: the web UI and
other deployed processes depend on them. Read [extending](docs/knowledge/extending.md)
before adding a packer, connector, route, or command.

## Environment and checks

- Python is `>=3.10`. `task install` creates `.venv` and installs the package with
  test extras; no private credentials are needed. Use `.venv/bin/python` or
  `task test -- <pytest args>`.
- `task lint` runs Ruff (`-- --fix` applies safe fixes), `task format` / `task format:check`
  run the Ruff formatter, and `task typecheck` runs Pyrefly.
- Tests use `fakeredis`; no Redis server is required. The pytest settings in
  `pyproject.toml` enable coverage and require `pytest-cov`. Start with the affected test file, for example
  `task test -- tests/eyegway/hubs/test_hubs_sync.py`, then run the whole suite.
- The CLI has no automated tests. `eyegway_hubs_redis_host=fakeredis` gives each
  process its own empty in-memory Redis, so it cannot verify cross-process behavior.
- The web UI is checked separately with `yarn lint`, `yarn check` and `yarn test` in
  `web/eyegway-svelte` after `task web:install`. `yarn test` runs the Playwright smoke
  tests, which need a browser installed once with `yarn playwright install chromium`,
  and then the Vitest unit tests.
- For documentation-only changes, check frontmatter, local links and source paths, and
  `git diff --check`. Runtime tests are unnecessary for prose-only changes.

## Change conventions

- Match the surrounding code: type hints and `import eyegway.x as alias` module aliases
  (no relative imports). Ruff is the only linter and formatter and Pyrefly the only type
  checker, all with default rules (`pyproject.toml` only names the folders to check); run `task lint`
  and `task typecheck` before finishing. Pyrefly was adopted with existing errors
  suppressed by `# pyrefly: ignore[...]` comments: do not add new ones to hide real
  problems, and remove a comment when you fix its error.
- Apply every behavior change to the sync and async hub, and to the REST layer and
  CLI when they expose it. Add tests to both `test_hubs_sync.py` and `test_hubs_async.py`.
- Keep imports of heavy or optional packages (Pipelime, OpenCV, uvicorn, rich) inside
  CLI command functions, as the existing commands do.
- Do not break wire compatibility silently: key names, `66`/`67` extension codes,
  and REST routes are consumed by the UI and by processes deployed separately.
- Shared variables use `pickle`; do not widen their use to untrusted input.
- Versions: `eyegway/__init__.py` is the package version (read by Hatch and by the
  Docker tags); `web/eyegway-svelte/package.json` carries the UI version.
- The wheel is published by the GitHub release workflow, not from a local task.
  `task docker:push` pushes to the Eyecan Docker Hub; run it only when the work calls
  for it, and never print or commit credentials.

## Documentation maintenance

- `README.md` owns the user overview, setup and representative usage;
  `ARTIFACTS.yaml` owns deliverable declarations (keep it in step with the Dockerfiles,
  image names and distribution name); this file owns working instructions.
- `docs/knowledge/` is an OKF 0.2 bundle. Keep concept `type`, `title`, `description`
  and `sources` accurate; resolve relative source paths from the concept file. The
  root `index.md` has only `okf_version` in frontmatter, and new concepts are added to it.
- Cite implementation files rather than copying code. Record verification or
  human-review metadata only when it actually happened; Git history is the change log.
