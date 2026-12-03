---
type: Playbook
title: Extending Eyegway
description: Adding packers, connectors, views, REST routes, CLI commands, and UI panels.
tags: [extending, packers, connectors, rest, cli]
sources:
  - resource: ../../eyegway/packers/factory.py
  - resource: ../../eyegway/packers/numpy.py
  - resource: ../../eyegway/hubs/connectors/__init__.py
  - resource: ../../eyegway/hubs/connectors/pipelime.py
  - resource: ../../eyegway/hubs/viewers/__init__.py
  - resource: ../../eyegway/hubs/rest/api.py
  - resource: ../../eyegway/cli/hubs.py
  - resource: ../../eyegway/utils/generators.py
  - resource: ../../web/eyegway-svelte/src/lib/Eyegway.ts
---

# Extending Eyegway

Read [wire format and contracts](wire-format-and-contracts.md) first: most extensions
touch a contract shared with the web UI or with other deployed processes.

## A new packer

Build a `MessagePacker` from a parser and an unparser (see
`message_packer_smart_images` in [`factory.py`](../../eyegway/packers/factory.py)) and
register it in `PackersFactory.PACKERS`; users select it with the `packer` setting.
New msgpack extension codes must be added to `CustomMessageTypes` and mirrored in the
UI's `EyegwayDataTypes`, otherwise the browser cannot decode them. Add the image
format to `ImageEncodersMap` in [`images.py`](../../eyegway/packers/images.py) for a
new encoder. Cover round trips in [`tests/eyegway/packers/`](../../tests/eyegway/packers/).

## A new connector

Subclass `HubConnector` (`world_to_hub`, `hub_to_world`) and append an instance to
`hub.connectors`; connectors run in list order on push and again, in the same order,
on pop. The hub factory methods do not install connectors, callers add them.
Follow `PipelimeHubConnector`: pass-through for unknown input types, log and skip
what cannot be converted.

## A new history view

Subclass `HubView` and implement `_rearrange(elements)`; the base class provides the
sync and async `view(hub)` entry points. Add cases to `test_viewers.py`.

## A new REST route or hub operation

Implement the operation on both `MessageHub` and `AsyncMessageHub`, then add the route
in `HubsRestAPI.__init__` and its handler (the server only uses the async hub).
Update the route table in the contracts guide and the UI client
[`Eyegway.ts`](../../web/eyegway-svelte/src/lib/Eyegway.ts) if the browser needs it.
Add a test in `test_hub_api.py`; the existing ones drive the API with `fakeredis`.

## A new CLI command

Add a function decorated with `@cli_hubs.command` in
[`cli/hubs.py`](../../eyegway/cli/hubs.py). Import heavy modules inside the function,
as the existing commands do, to keep `eyegway --help` fast. Update the CLI list in
the README.

## A new demo generator

Subclass `DataGenerator` in [`generators.py`](../../eyegway/utils/generators.py) and
return a dict from `generate()`; `DataPusher` runs it against a sync or async hub.

## Releasing a changed contract

A change to key names, extension codes, or REST payloads needs a version bump in
`eyegway/__init__.py` and in the UI `package.json`, and both Docker images must be
rebuilt, since the server and UI are deployed independently.
