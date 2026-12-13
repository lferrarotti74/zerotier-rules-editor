# ZeroTier Rules Editor

[![CI](https://github.com/lferrarotti74/zerotier-rules-editor/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/lferrarotti74/zerotier-rules-editor/actions/workflows/ci.yml)
[![Build and publish](https://github.com/lferrarotti74/zerotier-rules-editor/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/lferrarotti74/zerotier-rules-editor/actions/workflows/build.yml)
[![Release](https://img.shields.io/github/v/release/lferrarotti74/zerotier-rules-editor)](https://github.com/lferrarotti74/zerotier-rules-editor/releases)
[![Docker Pulls](https://img.shields.io/docker/pulls/lferrarotti74/zerotier-rules-editor)](https://hub.docker.com/r/lferrarotti74/zerotier-rules-editor)
[![Docker Image Size](https://img.shields.io/docker/image-size/lferrarotti74/zerotier-rules-editor/latest)](https://hub.docker.com/r/lferrarotti74/zerotier-rules-editor)
[![License](https://img.shields.io/github/license/lferrarotti74/zerotier-rules-editor)](LICENSE)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=lferrarotti74_zerotier-rules-editor&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=lferrarotti74_zerotier-rules-editor)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=lferrarotti74_zerotier-rules-editor&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=lferrarotti74_zerotier-rules-editor)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=lferrarotti74_zerotier-rules-editor&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=lferrarotti74_zerotier-rules-editor)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=lferrarotti74_zerotier-rules-editor&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=lferrarotti74_zerotier-rules-editor)

A self-hosted web editor and validator for [ZeroTier flow rules](https://docs.zerotier.com/rules/).
Write rules, or assemble them in a form-based builder, and check them with ZeroTier's own
rule compiler before pasting them into your network. It runs as a single Docker container.

> This is an independent project, not affiliated with or endorsed by ZeroTier, Inc.

## Features

- **Code editor** (Monaco) with highlighting and completion for the rule language.
- **Visual builder**: macros, capabilities and rules with `accept`, `drop`, `break` and `tee`,
  matching on EtherType, IP protocol, characteristics, ports, ZeroTier, IP and MAC addresses
  and tags.
- **Compile and preview**: errors with line and column, a readable view of the compiled
  rules, and the raw JSON.

Limits:

- The builder writes into the code editor. It does not read existing code back.
- Nested `or` logic and tag definitions are only available in the code editor.
- The code editor is downloaded from the jsDelivr CDN, so the browser needs internet access.
- As in ZeroTier's compiler, write `accept ;` (with a space) when more rules follow.

## Quick start

```bash
docker run -d -p 5000:5000 lferrarotti74/zerotier-rules-editor:latest
```

Or with the [`docker-compose.yml`](docker-compose.yml) of this repository:

```bash
docker compose up -d
```

Then open <http://localhost:5000>. Images are built for `linux/amd64` and `linux/arm64`.

## Settings

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Port inside the container |
| `DEFAULT_POLICY` | built in | Rules shown when the editor loads and after "Reset Session" |
| `APP_VERSION` | built in | Version shown in the footer, without the leading `v` |

## API

`POST /api/compile` with `{"script": "accept;"}` (or the rules as `text/plain`).
It returns `rules`, `capabilities` and `tags`, or status 400 with the line, column and
message. `GET /health` is used by the container health check.

The application has no login. Keep it on a trusted network (see [SECURITY.md](SECURITY.md)).

## Development

- [`frontend/`](frontend/README.md): React and Vite
- [`backend/`](backend/README.md): Express server and the rule compiler
- [`zerotier-rules-knowledge/`](zerotier-rules-knowledge/README.md): notes on the rule language
- [CONTRIBUTING.md](CONTRIBUTING.md), [RELEASING.md](RELEASING.md), [PROJECT_NOTES.md](PROJECT_NOTES.md)

## License

[MIT](LICENSE). The ZeroTier rule compiler and the constants derived from it are under the
MPL 2.0: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
