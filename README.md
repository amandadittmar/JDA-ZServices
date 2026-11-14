# JD A-Z Services LLC — website

Static lead-generation site for JD A-Z Services LLC (Scranton & Dunmore, PA). No build step; Vercel serves the repo root.

## Files
- `index.html` — page, LocalBusiness + FAQPage schema, Open Graph
- `style.css` — brand tokens at the top (`--green #71c200`, `--blue #3085cc`, `--yellow #fce200`, `--ink #231f20`, header/footer `--chrome #d4d4d4`)
- `main.js` — mobile menu and estimate form
- `images/` — optimized WebP built by `scripts/optimize_images.py` from the original project photos (metadata stripped)
- `vercel.json` — caching and security headers

## Service card photos
| Card | Source photo |
|---|---|
| Lawn mowing & trimming | jd_Az_services_20259.jpg |
| Hedge & bush trimming | jd_Az_services_202533.jpg |
| Garden & landscape cleanup | jd_Az_services_202520.jpg |
| Spring & fall cleanups | IMG_9194.jpeg |
| Patio & outdoor spaces | IMG_9231.jpeg |
| Odd jobs & cleaning | toolbox icon from the logo |
| Hero | jd_Az_services_202526.jpg |

Rebuild images: `python3 scripts/optimize_images.py /path/to/originals`

## Estimate form
`data-endpoint` on `#estimateForm` is empty, so submitting opens a pre-filled text to (570) 677-6103.
To receive submissions by email instead, create a Formspree form and set `data-endpoint="https://formspree.io/f/XXXX"`.

## Domain
URLs in canonical/OG/schema/sitemap/robots use `https://jda-zservices.vercel.app`. Replace them all when a custom domain is attached.
