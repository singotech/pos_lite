// Sales summaries for the Sales page. Pure functions: they take the sales
// rows and return numbers, so they can be unit tested without a browser.

// Returns the first day (YYYY-MM-DD, local time) included in a period, or
// null for "all". Dates in sales rows use the same sv-SE format.
function periodStartDate(period, now) {
	var today = now ? new Date(now.getTime()) : new Date()
	today.setHours(0, 0, 0, 0)
	var daysBack = { today: 0, "7d": 6, "30d": 29 }[period]
	if (daysBack === undefined) {
		return null
	}
	today.setDate(today.getDate() - daysBack)
	return today.toLocaleDateString("sv-SE")
}

function salesInPeriod(records, startDate) {
	if (!startDate) {
		return records.slice()
	}
	return records.filter(function (record) {
		return String(record.datetime || "").substring(0, 10) >= startDate
	})
}

function summarizeSales(records) {
	var summary = { count: 0, revenue: 0, outstanding: 0, unpaidCount: 0, topProducts: [], byPaymentType: [] }
	var products = {}
	var paymentTypes = {}

	records.forEach(function (record) {
		var total = Number(record.total) || 0
		var payment = Number(record.payment) || 0
		summary.count += 1
		summary.revenue += total
		if (!record.paid) {
			summary.unpaidCount += 1
			summary.outstanding += Math.max(0, total - payment)
		}

		var type = String(record.payment_type || "cash")
		paymentTypes[type] = paymentTypes[type] || { type: type, count: 0, revenue: 0 }
		paymentTypes[type].count += 1
		paymentTypes[type].revenue += total

		;(Array.isArray(record.data) ? record.data : []).forEach(function (item) {
			var key = String(item.product_code || item.product_name || "")
			if (!key) {
				return
			}
			products[key] = products[key] || { code: key, name: String(item.product_name || key), qty: 0, revenue: 0 }
			products[key].qty += Number(item.product_qty) || 0
			products[key].revenue += Number(item.product_price_total) || 0
		})
	})

	summary.revenue = Math.round(summary.revenue * 100) / 100
	summary.outstanding = Math.round(summary.outstanding * 100) / 100
	summary.topProducts = Object.keys(products).map(function (key) { return products[key] })
		.sort(function (a, b) { return b.qty - a.qty || b.revenue - a.revenue || a.name.localeCompare(b.name) })
		.slice(0, 5)
	summary.byPaymentType = Object.keys(paymentTypes).map(function (key) { return paymentTypes[key] })
		.sort(function (a, b) { return b.revenue - a.revenue })
	return summary
}

if (typeof module !== "undefined" && module.exports) {
	module.exports = { periodStartDate: periodStartDate, salesInPeriod: salesInPeriod, summarizeSales: summarizeSales }
}
