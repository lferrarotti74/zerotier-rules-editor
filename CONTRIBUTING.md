# Contributing

## Setup

Node 24 and Docker, or the dev container in `.devcontainer/`.

```bash
(cd backend && npm ci && npm start)     # API on :5000
(cd frontend && npm ci && npm run dev)  # UI on :3000, proxies /api
```

No settings file is needed. To change the ports or the rules the editor starts with, copy
[`.env.example`](.env.example) to `.env` in the repository root and edit it.

## Checks

```bash
node test/verify_rules.js
node --test test/*.test.mjs
(cd frontend && npm run lint && npm run build)
docker build -t zerotier-rules-editor:dev .
```

## Workflow

- Work on `dev`. Changes reach `main` through a pull request. There are no other long-lived branches.
- A new builder option needs to compile: `test/builder.test.mjs` checks every value offered.
- Keep changes to `backend/rule-compiler.js` minimal, and list them in `THIRD_PARTY_NOTICES.md`.
- Releases: see [RELEASING.md](RELEASING.md).
