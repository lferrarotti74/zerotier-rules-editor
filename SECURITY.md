# Security Policy

## Supported versions

Only the latest released version receives fixes.

## Reporting a vulnerability

Please do **not** open a public issue. Use GitHub's private reporting instead:
**Security** tab of this repository, then **Report a vulnerability**.

Include the affected version (shown in the page footer), the steps to reproduce and the impact.

## Deployment model

This project is meant for a **trusted local network**.

- There is no login. CORS is not enabled, so web pages from other origins cannot read API responses;
  this is not access control, and any client that can reach the port can use the API.
- The compiler runs on the server on whatever text it receives.
- Do not expose the port to the internet. For remote access use a VPN or an authenticating
  reverse proxy.
- The browser loads the Monaco editor from the jsDelivr CDN.
