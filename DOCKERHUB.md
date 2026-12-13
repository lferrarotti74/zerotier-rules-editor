# ZeroTier Rules Editor

A self-hosted web editor and validator for ZeroTier flow rules. Write rules or assemble
them in a form-based builder, check them with ZeroTier's own rule compiler, and preview
the result before applying it to your network.

Source, documentation and issues: <https://github.com/lferrarotti74/zerotier-rules-editor>

## Quick start

```bash
docker run -d -p 5000:5000 lferrarotti74/zerotier-rules-editor:latest
```

Open <http://localhost:5000>.

## Docker Compose

```yaml
services:
  zerotier-rules-editor:
    image: lferrarotti74/zerotier-rules-editor:latest
    ports:
      - "5000:5000"
    restart: unless-stopped
```

## Settings

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Port inside the container |
| `DEFAULT_POLICY` | built in | Rules shown when the editor loads |
| `APP_VERSION` | built in | Version shown in the footer, without the leading `v` |

## Image

- `linux/amd64` and `linux/arm64`, Alpine based
- Runs as the non-root `node` user, with a health check on `/health`
- Published with SBOM and provenance attestations

## Good to know

- There is no login: keep it on a trusted network.
- The code editor is downloaded from the jsDelivr CDN, so the browser needs internet access.

## License

MIT. The ZeroTier rule compiler it includes is under the MPL 2.0; notices are in the image
under `/app`. This project is not affiliated with or endorsed by ZeroTier, Inc. and is not
responsible for third-party code. It is provided "as is", without warranty.
