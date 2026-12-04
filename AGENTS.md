# Repository guide

## Stack

- Node.js application using Express 4 and `body-parser`.
- Browser UI is plain HTML, CSS, and JavaScript served from `public/`.
- Persistence is a JSON file at `data/db.json`, read and written by `lib/store.js`.
- No test framework or test files are currently present.

## Module map

- `server.js`: Express app setup, static UI, route mounting, and printable invoice route.
- `config.js`: port, shop details, tax slabs, inventory defaults, and coupons.
- `routes/`: HTTP endpoints for orders, products/coupons, customers/settlements, reports, pricing preview, and export.
- `lib/`: business logic for orders, pricing, tax, coupons, inventory, customer ledger, invoices, reports, dates, and JSON persistence.
- `public/`: single-page shop interface and its styles and browser logic.
- `data/db.json`: current products, customers, orders, settlements, and audit log.

## Commands

- `npm start` — runs `node server.js` and listens on the configured port (default `3000`).
- `npm test` — currently a placeholder that prints an error and exits unsuccessfully; there is no test suite yet.

## Change rules

- Write characterization tests before changing behaviour.
- Change only the module the ticket is about.
- Tests must never read or write `data/db.json`.
- Add no dependencies.
