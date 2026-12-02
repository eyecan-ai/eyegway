---
type: Playbook
title: Development
description: Environment setup, focused checks, packaging, and documentation maintenance.
tags: [development, testing, packaging]
sources:
  - resource: ../../pyproject.toml
  - resource: ../../Taskfile.yml
  - resource: ../../.coveragerc
  - resource: ../../.github/workflows/release.yml
  - resource: ../../tests/eyegway/conftest.py
  - resource: ../../tests/eyegway/hubs/rest/test_hub_api.py
  - resource: ../../eyegway/__init__.py
---

# Development

## Prepare the environment

Python is `>=3.10` (CI tests 3.10-3.12). With Task installed, `task install` creates
`.venv` and installs the package editable with the `tests` and `lint` extras; plain
`pip install -e ".[tests,lint]"` works as well. Nothing needs private package indexes.
`task test` runs the suite in `.venv`; pass pytest arguments after `--`
(`task test -- tests/eyegway/packers`).

Tests use `fakeredis` through the [`conftest.py`](../../tests/eyegway/conftest.py)
fixtures, so no Redis server is required. The pytest settings in
[`pyproject.toml`](../../pyproject.toml) require `pytest-cov`; a coverage report is written to `htmlcov/`, which is git-ignored.
Async tests are marked with `@pytest.mark.asyncio`.

## Select checks by behavior

| Change | Relevant tests |
| --- | --- |
| Channels, shared variables | [`tests/eyegway/communication/`](../../tests/eyegway/communication/) |
| Hub behavior (sync / async) | [`test_hubs_sync.py`](../../tests/eyegway/hubs/test_hubs_sync.py), [`test_hubs_async.py`](../../tests/eyegway/hubs/test_hubs_async.py); keep both in step. |
| REST routes | [`test_hub_api.py`](../../tests/eyegway/hubs/rest/test_hub_api.py) |
| Pipelime connector | [`tests/eyegway/hubs/connectors/pipelime/`](../../tests/eyegway/hubs/connectors/pipelime/) (committed sample dataset). |
| History views | [`test_viewers.py`](../../tests/eyegway/hubs/viewers/test_viewers.py) |
| Packers, image encoding | [`tests/eyegway/packers/`](../../tests/eyegway/packers/) |
| Generators, plots | [`tests/eyegway/utils/`](../../tests/eyegway/utils/) |
| CLI | No automated tests; check `eyegway hubs --help` and use `eyegway_hubs_redis_host=fakeredis` only for single-process experiments, because each process gets its own empty fake. |
| Web UI | `yarn lint`, `yarn check`, `yarn test` in [`web/eyegway-svelte`](../../web/eyegway-svelte/) (needs `task web:install`). |

## Packaging and release

The version is `__version__` in [`eyegway/__init__.py`](../../eyegway/__init__.py)
(Hatch reads it); the web UI's `package.json` carries its own version.

| Task | Effect |
| --- | --- |
| `task wheel:build` | Builds the wheel and sdist into `dist/` (wipes the directory first). |
| `task docker:build`, `task docker:push` | Build or push `eyecan/eyegway` and `eyecan/eyegway-ui`. |

The GitHub workflow [`release.yml`](../../.github/workflows/release.yml) runs the test
matrix and then publishes the wheel and sdist to PyPI on pull requests to `main`;
there is deliberately no local push task for the wheel. `task docker:push` has
external effects; run it only when the work calls for it, and never print or commit
credentials. There is no documentation site to build.

## Style

Ruff is the only linter and formatter (`task lint`, `task format`, `task format:check`)
and Pyrefly the only type checker (`task typecheck`). Both use their default
rules and options; [`pyproject.toml`](../../pyproject.toml) only names the folders to
check (`eyegway`, `tests`, `examples`), which also anchors each tool's project root
at this repository, even when it is checked out inside another project (for example
an Orca worktree). The `lint` extra installs them. Ruff's default rule set is what its installed version
defines, so a new Ruff release can add findings. Nothing formats on commit. Pyrefly
was introduced with its pre-existing findings suppressed inline by
`# pyrefly: ignore[...]` comments; fix the underlying issue and delete the comment
when touching such code. Imports use module aliases
(`import eyegway.hubs.asyn as eha`).

## Documentation maintenance

- `README.md` owns the user overview and usage; `ARTIFACTS.yaml` owns deliverable
  families; `AGENTS.md` owns working instructions; this bundle owns architecture detail.
- Keep each concept's `type`, `title`, `description`, and `sources` accurate, resolve
  source paths from the concept file, and list new concepts in the [index](index.md).
- Validate the catalog with `eyecode artifacts check ARTIFACTS.yaml --require-complete`
  when the Eyecode CLI is available.
- For prose-only changes check frontmatter, links, and `git diff --check`; no tests needed.
