// Loads a browser script into an isolated context so its top-level
// functions can be tested with Node's built-in test runner (no npm install).
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")

function loadScript(relativePath, globals) {
  const file = path.join(__dirname, "..", relativePath)
  const context = vm.createContext(Object.assign({ console, Intl, Date, Math, Number, String, JSON }, globals))
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file })
  return context
}

module.exports = { loadScript }
