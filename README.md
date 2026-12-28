# School Bill Generator

An installable, offline-capable Progressive Web App for generating, previewing and printing student fee demand bills. School identity and contact details are configurable in the application.

**Developer:** skwebs  
**GitHub:** https://github.com/skwebs

## Project structure

```text
 school-bill-generator/
 ├── index.html
 ├── manifest.webmanifest
 ├── sw.js
 ├── README.md
 ├── css/
 │   ├── base.css
 │   ├── bill-layout.css
 │   └── components.css
 ├── js/
 │   ├── app.js
 │   ├── zoom-mobile.js
 │   ├── zoom-desktop.js
 │   └── pwa.js
 └── assets/
     ├── icons/
     │   ├── icon-192.webp
     │   └── icon-512.webp
     └── fonts/
         ├── DemandSans-Regular.ttf
         ├── DemandSans-Bold.ttf
         └── DemandHeading.ttf
```

## Local development

Run a local HTTP server from this directory:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`. Do not use `file://`; service workers and some browser APIs require HTTP or HTTPS.

## Deployment

Upload the complete folder contents to an HTTPS host. Preserve relative paths and folder structure.

## PWA and offline support

- `sw.js` precaches the application shell, icons and fonts.
- SheetJS and QRCode.js are cached when available online.
- CSV import remains available offline; first-time Excel library caching requires an online visit.
- Increment `CACHE_NAME` in `sw.js` when changing application files so installed clients receive the updated app shell.

## Application identity

The bundled WebP application icons are retained. School name, address, email, website and school logo are configurable by each installation; the repository starts with generic demo details and does not include a specific school's logo or contact information.

## Change safety

- Preserve the existing application interface and bill design.
- Keep four bills per A4 page.
- Do not change existing local-storage keys without a migration plan.
- Keep stylesheet and script order stable unless dependencies are deliberately refactored.
