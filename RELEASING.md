# Releasing

## Release routine

1. On `dev`, set the new version in three places (CI checks that they match):
   `env/.env`, `frontend/package.json` and `backend/package.json`. Update the lock files with
   `npm install --package-lock-only` in both folders.
2. Commit, push, and open a pull request to `main`. Merge with a merge commit once the checks pass.
3. **Build and publish** runs on `main` and pushes `latest` and the version tag to Docker Hub
   and GHCR.
4. Run **Actions -> Create release** with the same tag (dry run first).

A push to `main` without a version bump publishes the same version tag again, and so does the
daily rebuild when the Alpine base image changes.

## Repository settings used by the workflows

| Name | Type | Purpose |
|---|---|---|
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | secret | publish to Docker Hub, Docker Scout |
| `REPO_TOKEN` | secret (Actions and Dependabot) | store the base image digest, merge Dependabot pull requests |
| `SONAR_TOKEN` | secret | SonarCloud analysis |
| `ENABLE_PUSH` | variable | `true` enables publishing, Scout and the Docker Hub overview |
| `ENABLE_SONAR` | variable | `true` enables SonarCloud analysis |
| `IMAGE_ARCHS` | variable, optional | default `linux/amd64,linux/arm64` |
