# Airo analytics connection

The Admin Analytics tab is prepared for Airo's site-wide reporting. The current GitHub Pages build does not have shared tracking connected. Browser diagnostics are kept separate and must never be represented as site-wide totals.

When deploying the update, configure Airo's tracking for all visitors, then set `reportUrl` in `analytics-config-v525.json` to the real reporting adapter endpoint. No Airo endpoint is assumed or invented. The endpoint must authenticate the admin on the server; the game's local admin flag is not server authorization. Do not place provider secrets or API keys in client files. HTTPS and credentialed CORS are needed if the reporting service is on another origin.

The adapter receives `GET <reportUrl>?days=1|7|30|90` and should return real aggregated tracking data:

```json
{
  "scope": "site-wide",
  "provider": "Airo",
  "periodDays": 30,
  "visits": 0,
  "uniqueVisitors": 0,
  "averageVisitSeconds": 0,
  "pageViews": 0,
  "daily": [{"date": "YYYY-MM-DD", "visits": 0}]
}
```

These zero values describe the schema only; they are not seeded or displayed as website statistics. `visits`, `periodDays`, `scope` and `averageVisitSeconds` are required. Unique visitors, page views and the daily breakdown are optional. Missing optional metrics show “Not reported.” Unsupported, unauthorized or failed reports show a clear unavailable state. Historical site-wide metrics cannot be reconstructed from the old browser-local game counters.

The lightweight local tracker counts one page load per visit, measures elapsed time, excludes hidden/idle time from engaged time, and retains at most 250 visits for 90 days in that browser. It sends no tracking events to an external service; Airo's site-wide collection remains a separate deployment integration.

Airo may instead inject `globalThis.zercondaSiteAnalyticsConfig = { provider: "Airo", reportUrl: "<real authenticated reporting URL>" }` before opening the Admin dashboard. This overrides the JSON configuration and allows an Airo-hosted deployment to use its own authenticated reporting service. Neither configuration accepts private provider credentials.
