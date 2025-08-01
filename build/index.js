var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { odin } from "./runtime.js";
console.log("hello from ts...");
const preCons = document.getElementById("preCons");
const song_inp = document.getElementById("uploader");
const gainer_ele = document.getElementById("gainer");
const panner_ele = document.getElementById("panner");
// Wasm Memory Init & Processing
const wasmMem = new odin.WasmMemoryInterface();
(() => __awaiter(void 0, void 0, void 0, function* () {
    yield odin.runWasm("main.wasm", preCons, undefined, wasmMem);
}))().then(() => {
    console.log("Initialized WASM...");
});
gainer_ele.value = "1";
panner_ele.value = "0";
let is_playing = false;
// Playback handler to process song
const playbackHandler = () => __awaiter(void 0, void 0, void 0, function* () {
    const currFiles = song_inp.files;
    if (!currFiles || (currFiles === null || currFiles === void 0 ? void 0 : currFiles.length) <= 0) {
        console.log("No file found...");
        return;
    }
    if (!is_playing)
        yield processSongFile(currFiles[0]);
    else
        console.log("Wait for the song to end...");
});
if (song_inp) {
    song_inp.addEventListener("change", playbackHandler);
}
// Process Song using WebAudioAPI
const processSongFile = (song) => __awaiter(void 0, void 0, void 0, function* () {
    is_playing = true;
    const uArr = yield song.arrayBuffer();
    const aCtx = new AudioContext();
    const aBuff = yield aCtx.decodeAudioData(uArr);
    const analyzer = aCtx.createAnalyser();
    analyzer.fftSize = 1024;
    analyzer.maxDecibels = -25;
    analyzer.minDecibels = -60;
    analyzer.smoothingTimeConstant = 0.5;
    const bufferLength = analyzer.frequencyBinCount;
    wasmMem.exports.allo_sound_mem(bufferLength);
    const gainer = aCtx.createGain();
    const panner = aCtx.createStereoPanner();
    panner.pan.value = 0;
    gainer.gain.value = 1;
    const pannerHandler = () => {
        panner.pan.value = parseFloat(panner_ele.value);
        console.log("pan", panner.pan.value);
    };
    const gainerHandler = () => {
        gainer.gain.value = parseFloat(gainer_ele.value);
        console.log("gain", gainer.gain.value);
    };
    panner_ele === null || panner_ele === void 0 ? void 0 : panner_ele.addEventListener("input", pannerHandler, false);
    gainer_ele === null || gainer_ele === void 0 ? void 0 : gainer_ele.addEventListener("input", gainerHandler, false);
    const aSource = aCtx.createBufferSource();
    aSource.buffer = aBuff;
    aSource
        .connect(gainer)
        .connect(panner)
        .connect(analyzer)
        .connect(aCtx.destination);
    aSource.start();
    let isEnded = false;
    const currMemLength = wasmMem.mem.byteLength;
    console.log(currMemLength, (1024 + bufferLength) * 4);
    const memRequired = Math.max(0, (1024 + bufferLength) * 4 - currMemLength);
    const pageRequired = Math.ceil(memRequired / 65536);
    if (pageRequired >= 0) {
        wasmMem.memory.grow(pageRequired);
        console.log(`${pageRequired} page grown.`);
    }
    const memSongArr = wasmMem.loadF32Array(1024, bufferLength);
    analyzer.getFloatTimeDomainData(memSongArr);
    const visualize = () => {
        if (isEnded)
            return;
        analyzer.getFloatTimeDomainData(memSongArr);
        wasmMem.exports.set_sound_mem(1024, bufferLength);
        console.log(wasmMem.exports.check_sound_mem());
        requestAnimationFrame(visualize);
    };
    visualize();
    aSource.onended = () => {
        isEnded = true;
        is_playing = false;
        panner_ele === null || panner_ele === void 0 ? void 0 : panner_ele.removeEventListener("input", pannerHandler, false);
        gainer_ele === null || gainer_ele === void 0 ? void 0 : gainer_ele.removeEventListener("input", gainerHandler, false);
        wasmMem.exports.clean_sound_mem();
    };
});
