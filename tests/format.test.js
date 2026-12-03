const test = require("node:test")
const assert = require("node:assert/strict")
const { formatMoneyWith } = require("../js/format.js")

test("formats Rupiah with Indonesian thousand separators", () => {
  assert.equal(formatMoneyWith(28000, "Rp", "id-ID"), "Rp 28.000")
  assert.equal(formatMoneyWith("1634000", "Rp", "id-ID"), "Rp 1.634.000")
})

test("keeps the minus sign in front of the symbol", () => {
  assert.equal(formatMoneyWith(-100000, "Rp", "id-ID"), "-Rp 100.000")
})

test("treats invalid amounts as zero", () => {
  assert.equal(formatMoneyWith("abc", "Rp", "id-ID"), "Rp 0")
  assert.equal(formatMoneyWith(undefined, "Rp", "id-ID"), "Rp 0")
})

test("supports another locale and no symbol", () => {
  assert.equal(formatMoneyWith(1234.5, "", "en-US"), "1,234.5")
})

test("falls back to id-ID for an invalid locale", () => {
  assert.equal(formatMoneyWith(5000, "Rp", "not a locale!!"), "Rp 5.000")
})
