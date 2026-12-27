# Security Policy

## Reporting a vulnerability

Please report security issues privately via
[GitHub Private Vulnerability Reporting](https://github.com/patilakshay111/atmos-in-weather/security/advisories/new)
instead of opening a public issue.

Please include: affected page/feature, reproduction steps, potential impact,
and any suggested fix. Expect an acknowledgement within a few days.

## Scope & posture

- Atmos is a fully static site: no backend, no accounts, no cookies, no
  analytics, no API keys. Location is used only to query keyless public
  weather APIs from your browser.
- Responses are hardened via `vercel.json` (CSP, `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, restrictive `Permissions-Policy`).
- Runtime third-party loads are limited to Google Fonts, Leaflet (jsDelivr,
  pinned version), OpenStreetMap tiles and RainViewer tiles.
- All user-generated strings (place names) are HTML-escaped before insertion.

Out of scope: issues in third-party services (Open-Meteo, RainViewer,
OpenStreetMap, jsDelivr, Google Fonts) — please report those upstream.
