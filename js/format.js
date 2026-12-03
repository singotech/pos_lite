// Money formatting. Amounts are stored as plain numbers; only the display
// changes. Defaults suit Indonesian shops ("Rp 28.000") and can be changed in
// Config with the currency_symbol and currency_locale settings.

var DEFAULT_CURRENCY_SYMBOL = "Rp"
var DEFAULT_CURRENCY_LOCALE = "id-ID"

function formatMoneyWith(value, symbol, locale) {
	var amount = Number(value)
	if (!Number.isFinite(amount)) {
		amount = 0
	}
	var formatter
	try {
		formatter = new Intl.NumberFormat(locale || DEFAULT_CURRENCY_LOCALE, { maximumFractionDigits: 2 })
	} catch (error) {
		formatter = new Intl.NumberFormat(DEFAULT_CURRENCY_LOCALE, { maximumFractionDigits: 2 })
	}
	var text = formatter.format(Math.abs(amount))
	var sign = amount < 0 ? "-" : ""
	return symbol ? sign + symbol + " " + text : sign + text
}

var moneySettings = null

function loadMoneySettings() {
	if (moneySettings === null) {
		var hasConfig = typeof queryConfig === "function"
		var symbol = hasConfig ? queryConfig("currency_symbol") : ""
		var locale = hasConfig ? queryConfig("currency_locale") : ""
		moneySettings = {
			// An explicit empty value is not possible in Config, so "none" hides the symbol.
			symbol: symbol === "none" ? "" : (symbol || DEFAULT_CURRENCY_SYMBOL),
			locale: locale || DEFAULT_CURRENCY_LOCALE
		}
	}
	return moneySettings
}

function formatMoney(value) {
	var settings = loadMoneySettings()
	return formatMoneyWith(value, settings.symbol, settings.locale)
}

// Plain number with thousand separators, for quantities and counts.
function formatCount(value) {
	return formatMoneyWith(value, "", loadMoneySettings().locale)
}

if (typeof module !== "undefined" && module.exports) {
	module.exports = { formatMoneyWith: formatMoneyWith }
}
