---
type: Reference
title: Web UI and deployment
description: The Svelte monitoring UI, its public settings, and the Docker images.
tags: [web-ui, svelte, docker]
sources:
  - resource: ../../web/eyegway-svelte/package.json
  - resource: ../../web/eyegway-svelte/.env.example
  - resource: ../../web/eyegway-svelte/src/lib/Parameters.ts
  - resource: ../../web/eyegway-svelte/src/lib/Eyegway.ts
  - resource: ../../web/eyegway-svelte/src/lib/Stores.ts
  - resource: ../../dockerfiles/server.eyegway.Dockerfile
  - resource: ../../dockerfiles/webui.eyegway.Dockerfile
  - resource: ../../dockerfiles/README.md
  - resource: ../../Taskfile.yml
---

# Web UI and deployment

## The UI

[`web/eyegway-svelte/`](../../web/eyegway-svelte/) is a SvelteKit app (Node `>=22 <23`,
Yarn 4, `adapter-node`) that monitors hubs in real time. It talks only to the REST
server, decodes the msgpack payloads itself
([`Eyegway.ts`](../../web/eyegway-svelte/src/lib/Eyegway.ts)), and renders values
as plots (Plotly), images, point clouds (Three.js/Threlte), JSON, and tweakable
parameters in a configurable grid of tiles.

| Path | Content |
| --- | --- |
| `src/lib/Eyegway.ts` | REST client, msgpack codec, tensor/image classes. |
| `src/lib/Parameters.ts` | Reads the `PUBLIC_EYEGWAY_*` settings from the dynamic public environment. |
| `src/lib/Stores.ts` | Preferences persisted in the browser (`svelte-persisted-store`). |
| `src/lib/components/{hubs,mosaic,panels,settings}` | Hub selection/controls, tile layouts, and per-value viewers. |
| `static/{themes,layouts}` | JSON themes and layouts selectable through settings. |
| `src/routes/` | The main page plus `mosaic` and `developers` pages. |

Settings are listed in [`.env.example`](../../web/eyegway-svelte/.env.example):
`PUBLIC_EYEGWAY_HOST` (REST base URL, default `http://localhost:55221`),
`PUBLIC_EYEGWAY_HUB_TRIGGER_KEY` (only list hubs whose name contains it),
`PUBLIC_EYEGWAY_DEFAULT_HUB_NAME`, `PUBLIC_EYEGWAY_TITLE`, theme and layout lists
with their defaults. Because they use `$env/dynamic/public`, they can be set when the
container starts. The UI package keeps its own version in `package.json`; keep it in
step with `eyegway/__init__.py` when releasing.

The Python side can push UI plot definitions with
[`Plot`](../../eyegway/utils/plotting.py): a dict of Plotly `data`, `layout`, and
`config` pushed as a regular hub value.

## Docker images

| Image | Dockerfile | Entrypoint |
| --- | --- | --- |
| `eyecan/eyegway` | [`server.eyegway.Dockerfile`](../../dockerfiles/server.eyegway.Dockerfile) | `uvicorn --factory eyegway.hubs.rest.api:HubsRestAPI --host 0.0.0.0`; extra uvicorn flags are container arguments. |
| `eyecan/eyegway-ui` | [`webui.eyegway.Dockerfile`](../../dockerfiles/webui.eyegway.Dockerfile) | `node build`, serving on port 3000. |

The server image installs dependencies from `pyproject.toml` via `hatch dep show
requirements`, then installs the package itself; its Redis settings come from
`eyegway_hubs_*` environment variables because the factory builds a default
`HubsConfig`. Build context is the repository root for both images. `task docker:build`
tags both images with the version in `eyegway/__init__.py` and `latest`;
`task docker:push` pushes them. Run examples are in
[`dockerfiles/README.md`](../../dockerfiles/README.md).
