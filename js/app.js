// Shared setup loaded by every page.

// Product and maker details shown in the footer and on receipts. Update
// cloudUrl when the POS Lite Cloud page is live.
var POS_LITE = {
	version: "2.0.0",
	maker: "Singotech",
	makerUrl: "https://singotech.id",
	appUrl: "https://poslite.singotech.id",
	cloudUrl: "https://singotech.id"
}

// Offline support. Service workers need http(s); opening the HTML files
// straight from disk (file://) still works, just without offline caching.
if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
	window.addEventListener("load", function () {
		navigator.serviceWorker.register("./sw.js").catch(function (error) {
			console.error("Offline mode is unavailable: the service worker did not register.", error)
		})
	})
}

// "Install app" button. Chrome and Edge fire beforeinstallprompt when the app
// can be installed; the button stays hidden everywhere else.
var deferredInstallPrompt = null

window.addEventListener("beforeinstallprompt", function (event) {
	event.preventDefault()
	deferredInstallPrompt = event
	showInstallButton()
})

window.addEventListener("appinstalled", function () {
	deferredInstallPrompt = null
	var button = document.getElementById("install_app_button")
	if (button) {
		button.remove()
	}
})

function showInstallButton() {
	var nav = document.querySelector(".app-nav")
	if (!nav || document.getElementById("install_app_button")) {
		return
	}
	var item = document.createElement("li")
	item.className = "nav-item"
	var button = document.createElement("button")
	button.type = "button"
	button.id = "install_app_button"
	button.className = "nav-link app-install"
	button.innerHTML = '<i class="fa-solid fa-download" aria-hidden="true"></i> Install app'
	button.title = "Install POS Lite on this device so it opens like a regular app, even offline"
	button.addEventListener("click", function () {
		if (!deferredInstallPrompt) {
			return
		}
		deferredInstallPrompt.prompt()
		deferredInstallPrompt.userChoice.finally(function () {
			deferredInstallPrompt = null
			item.remove()
		})
	})
	item.appendChild(button)
	nav.appendChild(item)
}

// Ask the browser not to evict POS Lite data under disk pressure. Installed
// apps are usually granted this automatically; elsewhere it is a best effort.
if (navigator.storage && navigator.storage.persisted && navigator.storage.persist) {
	navigator.storage.persisted().then(function (persisted) {
		return persisted || navigator.storage.persist()
	}).catch(function (error) {
		console.error("Could not request persistent storage.", error)
	})
}

// Warn on every page before localStorage runs out, not after a sale fails.
document.addEventListener("DOMContentLoaded", function () {
	if (typeof storageUsageRatio !== "function" || storageUsageRatio() < 0.8) {
		return
	}
	var title = document.querySelector(".page-title")
	if (!title) {
		return
	}
	var banner = document.createElement("div")
	banner.className = "app-banner app-banner-warning"
	banner.setAttribute("role", "status")
	banner.innerHTML = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> '
	var text = document.createElement("span")
	text.textContent = "Storage is " + Math.round(storageUsageRatio() * 100) +
		"% full. Download a backup and remove old transactions in Config before it runs out."
	var link = document.createElement("a")
	link.href = "./config.html#data_panel"
	link.textContent = "Open Config"
	banner.appendChild(text)
	banner.appendChild(document.createTextNode(" "))
	banner.appendChild(link)
	title.insertAdjacentElement("afterend", banner)
})

// Footer on every app page: who makes POS Lite, the local-only promise, and
// where to go when a shop outgrows a single device.
document.addEventListener("DOMContentLoaded", function () {
	var shell = document.querySelector(".app-shell")
	if (!shell || document.querySelector(".app-footer")) {
		return
	}
	var footer = document.createElement("footer")
	footer.className = "app-footer"

	var about = document.createElement("p")
	about.appendChild(document.createTextNode("POS Lite " + POS_LITE.version +
		" is free and works offline. Your data stays on this device. Made by "))
	about.appendChild(externalLink(POS_LITE.makerUrl, POS_LITE.maker))
	about.appendChild(document.createTextNode("."))

	var cloud = document.createElement("p")
	cloud.className = "app-footer-cloud"
	cloud.appendChild(document.createTextNode("Running more than one outlet, or need sales on every device? " +
		"POS Lite Cloud is coming soon. "))
	cloud.appendChild(externalLink(POS_LITE.cloudUrl, "Talk to " + POS_LITE.maker))

	footer.appendChild(about)
	footer.appendChild(cloud)
	shell.appendChild(footer)
})

function externalLink(href, text) {
	var link = document.createElement("a")
	link.href = href
	link.target = "_blank"
	link.rel = "noopener"
	link.textContent = text
	return link
}
