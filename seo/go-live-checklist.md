# Go-live checklist

The preview at `versions/banner-clean-swap-title-v2/` replaces the WordPress site on `aquadrone.co.il`. Until this list is done, the preview stays `noindex` and its canonicals stay on the GitHub Pages host.

Do not edit the live WordPress site while preparing this. Fetching it is fine. Publishing is a cutover, not an in-place edit of WordPress.

## One mechanical step for the domain

`seo/site.config.json` holds the only two origins:

- `previewOrigin` — current GitHub Pages folder
- `productionOrigin` — `https://aquadrone.co.il`

From the repo root, on the copy that will be deployed as the site root:

```bash
python3 seo/swap-production-urls.py          # dry run
python3 seo/swap-production-urls.py --apply  # writes the production copy
```

That script:

- replaces the preview origin in canonical, hreflang, Open Graph, Twitter, JSON-LD and sitemap URLs
- changes `noindex,nofollow` to `index,follow` on every page except `/thank-you/` and `/en/thank-you/`
- adds `Disallow: /versions/`, `Disallow: /thank-you/` and `Disallow: /en/thank-you/` to `robots.txt`

It does not upload anything and it does not touch `aquadrone.co.il`.

## Before the swap

1. Deploy this folder as the **site root**, not under `/versions/`. Other preview folders must not be published.
2. Confirm the homepage `<title>` is exactly `ניקוי באמצעות רחפן לחזיתות וחלונות | אקוודרון`.
3. Confirm the homepage H1 text is exactly `ניקוי חזיתות וחלונות באמצעות רחפנים`.
4. Confirm the homepage meta description is exactly `אקוודרון מתמחה בניקוי באמצעות רחפן – ניקוי חלונות בגובה, חזיתות מבנים, קירות מסך וחיפויים. שירות מקצועי בפריסה ארצית, ללא צורך בפיגומים. לקבלת הצעת מחיר.`
5. Run the crawl in `seo/crawl-preview.py` against the production host after deploy, before submitting the sitemap.
6. Keep Hebrew slugs. Do not rename a URL that is `match` in `seo/redirect-map.csv`.

## Redirects

Publish every `redirect` and `legacy-redirect` row in `seo/redirect-map.csv` as a **301** on the production host. One hop only. Do not chain them.

Priority before cutover, because these URLs have their own impressions and unique copy:

- `/roof-parapet-cleaning/` and `/en/roof-parapet-cleaning/` — parapet queries. A same-path page is better than the interim 301 to roof cleaning.
- `/logistics-building-facade-cleaning/` and its English pair — the only place the 18,000 sqm / four-day case study is stated. A same-path page is better than the interim 301.

The other ten missing sitemap URLs 301 to the closest existing page. See the `reason` column. Do not invent thin pages for them.

Keep the eight legacy 301s (old `הדור-הבא` slugs, `מבנים-מסחריים-2`, the `סולי` typo, and the truncated no-rope-access slug). The live site already returns those.

`/thank-you/` is preview-only. Leave it noindex and out of the sitemap.

## robots.txt and sitemap

After `--apply`:

- `robots.txt` allows `/`, disallows `/versions/`, and lists `Sitemap: https://aquadrone.co.il/sitemap.xml`.
- `sitemap.xml` is the index. `sitemap-he.xml` and `sitemap-en.xml` list only real pages, with reciprocal hreflang.
- Do not list `/thank-you/`, `/versions/`, or any URL that 301s.

## Search Console

1. Confirm the `aquadrone.co.il` property (domain property if it already exists).
2. Submit `https://aquadrone.co.il/sitemap.xml`.
3. Inspect the homepage, `/en/`, one Hebrew service URL and one English service URL. Canonical must be the production URL, indexable, and the Hebrew/English pair must point at each other.
4. Watch Coverage and the page report for 28 days: redirects should land on `match` URLs, not on 404s, and the homepage queries in `seo/keyword-map.md` should stay on `/`.

## What stays out

- No street address, postcode or geo in schema or copy. No `LocalBusiness`.
- No demo wording.
- No recompressed or downscaled media.
- The commercial service page video is unchanged.
- Client logos stay below the industry cards.
