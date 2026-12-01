# Launch checklist

Handoff notes only. Do not do any of this until Sam approves go-live. `launch.config.json` stays `launch: false`, and the preview stays `noindex` on github.io.

1. Point canonicals, hreflang, Open Graph URLs, the sitemap, and the sitemap line in `robots.txt` at `https://aquadrone.co.il`. `apply-launch.py` does this when `launch` is set to true.
2. Remove `noindex` from every page.
3. Load `redirects-legacy.json` as real 301 redirects on the host that will serve the site. GitHub Pages cannot send them.
4. Keep HSTS off.
