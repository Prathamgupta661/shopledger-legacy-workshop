'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var reports = require('../lib/reports');

// These line items mirror the fields routes/orders.js stores on a new order.
// All fixtures are in memory; these tests never load the JSON store.
function orderFor(items, coupon) {
  var totals = pricing.computeTotals(items, coupon || '');
  return {
    id: 42,
    date: '28/11/2026',
    customer: 'In-memory customer',
    paymentMode: 'cash',
    status: 'completed',
    items: items,
    coupon: coupon || '',
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total
  };
}

test('CURRENT BEHAVIOUR: invoice uses the HSN GST slab on order lines and matches billed totals', function () {
  var order = orderFor([
    { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 640, qty: 1 }
  ]);
  var billed = pricing.computeTotals(order.items, order.coupon);
  var invoiceFigures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { tax: billed.tax, total: billed.total },
    { tax: 32, total: 672 }
  );
  assert.deepEqual(
    { tax: invoiceFigures.tax, total: invoiceFigures.total, lineGstPercent: invoiceFigures.rows[0].gstPercent },
    { tax: 32, total: 672, lineGstPercent: 5 }
  );
});

test('CURRENT BEHAVIOUR: invoice matches capped percent coupon and post-discount HSN tax from pricing', function () {
  var order = orderFor([
    { id: 1, sku: 'OIL-002', name: 'Groundnut oil', hsn: '1508', price: 1120, qty: 2 }
  ], 'SAVE10');
  var billed = pricing.computeTotals(order.items, order.coupon);
  var invoiceFigures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, total: billed.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
  assert.deepEqual(
    { subtotal: invoiceFigures.subtotal, discount: invoiceFigures.discount, tax: invoiceFigures.tax, total: invoiceFigures.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
});

test('CURRENT BEHAVIOUR: invoice matches flat coupon, HSN GST, and tax split from pricing', function () {
  var order = orderFor([
    { id: 7, sku: 'DRY-002', name: 'Butter', hsn: '0405', price: 260, qty: 1 },
    { id: 8, sku: 'BEV-001', name: 'Tea', hsn: '0902', price: 140, qty: 1 }
  ], 'FLAT50');
  var billed = pricing.computeTotals(order.items, order.coupon);
  var invoiceFigures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total },
    { discount: 50, tax: 49.35, cgst: 24.68, sgst: 24.67, total: 399.35 }
  );
  assert.deepEqual(
    { discount: invoiceFigures.discount, tax: invoiceFigures.tax, cgst: invoiceFigures.cgst, sgst: invoiceFigures.sgst, total: invoiceFigures.total },
    { discount: 50, tax: 49.35, cgst: 24.68, sgst: 24.67, total: 399.35 }
  );
});

test('CURRENT BEHAVIOUR: invoice figures and reconciliation report agree with recorded billing totals', function () {
  var order = orderFor([
    { id: 2, sku: 'GRN-002', name: 'Dal', hsn: '0713', price: 165, qty: 2 }
  ]);
  var reconciliation = reports.getGstReconciliation({
    orders: [order],
    products: [],
    customers: []
  });
  var html = invoice.render(order);

  assert.deepEqual(
    {
      totalChecked: reconciliation.totalChecked,
      mismatchCount: reconciliation.mismatchCount,
      ledgerTax: reconciliation.rows[0].ledgerTax,
      invoiceTax: reconciliation.rows[0].invoiceTax,
      ledgerTotal: reconciliation.rows[0].ledgerTotal,
      invoiceTotal: reconciliation.rows[0].invoiceTotal,
      delta: reconciliation.rows[0].delta,
      matched: reconciliation.rows[0].matched
    },
    {
      totalChecked: 1,
      mismatchCount: 0,
      ledgerTax: 16.5,
      invoiceTax: 16.5,
      ledgerTotal: 346.5,
      invoiceTotal: 346.5,
      delta: 0,
      matched: true
    }
  );
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
  assert.match(html, /346\.50/);
});

test('CURRENT BEHAVIOUR: invoice matches pricing when an explicit gstRate is present', function () {
  var figures = invoice.computeInvoiceFigures({
    items: [{ name: 'Rice', price: 640, qty: 1, gstRate: 5 }],
    coupon: ''
  });

  assert.deepEqual(
    { tax: figures.tax, total: figures.total, lineGstPercent: figures.rows[0].gstPercent },
    { tax: 32, total: 672, lineGstPercent: 5 }
  );
});
