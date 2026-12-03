# Port 6000 is on the Chrome/Firefox restricted-port list (ERR_UNSAFE_PORT),
# so the app is served on 8080 by default. Override with: make run PORT=9000
PORT ?= 8080
PYTHON ?= $(shell command -v python3 >/dev/null 2>&1 && echo python3 || echo python)

run:
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1

test:
	node --test tests/

.PHONY: run test
