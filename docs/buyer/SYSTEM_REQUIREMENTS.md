# AERVYN: ECHOES OF TIME — System & Browser Requirements

## Server / Backend Requirements
- **PHP:** `8.2+` (`8.3.36` tested); extensions required: `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `ctype`, `fileinfo`. **Production Recommendation:** Enable `Zend OPcache` under PHP-FPM.
- **Database:** MySQL `8.0+` or MariaDB `10.11+` (`10.11.16-MariaDB` verified locally).
- **Web Server / Tooling:** Nginx or Apache (`deployment/nginx/aervyn.conf`, `deployment/apache/aervyn.conf`), Composer `2.x`, Node.js `20+` LTS & npm (build step).

## Client / Player Browser Compatibility
- **Desktop:** Google Chrome (`verified`), Microsoft Edge (`verified`), Mozilla Firefox (`headless landing screenshot verified; interactive WebGL session unscripted`), modern Safari (`expected to work — requires WebGL 2.0` — `NOT TESTED` locally).
- **Mobile / Tablet:** Responsive layouts verified `360px`–`1920px` via Chromium touch emulation; physical iOS/Android hardware battery & thermals **`NOT TESTED`**.
