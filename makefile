PHONY: dev

bb:
	odin build src -target=js_wasm32 -out=build/main.wasm

dev: bb
	py -m http.server -d build 3000