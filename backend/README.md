# Backend

Express server that compiles rules and serves the built frontend from `public/`.

- `POST /api/compile`: runs `rule-compiler.js` on JSON `{"script": "..."}` or `text/*` input.
- `GET /config.js`: runtime settings (`DEFAULT_POLICY`, `APP_VERSION`) for the frontend.
- `GET /health`: health check.
- Any other path returns `index.html`.

Start with `npm start` (port `5000`, or `PORT`). The compiler is ZeroTier's, see
[README_COMPILER.md](README_COMPILER.md).
