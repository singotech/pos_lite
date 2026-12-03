const test = require("node:test")
const assert = require("node:assert/strict")
const { buildBackup, validateBackup, backupFilename } = require("../js/backup.js")

function fakeDb(tables) {
  return {
    queryAll(name) {
      return tables[name].map((row, index) => Object.assign({ ID: index + 1 }, row))
    }
  }
}

const sale = {
  reference: "ST/PL/PL/0001", timestamp: 1764720000, datetime: "2026-12-03 10:00:00",
  data: [{ product_code: "100001", product_name: "Espresso", product_price: "18000", product_qty: "2", product_price_total: "36000" }],
  total: "36000", payment: "50000", change: "14000", paid: true, customer_name: "", payment_type: "cash"
}

// Deep copy so a test that corrupts its backup cannot leak into the next one.
function validBackup() {
  return JSON.parse(JSON.stringify(buildBackup(fakeDb({
    products: [{ product_code: "100001", product_name: "Espresso", product_category: "Coffee", product_price: "18000" }],
    config: [{ key: "merchant_name", value: "POS LITE" }],
    sales: [sale]
  }), new Date("2026-12-03T03:00:00Z"))))
}

test("a fresh backup validates and round-trips every table", () => {
  const backup = validBackup()
  assert.equal(backup.app, "pos-lite")
  assert.equal(backup.products[0].ID, undefined, "row IDs are not exported")
  const clean = validateBackup(backup)
  assert.equal(clean.products.length, 1)
  assert.equal(clean.config[0].value, "POS LITE")
  assert.equal(clean.sales[0].reference, "ST/PL/PL/0001")
  assert.equal(clean.sales[0].paid, true)
  assert.equal(clean.sales[0].data[0].product_qty, "2")
})

test("rejects files that are not POS Lite backups", () => {
  assert.throws(() => validateBackup(null), /not a POS Lite backup/)
  assert.throws(() => validateBackup({ app: "other" }), /not a POS Lite backup/)
  assert.throws(() => validateBackup([]), /not a POS Lite backup/)
})

test("rejects a newer backup format", () => {
  const backup = validBackup()
  backup.format = 99
  assert.throws(() => validateBackup(backup), /newer version/)
})

test("rejects duplicate product codes and bad prices", () => {
  const backup = validBackup()
  backup.products.push(Object.assign({}, backup.products[0]))
  assert.throws(() => validateBackup(backup), /appears twice/)

  const badPrice = validBackup()
  badPrice.products[0].product_price = "18.000"
  assert.throws(() => validateBackup(badPrice), /invalid price/)
})

test("rejects sales without items or with a bad quantity", () => {
  const noItems = validBackup()
  noItems.sales[0].data = []
  assert.throws(() => validateBackup(noItems), /no items/)

  const badQty = validBackup()
  badQty.sales[0].data[0].product_qty = "1.5"
  assert.throws(() => validateBackup(badQty), /invalid item/)
})

test("accepts short product codes and names", () => {
  const backup = validBackup()
  backup.products[0].product_code = "T1"
  backup.products[0].product_name = "Teh"
  assert.equal(validateBackup(backup).products[0].product_name, "Teh")
})

test("backup file names sort by date", () => {
  assert.equal(backupFilename(new Date(2026, 11, 3, 9, 5)), "poslite-backup-20261203-0905.json")
})
