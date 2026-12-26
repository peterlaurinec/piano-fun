import { Render } from "./Rendering/Render.js"
import { UI } from "./ui/UI.js"
import { InputListeners } from "./InputListeners.js"
import { getPlayer, getPlayerState } from "./player/Player.js"
import { loadJson } from "./Util.js"
import { FileLoader } from "./player/FileLoader.js"

/**
 *
 *
 * TODOs:
 *
 * UI:
 * - Accessability
 * - Mobile
 * - Load from URL / circumvent CORS.. Extension?
 * - channel menu
 * - added song info to "loaded songs"
 * - fix the minimize button
 * - Fix fullscreen on mobile
 *
 * Audio
 * - Figure out how to handle different ADSR envelopes / release times for instruments
 * - implement control messages for
 * 		- sostenuto pedal
 * 			- only keys that are pressed while pedal is hit are sustained
 * 		- soft pedal
 * 			- how does that affect sound?
 * - implement pitch shift
 * - settings for playalong:
 * 		- accuracy needed
 * 		- different modes
 *
 * MISC
 * - add starting songs from piano-midi
 * - make instrument choosable for tracks
 * - Metronome
 * - Update readme - new screenshot, install/ run instructions
 * - Choose License
 * -
 * -
 *
 *
 *
 * bugs:
 * - Fix iOS
 * - too long notes disappear too soon
 */
let ui
let loading
let listeners

window.onload = async function () {
	await init()
	loading = true

	//	loadSongFromURL("http://www.piano-midi.de/midis/brahms/brahms_opus1_1_format0.mid")
}

async function init() {
	render = new Render()
	ui = new UI(render)
	listeners = new InputListeners(ui, render)
	addRenderWakeListeners()
	renderLoop()

	loadStartingSong()

	loadJson("./js/data/exampleSongs.json", json =>
		ui.setExampleSongs(JSON.parse(json))
	)
}

let render
//While nothing moves we still redraw at this interval, so state changes
//that don't come from an input event (e.g. a song that finished loading) show up.
const IDLE_RENDER_INTERVAL = 250
let lastRenderTimestamp = -Infinity
let lastRenderedTime

function renderLoop() {
	window.requestAnimationFrame(renderLoop)

	const now = window.performance.now()
	const state = getPlayerState()
	if (isIdle(state) && now - lastRenderTimestamp < IDLE_RENDER_INTERVAL) {
		return
	}
	lastRenderTimestamp = now
	lastRenderedTime = state.time
	render.render(state)
}

function isIdle(state) {
	const player = getPlayer()
	return (
		player.paused &&
		player.scrolling == 0 &&
		//time is NaN until a song is loaded
		Object.is(state.time, lastRenderedTime) &&
		!render.isAnimating(state)
	)
}

function renderNextFrame() {
	lastRenderTimestamp = -Infinity
}
function addRenderWakeListeners() {
	;[
		"pointermove",
		"pointerdown",
		"pointerup",
		"touchmove",
		"click",
		"input",
		"keydown",
		"wheel",
		"resize"
	].forEach(eventName =>
		window.addEventListener(eventName, renderNextFrame, {
			capture: true,
			passive: true
		})
	)
}
async function loadStartingSong() {
	const domain = window.location.href
	let url = "https://midiano.com/mz_331_3.mid?raw=true" // "https://bewelge.github.io/piano-midi.de-Files/midi/alb_esp1.mid?raw=true" //
	if (domain.split("github").length > 1) {
		url = "https://Bewelge.github.io/MIDIano/mz_331_3.mid?raw=true"
	}

	FileLoader.loadSongFromURL(url, (response, fileName) =>
		getPlayer().loadSong(response, fileName, "Mozart - Turkish March")
	) // Local: "../mz_331_3.mid")
}
