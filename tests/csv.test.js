const test = require("node:test")
const assert = require("node:assert/strict")
const { loadScript } = require("./helpers")

const csv = loadScript("js/csv.js")

test("parseCSV handles quotes, escaped quotes, commas and CRLF", () => {
  const rows = csv.parseCSV('"code","name"\r\n"1","Kopi, Susu"\r\n"2","Teh ""Manis"""\r\n')
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [["code", "name"], ["1", "Kopi, Susu"], ["2", 'Teh "Manis"']])
})

test("parseCSV skips blank lines", () => {
  assert.equal(csv.parseCSV("a,b\n\n1,2\n").length, 2)
})

test("parseCSV rejects an unclosed quote", () => {
  assert.throws(() => csv.parseCSV('"a,b'), /unclosed/)
})

test("csvEscape neutralises spreadsheet formulas", () => {
  assert.equal(csv.csvEscape("=SUM(A1)"), "\"'=SUM(A1)\"")
  assert.equal(csv.csvEscape("-5"), "\"'-5\"")
  assert.equal(csv.csvEscape("Latte"), '"Latte"')
})

test("csvEscape output parses back to the original text", () => {
  const original = 'Kopi "Gula Aren", 1L'
  const [[parsed]] = csv.parseCSV(csv.csvEscape(original))
  assert.equal(parsed, original)
})

test("csvUnescape restores guarded values after an export and import", () => {
  for (const original of ["-100000", "+62 812 3456 7890", "--- Terima kasih ---", "=SUM(A1)", "@cashier"]) {
    const [[parsed]] = csv.parseCSV(csv.csvEscape(original))
    assert.equal(csv.csvUnescape(parsed), original)
  }
  assert.equal(csv.csvUnescape("'Kopi"), "'Kopi", "an apostrophe the user typed is kept")
  assert.equal(csv.csvUnescape(undefined), "")
})
