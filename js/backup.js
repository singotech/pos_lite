// One-file backup and restore for products, settings and sales.
//
// A backup is plain JSON the shop owner keeps (USB drive, Google Drive,
// WhatsApp to themselves). It never leaves the device unless they move it.

var BACKUP_APP_ID = "pos-lite"
var BACKUP_FORMAT = 1
var LAST_BACKUP_KEY = "poslite_last_backup_at"
var BACKUP_REMINDER_DAYS = 7

function stripRowId(row) {
	var copy = {}
	Object.keys(row).forEach(function (key) {
		if (key !== "ID") {
			copy[key] = row[key]
		}
	})
	return copy
}

function buildBackup(db, now) {
	return {
		app: BACKUP_APP_ID,
		format: BACKUP_FORMAT,
		exported_at: (now || new Date()).toISOString(),
		products: db.queryAll("products").map(stripRowId),
		config: db.queryAll("config").map(stripRowId),
		sales: db.queryAll("sales", { sort: [["ID", "ASC"]] }).map(stripRowId)
	}
}

// Returns clean {products, config, sales} arrays or throws an Error whose
// message is safe to show to the user. Pure: no DOM or storage access.
function validateBackup(backup) {
	if (!backup || typeof backup !== "object" || Array.isArray(backup)) {
		throw new Error("This file is not a POS Lite backup.")
	}
	if (backup.app !== BACKUP_APP_ID) {
		throw new Error("This file is not a POS Lite backup.")
	}
	if (backup.format !== BACKUP_FORMAT) {
		throw new Error("This backup was made by a newer version of POS Lite. Update the app and try again.")
	}
	["products", "config", "sales"].forEach(function (name) {
		if (!Array.isArray(backup[name])) {
			throw new Error("The backup is missing its " + name + " list.")
		}
	})

	var seenCodes = {}
	var products = backup.products.map(function (product, index) {
		var row = "Product " + (index + 1)
		if (!product || typeof product !== "object") {
			throw new Error(row + " is not valid.")
		}
		var code = String(product.product_code || "").trim()
		var name = String(product.product_name || "").trim()
		var price = String(product.product_price === undefined ? "" : product.product_price).trim()
		if (!code || !name) {
			throw new Error(row + " needs a code and a name.")
		}
		if (!/^\d+$/.test(price)) {
			throw new Error(row + " (" + code + ") has an invalid price.")
		}
		if (seenCodes[code.toLowerCase()]) {
			throw new Error("Product code " + code + " appears twice.")
		}
		seenCodes[code.toLowerCase()] = true
		return {
			product_code: code,
			product_name: name,
			product_category: String(product.product_category || "").trim() || "Uncategorized",
			product_price: price
		}
	})

	var seenKeys = {}
	var config = backup.config.map(function (setting, index) {
		if (!setting || typeof setting !== "object" || !String(setting.key || "").trim()) {
			throw new Error("Setting " + (index + 1) + " has no key.")
		}
		var key = String(setting.key).trim()
		if (seenKeys[key]) {
			throw new Error("Setting " + key + " appears twice.")
		}
		seenKeys[key] = true
		return { key: key, value: setting.value === undefined || setting.value === null ? "" : String(setting.value) }
	})

	var seenReferences = {}
	var sales = backup.sales.map(function (sale, index) {
		var row = "Transaction " + (index + 1)
		if (!sale || typeof sale !== "object") {
			throw new Error(row + " is not valid.")
		}
		var reference = String(sale.reference || "").trim()
		if (!reference) {
			throw new Error(row + " has no reference number.")
		}
		if (seenReferences[reference]) {
			throw new Error("Transaction " + reference + " appears twice.")
		}
		seenReferences[reference] = true
		if (!Array.isArray(sale.data) || sale.data.length === 0) {
			throw new Error("Transaction " + reference + " has no items.")
		}
		["total", "payment", "change"].forEach(function (field) {
			if (!Number.isFinite(Number(sale[field]))) {
				throw new Error("Transaction " + reference + " has an invalid " + field + ".")
			}
		})
		var items = sale.data.map(function (item) {
			if (!item || typeof item !== "object") {
				throw new Error("Transaction " + reference + " has an invalid item.")
			}
			var qty = Number(item.product_qty)
			var price = Number(item.product_price)
			if (!String(item.product_name || "").trim() || !Number.isSafeInteger(qty) || qty <= 0 ||
				!Number.isFinite(price) || price < 0) {
				throw new Error("Transaction " + reference + " has an invalid item.")
			}
			return {
				product_code: String(item.product_code || ""),
				product_name: String(item.product_name),
				product_price: String(price),
				product_qty: String(qty),
				product_price_total: String(Number(item.product_price_total) || qty * price)
			}
		})
		return {
			reference: reference,
			timestamp: Number(sale.timestamp) || 0,
			datetime: String(sale.datetime || ""),
			data: items,
			total: String(Number(sale.total)),
			payment: String(Number(sale.payment)),
			change: String(Number(sale.change)),
			paid: sale.paid === true || sale.paid === "true",
			customer_name: String(sale.customer_name || ""),
			payment_type: String(sale.payment_type || "cash")
		}
	})

	return { products: products, config: config, sales: sales }
}

function backupFilename(now) {
	var date = now || new Date()
	var stamp = [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, "0"),
		String(date.getDate()).padStart(2, "0")
	].join("") + "-" + String(date.getHours()).padStart(2, "0") + String(date.getMinutes()).padStart(2, "0")
	return "poslite-backup-" + stamp + ".json"
}

function readLastBackupAt() {
	try {
		var value = localStorage.getItem(LAST_BACKUP_KEY)
		return value ? new Date(value) : null
	} catch (error) {
		return null
	}
}

function daysSinceLastBackup(now) {
	var last = readLastBackupAt()
	if (!last || isNaN(last.getTime())) {
		return null
	}
	return Math.floor(((now || new Date()) - last) / 86400000)
}

function downloadFullBackup() {
	var backup = buildBackup(newSessionDB())
	var file = new Blob([JSON.stringify(backup, null, 1)], { type: "application/json" })
	var url = window.URL.createObjectURL(file)
	var link = document.createElement("a")
	link.href = url
	link.download = backupFilename()
	document.body.appendChild(link)
	link.click()
	link.remove()
	window.setTimeout(function () {
		window.URL.revokeObjectURL(url)
	}, 1000)
	try {
		localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString())
	} catch (error) {
		console.error("Could not record the backup time.", error)
	}
	return backup
}

// Replaces all local data with the backup. Returns true on success. If the
// write fails, nothing changes because localStorageDB only writes on commit.
function restoreFullBackup(clean) {
	lsDB = newSessionDB()
	lsDB.truncate("products")
	lsDB.truncate("config")
	lsDB.truncate("sales")
	clean.products.forEach(function (row) { lsDB.insert("products", row) })
	clean.config.forEach(function (row) { lsDB.insert("config", row) })
	clean.sales.forEach(function (row) { lsDB.insert("sales", row) })
	if (!saveDB()) {
		lsDB = newSessionDB()
		return false
	}
	lsDB = newSessionDB()
	return true
}

function describeLastBackup() {
	var days = daysSinceLastBackup()
	if (days === null) {
		return "No backup downloaded from this browser yet."
	}
	if (days === 0) {
		return "Last backup: today."
	}
	return "Last backup: " + days + (days === 1 ? " day" : " days") + " ago."
}

if (typeof module !== "undefined" && module.exports) {
	module.exports = { buildBackup: buildBackup, validateBackup: validateBackup, backupFilename: backupFilename }
}
