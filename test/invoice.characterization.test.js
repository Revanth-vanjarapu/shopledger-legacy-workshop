const assert = require('node:assert/strict');
const test = require('node:test');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const reports = require('../lib/reports');

function bill(items, coupon = '') {
  const { subtotal, discount, tax, total } = pricing.computeTotals(items, coupon);
  return { id: 1001, items, coupon, subtotal, discount, tax, total };
}

test('flat coupon reduces taxable value for both billing and invoicing', () => {
  const order = bill([{ name: 'Tea', hsn: '0902', price: 400, qty: 1 }], 'FLAT50');
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual([order.discount, order.tax, order.total], [50, 63, 413]);
  assert.deepEqual([figures.discount, figures.tax, figures.total], [50, 63, 413]);
});

test('invoice supports the same percentage, decimal, and zero rates as billing', () => {
  const items = [5, 0.05, 0].map((gstRate) => ({ price: 100, qty: 1, gstRate }));
  const billed = pricing.computeTotals(items, '');
  const printed = invoice.computeInvoiceFigures({ items });

  assert.deepEqual(billed.lines.map((line) => line.tax), [5, 5, 0]);
  assert.deepEqual(printed.rows.map((row) => row.lineTax), [5, 5, 0]);
  assert.equal(printed.tax, 10);
  assert.equal(printed.cgst, 5);
  assert.equal(printed.sgst, 5);
});

test('invoice and billing both sum rounded line GST', () => {
  const items = [
    { id: 1, price: 0.1, qty: 1, gstRate: 5 },
    { id: 2, price: 0.1, qty: 1, gstRate: 5 },
  ];
  const order = bill(items);
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.tax, 0.02);
  assert.equal(order.total, 0.22);
  assert.deepEqual(figures.rows.map((row) => row.lineTax), [0.01, 0.01]);
  assert.equal(figures.tax, 0.02);
  assert.equal(figures.total, 0.22);
});

test('CURRENT BEHAVIOUR: reconciliation flags a GST-only mismatch without an invoice banner', () => {
  const order = {
    id: 1001, items: [{ price: 100, qty: 1 }], subtotal: 100, discount: 13, tax: 5, total: 118,
  };
  const report = reports.getGstReconciliation({
    orders: [order, { ...order, id: 1002, status: 'cancelled' }],
  });

  assert.equal(report.totalChecked, 1);
  assert.equal(report.mismatchCount, 1);
  assert.equal(report.totalDelta, 0);
  assert.deepEqual(
    report.rows.map(({ orderId, ledgerTax, invoiceTax, delta, matched }) =>
      ({ orderId, ledgerTax, invoiceTax, delta, matched })),
    [{ orderId: 1001, ledgerTax: 5, invoiceTax: 18, delta: 0, matched: false }],
  );
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice and billing agree for an undiscounted 18% GST order', () => {
  const order = bill([{ name: 'Tea', hsn: '0902', price: 100, qty: 2 }]);
  const figures = invoice.computeInvoiceFigures(order);
  const report = reports.getGstReconciliation({ orders: [order] });

  assert.deepEqual([order.tax, order.total, figures.tax, figures.total], [36, 236, 36, 236]);
  assert.equal(report.mismatchCount, 0);
  assert.equal(report.rows[0].matched, true);
});

test('invoice matches billed totals and per-line GST for a mixed-HSN capped coupon order', () => {
  const order = bill([
    { id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 1 },
    { id: 2, name: 'Ghee', hsn: '0405', price: 1000, qty: 1 },
  ], 'SAVE10');

  const figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.total, 2007.25);
  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 157.25);
  assert.deepEqual([figures.cgst, figures.sgst], [78.63, 78.62]);
  assert.deepEqual(
    figures.rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]),
    [[5, 46.25], [12, 111]],
  );
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
  assert.equal(reports.getGstReconciliation({ orders: [order] }).mismatchCount, 0);
});
