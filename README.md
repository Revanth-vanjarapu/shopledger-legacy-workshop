# ShopLedger — Billing, Inventory & Khata ERP

ShopLedger is a Node.js point-of-sale app for wholesale and retail billing. It includes a product catalog, stock tracking, order history, customer credit (Khata), printable GST invoices, and an invoice reconciliation report.

## Run locally

Install Node.js 22 and npm, then run:

```sh
git clone --branch fix/shop https://github.com/Revanth-vanjarapu/shopledger-legacy-workshop.git
cd shopledger-legacy-workshop
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The app uses the bundled sample data. Placing or cancelling orders and recording settlements update the local `data/db.json` file.

## Run the tests

```sh
node --test
```

The invoice tests use in-memory fixtures. They cover GST rates, coupon discounts, rounding, and reconciliation. The `npm test` script is a placeholder.

## Project layout

| Path | Responsibility |
| --- | --- |
| `server.js`, `config.js` | Express entry point and shop, tax, and coupon settings |
| `public/` | Browser UI for the POS, order history, Khata, and audits |
| `routes/` | Catalog, orders, customers, reports, and pricing preview |
| `lib/` | Pricing, inventory, invoices, ledger, reporting, and JSON storage |
| `test/` | Invoice characterization and regression tests |

The invoice fix reuses order pricing for invoice totals and per-line GST. Historical orders can still show reconciliation differences if their original tax or coupon rules differ from the current settings.

## Workshop release

[Download or view the v0.8.4-workshop release](https://github.com/Revanth-vanjarapu/shopledger-legacy-workshop/releases/tag/v0.8.4-workshop). If you download the source archive, extract it and run `npm install` and `npm start` from the extracted directory.
