# JD A-Z Services — website v4 ("A to Z. Done right.")

Rebuild from scratch, Nov 19 2026, after Amanda's "too basic / off brand" note. v3 stays in ../jd-az-site-draft as the fallback.

Concept: the site works like a job list. Lime hero with giant condensed type, a tap-to-build "A to Z list" of services that carries into the booking form, checklist ticks for great work / fair prices / honest work, photos as proof.

Files: index.html, style.css, main.js, images/, favicon.ico, robots.txt, sitemap.xml, vercel.json.
Fonts (Google): Big Shoulders Display, Schibsted Grotesk, Caveat.

Launch checklist
- Remove `<meta name="robots" content="noindex">` and the `.preview-bar` div.
- Set `data-endpoint` on #bookForm and #estimateForm (form service), or `data-booking-url` on #bookForm (Square Appointments link).
- Confirm BOOKING_WINDOWS, MIN_NOTICE_HOURS, DAYS_AHEAD in main.js with Jamie.
- Replace the two `.draft-only` boxes (Jamie's own words, Google reviews) or delete them.
- Replace jda-zservices.vercel.app in canonical/OG/schema/sitemap/robots with the real domain.
