# AERVYN: ECHOES OF TIME — SEO & METADATA GUIDE (PROMPT 21)

## 1. Configured HTML Metadata (`frontend/index.html`)
- **Title & Description:** Accurate single-player 3D action-adventure web game summary referencing Three.js, React 19, and Laravel 12.
- **Canonical Link:** `<link rel="canonical" href="https://aervyn.game/" />` (update domain during buyer deployment).
- **Favicon & Touch Icon:** Official `public/assets/aervyn-logo.png`.
- **Open Graph & Twitter Cards:** Complete `og:type`, `og:title`, `og:description`, `og:image`, `og:image:alt`, `twitter:card`, `twitter:image` pointing to approved official branding.
- **JSON-LD Schema:** Factual `@type: VideoGame` structured data (no fabricated star ratings, player counts, or review snippets).

## 2. Crawler Files (`frontend/public/`)
- **`robots.txt`:** Allows public marketing/demo routes while disallowing `/admin/` and `/api/`; links `sitemap.xml`.
- **`sitemap.xml`:** Lists `/`, `/trailer`, `/product`, `/presentation`, `/brochure`, `/buyer-demo`, and `/demo`.

## 3. Clean URL Architecture
React Router provides clean human-readable URLs across all public showcase pages without hashbang (`#!`) fragmentation.
