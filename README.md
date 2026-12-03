# POS Lite

A free point-of-sale app by [Singotech](https://singotech.id) that runs entirely in the browser. Products, settings and
sales are stored on the device that uses them, and the app works with no internet connection.

Live: <https://poslite.singotech.id>

## Local-only by design

POS Lite is the free, single-device edition. Keeping data on the device is a technical guarantee, not just a policy:

- Every library, font, icon and sound ships in this repository (`vendor/`, `assets/`). No CDN is contacted.
- Every page sets a Content-Security-Policy with `connect-src 'self'`, `img-src 'self' data: blob:` and
  `form-action 'none'`. The browser refuses to send data to any other server, even if future code tried.
- There is no account, analytics, tracking or sync. Multi-device sync belongs to the paid cloud edition.

## Features

- **Transaction**: USB/Bluetooth barcode scanners (they type into the code box), the phone camera, or search by code,
  name or category. Amounts show in Rupiah. Enter the amount received to get change; partial payments show the
  amount due. Save, print to a 58/80 mm thermal printer, or reopen a saved sale to edit it.
- **Sales**: today / 7 days / 30 days / all time totals, unpaid amount, best sellers, revenue by payment type,
  searchable history, receipts, CSV import and export.
- **Products**: add, edit, search, categories, CSV import and export.
- **Config**: store details form (name, address, cashier, payment methods, receipt footer, logo upload), full backup
  and restore in one file, storage meter, advanced key/value settings, factory reset.
- **Installable**: Chrome, Edge and Android offer "Install app"; after the first visit every page opens offline.

## Run locally

No build step and nothing to install.

```sh
make run          # serves on http://localhost:8080
make run PORT=9000
make test         # unit tests, Node 18 or newer (CI runs Node 26)
```

Port 6000 was the previous default; browsers block it (`ERR_UNSAFE_PORT`), so do not use it.

The camera scanner and offline mode need a secure context: `localhost` or HTTPS (GitHub Pages works). The HTML files
also open straight from disk, but without camera scanning or offline caching.

## Deploy to GitHub Pages

Publish the repository root as a static site. When you change any file listed in `sw.js`, bump `CACHE_VERSION`
there so installed copies pick up the update on their next visit.

## Data backup

Use **Config > Download full backup**. It saves products, settings and sales in one JSON file; keep it somewhere other
than the device (USB drive, cloud drive, a message to yourself). **Restore from backup** checks the whole file before
replacing anything. Sales reminds you when no backup was downloaded in the last 7 days.

Browsers keep about 5 MB per site. A three-item sale takes about 1.2 KB, roughly 4,000 sales. The storage meter in
Config shows usage, every page warns at 80%, and a save that does not fit is reported instead of silently lost.

## Settings reference

| Key | Default | Purpose |
| --- | --- | --- |
| `merchant_name`, `merchant_address`, `merchant_logo` | POS LITE | Receipt header |
| `merchant_code`, `pic_code` | PL | Receipt numbers: `ST/<merchant_code>/<pic_code>/0001` |
| `pic_name` | POS LITE | Cashier on the receipt |
| `payment_types` | `cash,qris,bank_transfer` | Payment methods offered at checkout |
| `receipt_footer` | Thank you text | Printed under the totals |
| `receipt_branding` | `on` | `off` hides "Made with POS Lite" on receipts |
| `currency_symbol` | `Rp` | Use `none` to hide the symbol |
| `currency_locale` | `id-ID` | Number format, for example `en-US` |

## Project layout

```
index.html sales.html product.html config.html receipt.html   pages
js/database.js   localStorage tables, migrations, saveDB()
js/app.js        service worker, install button, footer, storage warning
js/backup.js     full backup and restore
js/report.js     sales summaries
js/format.js     money formatting
js/csv.js        CSV parse and export
sw.js            offline cache
vendor/          third-party files, see vendor/README.md
tests/           node --test unit tests
```

## License

GPL-3.0. Third-party licenses are listed in `vendor/README.md`.
