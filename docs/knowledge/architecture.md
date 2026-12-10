---
type: Reference
title: Architecture
description: Layers, module responsibilities, and how data flows through a hub.
tags: [architecture, hubs, redis]
sources:
  - resource: ../../eyegway/hubs/__init__.py
  - resource: ../../eyegway/hubs/sync.py
  - resource: ../../eyegway/hubs/asyn.py
  - resource: ../../eyegway/communication/channels.py
  - resource: ../../eyegway/communication/async_channels.py
  - resource: ../../eyegway/communication/variables.py
  - resource: ../../eyegway/packers/factory.py
  - resource: ../../eyegway/hubs/rest/api.py
  - resource: ../../eyegway/cli/hubs.py
  - resource: ../../eyegway/hubs/viewers/__init__.py
---

# Architecture

Eyegway moves data between processes through a Redis-compatible server. It has no
broker, scheduler, or persistent state of its own: everything lives in Redis. See
the [README](../../README.md#dependencies-and-relationships) for the dependency scopes.

## Layers

| Layer | Responsibility | Entry points |
| --- | --- | --- |
| Channels and variables | Thin wrappers over Redis lists (`LPUSH` + `BRPOP` for the FIFO buffer, `LPUSH` + `LINDEX`/`LRANGE` for the history) and pickled key/value variables. A `max_size` of `0` makes a channel drop pushes; a positive one trims the list after each push. | [`communication/`](../../eyegway/communication/) |
| Packers | Convert Python values to/from bytes: msgpack with extension types for NumPy arrays and images. | [`packers/`](../../eyegway/packers/) |
| Hubs | Combine a buffer channel, a history channel, a packer, optional connectors, and the frozen flags. `MessageHub` is synchronous and `AsyncMessageHub` is its `asyncio` twin with the same method names. `MessageHubManager` lists the hubs present in Redis. | [`hubs/sync.py`](../../eyegway/hubs/sync.py), [`hubs/asyn.py`](../../eyegway/hubs/asyn.py) |
| Configuration | `HubsConfig` (pydantic-settings, `eyegway_hubs_` prefix) and the key-naming rules in `HubsParametrization`. The special host `fakeredis` selects an in-memory fake. | [`hubs/__init__.py`](../../eyegway/hubs/__init__.py) |
| Connectors | Translate application objects to plain data before packing and back after unpacking. `PipelimeHubConnector` maps Pipelime samples. | [`hubs/connectors/`](../../eyegway/hubs/connectors/) |
| Views | Rearrange a hub's history into a dict (sequential, reversed, or accumulated by dotted key). | [`hubs/viewers/`](../../eyegway/hubs/viewers/__init__.py) |
| Consumers | CLI (`eyegway hubs`), REST server, demo generators, and the plot helper. | [`cli/`](../../eyegway/cli/), [`hubs/rest/`](../../eyegway/hubs/rest/api.py), [`utils/`](../../eyegway/utils/) |

The sync and async stacks are deliberately duplicated rather than shared; a change
to one behavior (for example frozen handling) usually needs both copies.

## Data flow

```text
producer --push(obj)--> connectors.world_to_hub -> packer.pack -> payload size check
         -> Redis pipeline: LPUSH buffer (unless frozen) + LPUSH history (unless frozen), both trimmed

consumer --pop(timeout)--> BRPOP buffer -> packer.unpack -> connectors.hub_to_world   (destructive)
consumer --last(offset)--> LINDEX history -> packer.unpack -> connectors.hub_to_world  (non-destructive; 0 = newest)
```

Frozen state is stored as two private shared variables per hub, so it is shared by
every process connected to the same Redis. A hub is created lazily: its keys appear
in Redis when something is first written.

The REST server wraps one `AsyncMessageHub` per requested hub name on a shared Redis
connection and exposes the raw (still packed) bytes, so browsers decode the payload
themselves. See [wire format and contracts](wire-format-and-contracts.md) and
[web UI and deployment](web-ui-and-deployment.md).

## Boundaries

- Redis availability, persistence, and access control belong to the Redis operator.
- The REST server has no authentication and allows any CORS origin.
- The web UI is a separate Node project that shares no code with the Python package;
  the two agree only on the wire format.
