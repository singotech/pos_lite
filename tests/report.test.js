const test = require("node:test")
const assert = require("node:assert/strict")
const { periodStartDate, salesInPeriod, summarizeSales } = require("../js/report.js")

const item = (code, name, qty, price) => ({
  product_code: code, product_name: name, product_qty: String(qty), product_price: String(price),
  product_price_total: String(qty * price)
})

const sales = [
  { datetime: "2026-12-03 09:00:00", total: "64000", payment: "100000", paid: true, payment_type: "cash",
    data: [item("1", "Espresso", 2, 18000), item("3", "Latte", 1, 28000)] },
  { datetime: "2026-12-02 15:00:00", total: "56000", payment: "0", paid: false, payment_type: "qris",
    data: [item("3", "Latte", 2, 28000)] },
  { datetime: "2026-11-01 10:00:00", total: "18000", payment: "10000", paid: false, payment_type: "qris",
    data: [item("1", "Espresso", 1, 18000)] }
]

test("period start dates are local calendar days", () => {
  const now = new Date(2026, 11, 3, 14, 30)
  assert.equal(periodStartDate("today", now), "2026-12-03")
  assert.equal(periodStartDate("7d", now), "2026-11-27")
  assert.equal(periodStartDate("30d", now), "2026-11-04")
  assert.equal(periodStartDate("all", now), null)
})

test("filters sales by start date", () => {
  assert.equal(salesInPeriod(sales, "2026-12-02").length, 2)
  assert.equal(salesInPeriod(sales, null).length, 3)
})

test("summarizes revenue, unpaid amounts, best sellers and payment types", () => {
  const summary = summarizeSales(sales)
  assert.equal(summary.count, 3)
  assert.equal(summary.revenue, 138000)
  assert.equal(summary.unpaidCount, 2)
  assert.equal(summary.outstanding, 56000 + 8000)
  assert.deepEqual(summary.topProducts.map((p) => [p.name, p.qty]), [["Latte", 3], ["Espresso", 3]], "equal quantity: higher revenue first")
  assert.deepEqual(summary.byPaymentType.map((p) => [p.type, p.count, p.revenue]), [["qris", 2, 74000], ["cash", 1, 64000]], "highest revenue first")
})

test("an empty period gives zeros, not errors", () => {
  const summary = summarizeSales([])
  assert.equal(summary.count, 0)
  assert.equal(summary.revenue, 0)
  assert.deepEqual(summary.topProducts, [])
})
