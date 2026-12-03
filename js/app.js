// Shared setup loaded by every page.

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
