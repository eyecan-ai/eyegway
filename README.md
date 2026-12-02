<a id="markdown-eyegway" name="eyegway"></a>

# Eyegway

---

<img src="docs/images/banner.png" />

Eyegway is a Python package for moving data between processes and machines through
`Redis` / `Dragonfly` / `KeyDB`. A producer pushes dictionaries of values (numbers,
strings, NumPy arrays, images, point clouds) to a named _hub_; consumers anywhere
else on the network pull them from it, either by consuming a queue or by reading
the most recent history. Python developers use it as a library (sync or `asyncio`)
or through the `eyegway` CLI, and a bundled REST server and web UI let non-Python
clients and people inspect the same hubs. It follows a _HUBs_(**and**)_SPOKES_
paradigm: every hub is a rendezvous point identified by its name.

Eyegway does not run a message broker itself: it needs a reachable Redis-compatible
server, which owns all the state. It also does not schedule jobs, transform data
or provide authentication.

For repository work, start with [AGENTS.md](AGENTS.md) and the
[knowledge index](docs/knowledge/index.md) for architecture, data formats and
development guides.

## Scope and boundaries

| Part | Responsibility |
| --- | --- |
| [`eyegway/hubs/`](eyegway/hubs/) | Sync (`MessageHub`) and async (`AsyncMessageHub`) hubs, hub discovery, configuration, the REST API, history views and the Pipelime connector. |
| [`eyegway/communication/`](eyegway/communication/) | Redis-backed FIFO / history channels and shared variables used by the hubs. |
| [`eyegway/packers/`](eyegway/packers/) | Serialization of messages (msgpack, NumPy arrays, JPEG/PNG images). |
| [`eyegway/cli/`](eyegway/cli/) | The `eyegway hubs ...` command line tool. |
| [`eyegway/utils/`](eyegway/utils/) | Demo data generators and the `Plot` helper for the UI. |
| [`web/eyegway-svelte/`](web/eyegway-svelte/README.md) | Separate Svelte/Node monitoring web UI; it talks to the REST server over HTTP only and shares no code with the Python package. |
| [`dockerfiles/`](dockerfiles/README.md) | Images for the REST server and the web UI. |
| [`examples/`](examples/) | Runnable scripts for hubs and plots. |

The Redis-compatible server, the applications that produce or consume the data and
any authentication or TLS termination in front of the REST server belong to other
components.

## Interfaces and consumers

| Interface | Consumer | What it does |
| --- | --- | --- |
| `import eyegway.hubs.sync` / `eyegway.hubs.asyn` | Python applications | Create a hub and `push`, `pop`, `last` data; manage buffer/history and shared variables. This is the primary interface. |
| `eyegway hubs ...` CLI | Developers and operators | List and inspect hubs, pop/read data, freeze or clear buffer/history, get/set variables, stream data to and from a hub, serve the REST API. |
| REST API (`eyegway hubs rest-serve`, interactive docs at `/docs`) | The web UI and HTTP clients | Same hub operations over HTTP; payloads are the raw packed bytes. See [`eyegway/hubs/rest/api.py`](eyegway/hubs/rest/api.py) for the routes. |
| Web UI ([Eyegway Svelte](web/eyegway-svelte/README.md)) | People | Real-time monitoring of the dict-like data of a hub: plots, images, point clouds, metadata. |
| Docker images | Deployments | The REST server and the web UI, see [Docker](#docker). |

Connection settings are read from `eyegway_hubs_*` environment variables
(`redis_host`, `redis_port`, `redis_username`, `redis_password`, `max_buffer_size`,
`max_history_size`, `max_payload_size`, `packer`, ...) or from a `HubsConfig` object,
see [Basic Usage](#basic-usage). Use placeholders, never commit credentials.

## Inputs, outputs and state

- **Inputs:** any msgpack-serializable Python value, typically a `dict`. NumPy arrays
  are packed natively; with the default packer `uint8` arrays shaped `(H, W, 3)` are
  JPEG-compressed and `(H, W)` arrays PNG-compressed, other arrays are sent as raw
  tensors. `PipelimeHubConnector` converts Pipelime `Sample` items (including PLY point
  clouds) to and from plain data.
- **Outputs:** the same values, unpacked, from `pop` / `last`; raw `bytes` from the
  `*_raw` methods and the REST API.
- **State:** none in Eyegway itself. Each hub is a bounded FIFO _buffer_ (consumed by
  `pop`) and a bounded _history_ (read non-destructively by `last`), plus named shared
  _variables_, all stored in the Redis-compatible server under the `eyegway:hubs:`
  and `eyegway:hubs_variables:` key prefixes. Both lists are trimmed to their maximum
  size (64 by default). The web UI keeps its layout preferences in the browser.

## Dependencies and relationships

| Dependency | Relationship and scope |
| --- | --- |
| [Redis](https://redis.io), [Dragonfly](https://www.dragonflydb.com) or [KeyDB](https://docs.keydb.dev) | Required at runtime (except in tests, where `eyegway_hubs_redis_host=fakeredis` selects an in-memory fake). Stores all hub state. |
| `redis`, `msgpack`, `numpy`, `pydantic`, `pydantic-settings` | Required runtime libraries for storage, serialization and configuration. |
| `fastapi`, `uvicorn`, `httpx` | Required runtime libraries for the REST server and HTTP use. |
| `typer` | Required runtime library for the CLI. |
| [Pipelime](https://github.com/eyecan-ai/pipelime-python) | Required dependency; the optional `PipelimeHubConnector` maps Pipelime samples/items to hub data. |
| `fakeredis` | Declared as a runtime dependency; used by the test suite and the `fakeredis` host. |
| Svelte, SvelteKit, Plotly, Three.js | Dependencies of the separate web UI only (see its [`package.json`](web/eyegway-svelte/package.json)). |
| `pytest`, `pytest-cov`, `pytest-asyncio`, Task, `build`, `twine`, Docker, Yarn | Development, test and packaging tools; see the [`Taskfile.yml`](Taskfile.yml). |

The complete dependency list is in [`pyproject.toml`](pyproject.toml).

## Artifacts

The [artifact catalog](ARTIFACTS.yaml) lists what this repository delivers: the
`eyecan-eyegway` Python distribution (wheel and sdist), the `eyecan/eyegway` REST
server image and the `eyecan/eyegway-ui` web UI image. Hub contents are runtime data,
not artifacts.

## Installation

Use Python `>=3.10`. With [Task](https://taskfile.dev) installed, create a `.venv`
and install the package with its test dependencies:

```console
task install
```

or, in an environment of your choice:

```console
pip install -e .
```

`task --list` shows the other tasks (tests, lint, format, type check, wheel build, Docker images, web UI).
A running `Redis` / `Dragonfly` / `KeyDB` instance is needed for everything except tests:

```console
docker run -d --rm -p 6379:6379 redis
```

## Basic Usage

The examples below assume a reachable Redis-compatible server on `localhost:6379`
(see [Installation](#installation)) and an `asyncio` context for the `await` calls.

### Create a Hub

In order to use the machinery, you need to create a `Hub` with a unique name which is used to identify the hub across the network:

```python
import eyegway.hubs.asyn as eha
hub = eha.AsyncMessageHub.create(name='my_hub')
```

This method will create a new hub with the given name using default settings retrieved from
environment variables.

<details>
  <summary>How to override default settings?</summary>

#### Programmatically Override Settings

If you want to override the default settings, you can pass a configuration dictionary to the `create` method:

```python
import eyegway.hubs as eh
import eyegway.hubs.sync as ehs
config = eh.HubsConfig(max_buffer_size=1000)
hub = ehs.MessageHub.create("my_hub", config=config)
```

#### Override Environment Variables

Set the following environment variables before launching the application:

```ini
eyegway_hubs_redis_host="localhost"
eyegway_hubs_redis_port=6379
eyegway_hubs_max_buffer_size=10
eyegway_hubs_max_history_size=10
```

</details>

### Send and Receive Data from/to the Hub

Then you can send data to the hub:

```python
await hub.push({'counter':0})
```

From another process/node, you can pull the data from the hub:

```python
import eyegway.hubs.asyn as eha
hub = eha.AsyncMessageHub.create(name='my_hub')
data = await hub.pop()
print(data)  # {'counter': 0}
```

The pop method will remove the data from the hub's queue. If you want to read the data without removing it, you can use the `last` method:

```python
data = await hub.last(offset=0)
print(data)
```

### Examples

You can find more examples (both for _Async_ and _Sync_ version of the hubs) in [Hubs Examples](examples/hubs/README.md)

## CLI Usage

Eyegway comes with a CLI tool to interact with the hubs. You can use the `eyegway` command to interact with the hubs.

```console
eyegway hubs
```

For example:

```python
eyegway hubs search # List all the hubs

eyegway hubs info -n $HUB_NAME # Get information about the hub

eyegway hubs last -n $HUB_NAME # Print the last data in the hub in a fancy way

eyegway hubs stream-demo -n $HUB_NAME # Stream demo data to the hub
```

### API Rest Server

Eyegway comes with a REST API server to interact with the hubs. You can use the `eyegway` command to start the server.

```console
eyegway hubs rest-serve
```

Then go to `http://localhost:55221/docs` to see the API documentation (where `55221`is the default Eyegway port, you can change it using the `--port` option).

## WebUI

If the REST API server is running, you can run the battery-included WebUI to interact with the hubs. The webui is a Svelte package available in the relative `web`subfolder, see: [Eyegway Svelte](web/eyegway-svelte/README.md) for more details.

## Docker

Images for the REST server and the web UI are built from [`dockerfiles/`](dockerfiles/README.md),
which also documents the run options (workers, root path, TLS, `PUBLIC_EYEGWAY_HOST`):

```console
task docker:build
docker run -d --rm -p 55221:55221 -e eyegway_hubs_redis_host=<redis-host> eyecan/eyegway:latest --port 55221
```

## Limitations

- A Redis-compatible server is mandatory and is a single point of failure for the hubs.
- Messages are limited by `max_payload_size` (64 MB by default); larger pushes raise `ValueError`.
- Buffer and history are bounded (64 items by default): older items are dropped, not archived.
- `pop` blocks until data arrives unless a timeout is given; the REST `pop` waits at least one second.
- The REST server enables CORS for every origin and has no authentication: protect it
  at the network level or behind a reverse proxy.
- Shared variables are stored with `pickle`: anyone who can write to your Redis server can
  make Eyegway unpickle arbitrary data, so keep Redis and the REST server on trusted networks.
- Data must be msgpack-serializable, plus NumPy arrays and, with the connector, Pipelime samples.

## Development

Run `task test` to run the test suite (it uses `fakeredis`, no server needed).
See [AGENTS.md](AGENTS.md) and the [development guide](docs/knowledge/development.md).
