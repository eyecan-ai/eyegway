---
type: Reference
title: Wire format and contracts
description: Redis keys, message packing, REST routes, and shared variables.
tags: [protocol, msgpack, rest, redis]
sources:
  - resource: ../../eyegway/hubs/__init__.py
  - resource: ../../eyegway/packers/__init__.py
  - resource: ../../eyegway/packers/numpy.py
  - resource: ../../eyegway/packers/images.py
  - resource: ../../eyegway/packers/factory.py
  - resource: ../../eyegway/communication/variables.py
  - resource: ../../eyegway/hubs/rest/api.py
  - resource: ../../eyegway/hubs/connectors/pipelime.py
  - resource: ../../web/eyegway-svelte/src/lib/Eyegway.ts
---

# Wire format and contracts

Python processes, the REST server, and the browser UI interoperate only through the
conventions below. Treat them as a public contract: changing one breaks consumers
that are not in this repository.

## Redis keys

`HubsParametrization` builds every key name (separator `:`, variable separator `#`).

| Purpose | Key |
| --- | --- |
| Buffer (FIFO list) | `eyegway:hubs:<hub>:buffer` |
| History (list, newest first) | `eyegway:hubs:<hub>:history` |
| Shared variable | `eyegway:hubs_variables:<hub>#<name>` |
| Private variable (hidden from listings) | `eyegway:hubs_variables:<hub>#_<name>` |

Hub discovery lists keys with the `eyegway:hubs:` prefix, so a hub exists only once it
holds data. The `history_frozen` and `buffer_frozen` flags are private variables;
only the literal `True` counts as frozen. Frozen channels silently ignore pushes.

## Message packing

Messages are msgpack documents (`use_bin_type=True`). NumPy arrays become msgpack
extension types, mirrored by the UI in
[`Eyegway.ts`](../../web/eyegway-svelte/src/lib/Eyegway.ts):

| Ext code | Type | Payload (a msgpack map) |
| --- | --- | --- |
| `66` | `TENSOR` | `shape`, `type` (NumPy dtype name), `data` (raw bytes of `tobytes()`). |
| `67` | `IMAGE` | `shape`, `type` (encoder MIME name: `image/jpeg`, `image/png`, `image/tiff`), `data` (encoded bytes). |

Packers are chosen by `HubsConfig.packer` through `PackersFactory`:

| Name | Behavior |
| --- | --- |
| `default`, `smart_images` | `uint8` arrays shaped `(H, W, 3)` become JPEG (quality 90, lossy) and `(H, W)` become PNG; every other array is a tensor. |
| `raw` | All arrays are tensors; nothing is compressed. |

Unpacking returns images as decoded arrays, so a JPEG round trip is not bit-exact. An
unknown packer name raises `ValueError`. Push fails with `ValueError` when the packed
size exceeds `max_payload_size` (default 64 MB; `0` disables the check).
`PicklePacker` exists but is not registered in the factory.

## Connector plain data

`PipelimeHubConnector` converts Pipelime numpy, metadata, binary, and PLY model items
to plain values. A PLY point cloud becomes
`{"eyegway_custom": "pointcloud", "vertices": float32 array, "colors": float32 array in 0..1}`,
which the UI recognizes. In the reverse direction dicts, lists, scalars, bytes, and
arrays become YAML/binary/NPY items. Unsupported items are logged and dropped.

## Shared variables

Variables are stored with `pickle`. Any process that can write to the Redis server can
therefore make Eyegway unpickle arbitrary data when a variable is read, including
through the REST `GET .../variables/<name>` route. Do not expose Redis or the REST
server to untrusted parties, and prefer the message buffers for new data exchange.

## REST routes

All routes live in [`HubsRestAPI`](../../eyegway/hubs/rest/api.py); the live schema is
served at `/docs`. Default port `55221`. Bodies and responses for `push`, `pop`, and
`last` are raw packed bytes (`application/octet-stream`), not JSON.

| Route | Meaning |
| --- | --- |
| `GET /health` | `200` if Redis answers a ping, otherwise `503`. |
| `GET /hubs` | Names of the hubs present in Redis. |
| `GET /hubs/{name}/buffer_size`, `history_size` | Current list lengths. |
| `GET /hubs/{name}/pop?timeout=` | Blocking pop; timeout is clamped to at least 1 s; `204` when empty. |
| `GET /hubs/{name}/last?offset=` | Non-destructive read of the history; `204` when absent. |
| `POST /hubs/{name}/push` | Push the request body as an already packed message. |
| `GET .../buffer_frozen`, `history_frozen`; `POST .../freeze_*`, `unfreeze_*` | Read or change frozen flags. |
| `POST .../clear_buffer`, `clear_history` | Delete the corresponding list. |
| `GET/POST/DELETE /hubs/{name}/variables/{variable}`, `GET .../variables` | Shared variables (JSON `{"value": ...}` on POST). |
