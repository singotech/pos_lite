# Vendored libraries

POS Lite ships its third-party files in this folder so every page works with no
internet connection. Do not replace these with CDN links.

| Library | Version | Files | Source | License |
| --- | --- | --- | --- | --- |
| Bootstrap (CSS only) | 5.3.8 | `bootstrap-5.3.8/bootstrap.min.css` | cdn.jsdelivr.net/npm/bootstrap@5.3.8 | MIT |
| Font Awesome Free | 6.1.1 | `fontawesome-6.1.1/css/all.min.css`, `webfonts/*.woff2` | cdnjs.cloudflare.com | Icons CC BY 4.0, fonts SIL OFL 1.1, code MIT |
| html5-qrcode | 2.3.8 | `html5-qrcode-2.3.8/html5-qrcode.min.js` | unpkg.com/html5-qrcode@2.3.8 | Apache-2.0 |

The Bootstrap and Font Awesome files are byte-identical to the CDN copies the
app used before: their SHA-384 / SHA-512 digests match the `integrity`
attributes that were in the HTML.

Only the `.woff2` Font Awesome fonts are included. Every browser that can run
the scanner supports WOFF2, so the `.ttf` fallbacks referenced in the CSS are
never requested.

To upgrade a library, add a new versioned folder, update the `<link>`/`<script>`
tags and the precache list in `sw.js`, then delete the old folder.
