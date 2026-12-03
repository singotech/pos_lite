var dbName = "poslite"
var lsDB = new localStorageDB(dbName, localStorage)

if (lsDB.isNew()) {
	lsDB.createTable("products", ["product_code", "product_name", "product_category", "product_price"])
	lsDB.createTable("sales", ["reference", "timestamp", "datetime", "data", "total", "payment", "change", "paid", "customer_name", "payment_type"])

	lsDB.createTable("config", ["key", "value"])
	lsDB.insert("config", { key: "merchant_name", value: "POS LITE" })
	lsDB.insert("config", { key: "merchant_code", value: "PL" })
	lsDB.insert("config", { key: "merchant_logo", value: "./assets/logo.png" })
	lsDB.insert("config", { key: "merchant_address", value: "Jl Karangploso No 1, Kabupaten Malang, Jawa Timur, Indonesia, 081234567890" })
	lsDB.insert("config", { key: "pic_name", value: "POS LITE" })
	lsDB.insert("config", { key: "pic_code", value: "PL" })
	lsDB.insert("config", { key: "receipt_footer", value: "Thank You\n\nWifi: Singotech\nPass: 1234567890" })
	lsDB.insert("config", { key: "payment_types", value: "cash,qris,bank_transfer" })

	lsDB.commit()
} else {
	migrateProductCategoryColumn()
	migrateSalesPaidColumn()
	ensurePaymentTypeConfig()
	migrateBundledLogo()
}

function migrateProductCategoryColumn() {
	if (!lsDB.tableExists("products") || lsDB.columnExists("products", "product_category")) {
		return
	}

	lsDB.alterTable("products", "product_category", "Uncategorized")
	lsDB.commit()
}

function migrateSalesPaidColumn() {
	if (!lsDB.tableExists("sales")) {
		return
	}

	if (!lsDB.columnExists("sales", "paid")) {
		lsDB.alterTable("sales", "paid", false)
		lsDB.queryAll("sales").forEach(function (transaction) {
			lsDB.update("sales", { ID: transaction.ID }, function () {
				return { paid: Number(transaction.payment) >= Number(transaction.total) }
			})
		})
	}

	if (!lsDB.columnExists("sales", "customer_name")) {
		lsDB.alterTable("sales", "customer_name", "")
	}
	if (!lsDB.columnExists("sales", "payment_type")) {
		lsDB.alterTable("sales", "payment_type", "cash")
	}
	if (lsDB.rowCount("sales") > 0) {
		lsDB.update("sales", function (transaction) {
			return !transaction.payment_type
		}, function () {
			return { payment_type: "cash" }
		})
	}
	lsDB.commit()
}

function newSessionDB() {
	lsDB = new localStorageDB(dbName, localStorage)
	migrateProductCategoryColumn()
	migrateSalesPaidColumn()
	ensurePaymentTypeConfig()
	return lsDB
}

// Older installs point merchant_logo at an image host. Swap the stock logo
// for the bundled copy so receipts render without internet access.
var LEGACY_DEFAULT_LOGO = "https://i.ibb.co.com/cK1Ss7vL/poslite-logo.png"

function migrateBundledLogo() {
	if (!lsDB.tableExists("config")) {
		return
	}
	var changed = lsDB.update("config", function (row) {
		return row.key === "merchant_logo" && row.value === LEGACY_DEFAULT_LOGO
	}, function (row) {
		row.value = "./assets/logo.png"
		return row
	})
	if (changed > 0) {
		lsDB.commit()
	}
}

function ensurePaymentTypeConfig() {
	if (!lsDB.tableExists("config")) {
		return
	}
	var configuredTypes = lsDB.queryAll("config", { query: { key: "payment_types" } })
	if (configuredTypes.length === 0) {
		lsDB.insert("config", { key: "payment_types", value: "cash,qris,bank_transfer" })
		lsDB.commit()
	}
}

// localStorage holds roughly 5 MB per site. When it is full, commit() returns
// false and nothing is written. Call saveDB() instead of lsDB.commit() so the
// cashier is told immediately rather than finding the sale missing later.
var STORAGE_LIMIT_BYTES = 5 * 1024 * 1024

function saveDB() {
	if (lsDB.commit()) {
		return true
	}
	var message = "This change was NOT saved: the browser storage for POS Lite is full. " +
		"Download a full backup from Config, then delete old transactions to free space."
	if (typeof alertE === "function") {
		alertE(message)
	} else {
		window.alert(message)
	}
	return false
}

// Approximate bytes used by the POS Lite database (localStorage stores UTF-16).
function storageUsageBytes() {
	try {
		var raw = localStorage.getItem("db_" + dbName) || ""
		return raw.length * 2
	} catch (error) {
		return 0
	}
}

function storageUsageRatio() {
	return storageUsageBytes() / STORAGE_LIMIT_BYTES
}

function formatBytes(bytes) {
	if (bytes < 1024) {
		return bytes + " B"
	}
	if (bytes < 1024 * 1024) {
		return (bytes / 1024).toFixed(1) + " KB"
	}
	return (bytes / 1024 / 1024).toFixed(2) + " MB"
}

// Insert or update one setting in the current lsDB session. Call saveDB()
// afterwards; batching several setConfig() calls into one save keeps the
// settings form all-or-nothing.
function setConfig(key, value) {
	var updated = lsDB.update("config", { key: key }, function (row) {
		row.value = value
		return row
	})
	if (updated === 0) {
		lsDB.insert("config", { key: key, value: value })
	}
}

function queryConfig(keyToSearch) {
	lsDB = newSessionDB()
	search = lsDB.queryAll("config", {
		query: {
			key: keyToSearch
		}
	})
	if (search.length == 0) {
		return ""
	}

	return search[0].value

}
