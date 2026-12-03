---
okf_version: "0.2"
---

# Eyegway knowledge

## Understand the repository

- [Architecture](architecture.md) - Layers, module responsibilities, and how data flows through a hub.
- [Wire format and contracts](wire-format-and-contracts.md) - Redis keys, message packing, REST routes, and shared variables.
- [Web UI and deployment](web-ui-and-deployment.md) - The Svelte monitoring UI, its settings, and the Docker images.

## Work on the repository

- [Development](development.md) - Environment setup, focused checks, packaging, and documentation maintenance.
- [Extending Eyegway](extending.md) - Adding packers, connectors, views, REST routes, CLI commands, and UI panels.

## About this bundle

These source-linked guides use
[Open Knowledge Format 0.2](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md).
Read this index first and open the concepts relevant to the task. Each concept's
YAML `sources` names its implementation evidence; relative paths resolve from
that concept's directory. Follow the sources for exact behavior and update the
guide when the implementation changes.

The bundle is maintained alongside the repository and references code outside
`docs/knowledge/`; retain the checkout when distributing it. It requires no
documentation build or runtime imports. Optional trust metadata is omitted;
these pages do not claim independent verification or human review.

[AGENTS.md](../../AGENTS.md) provides repository working instructions.
[README.md](../../README.md) explains product usage and setup, and
[ARTIFACTS.yaml](../../ARTIFACTS.yaml) declares deliverable families.
