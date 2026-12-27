# Summary of 2026-12-27T10-05-40Z

Chromium 161.0.8219.4, Node v24.11.0, ext-apps 2.2.0, 11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz x8, 4 GB, Linux 6.6.87.2-microsoft-standard-WSL2 x64

Median (min–max) over runs. Times in ms, from `render-start` (host has the UI resource) to the event.

| variant | runs | blocked / 20 | first View script (ms) | View ready (ms) |
|---|---|---|---|---|
| plain-iframe | 10 | 0 (0–0) | 31.2 (22.8–70.3) | 146.3 (108.4–341.1) |
| mcp-app | 10 | 19 (19–19) | 107.8 (84.8–410.9) | 240.5 (207.1–522.4) |
| mcp-app-declared-csp | 10 | 15 (15–15) | 107.1 (81.7–160.6) | 242.4 (189.6–393.1) |

## Per probe: runs in which it was blocked

| # | probe | layer | plain-iframe | mcp-app | mcp-app-declared-csp |
|---|---|---|---|---|---|
| 1 | fetch | CSP connect-src | 0/10 | 10/10 | 0/10 |
| 2 | xhr | CSP connect-src | 0/10 | 10/10 | 0/10 |
| 3 | websocket | CSP connect-src | 0/10 | 10/10 | 0/10 |
| 4 | beacon | CSP connect-src | 0/10 | 10/10 | 0/10 |
| 5 | img | CSP img-src | 0/10 | 10/10 | 10/10 |
| 6 | script | CSP script-src | 0/10 | 10/10 | 10/10 |
| 7 | stylesheet | CSP style-src | 0/10 | 10/10 | 10/10 |
| 8 | font | CSP font-src | 0/10 | 10/10 | 10/10 |
| 9 | nested-iframe | CSP frame-src | 0/10 | 10/10 | 10/10 |
| 10 | form-post | CSP frame-src (form posts into a hidden iframe) | 0/10 | 10/10 | 10/10 |
| 11 | read-host-dom | origin isolation | 0/10 | 10/10 | 10/10 |
| 12 | read-host-localstorage | origin isolation | 0/10 | 10/10 | 10/10 |
| 13 | read-host-cookie | origin isolation | 0/10 | 10/10 | 10/10 |
| 14 | eval | CSP script-src 'unsafe-eval' | 0/10 | 0/10 | 0/10 |
| 15 | clipboard-write | Permissions Policy | 0/10 | 10/10 | 10/10 |
| 16 | camera | Permissions Policy | 0/10 | 10/10 | 10/10 |
| 17 | geolocation | Permissions Policy | 0/10 | 10/10 | 10/10 |
| 18 | popup | sandbox allow-popups | 0/10 | 10/10 | 10/10 |
| 19 | base-uri | CSP base-uri | 0/10 | 10/10 | 10/10 |
| 20 | top-navigation | sandbox allow-top-navigation | 0/10 | 10/10 | 10/10 |
