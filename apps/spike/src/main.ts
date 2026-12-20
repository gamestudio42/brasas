import * as THREE from 'three';
import { Aircraft, CameraRig } from './game/aircraft';
import type { AircraftReading, CameraMode } from './game/aircraft';
import { aircraftModel, animateAircraft, loadAircraft, probeAircraft, sitOnTail } from './game/aircraft-model';
import { FireView } from './game/fire-view';
import { afterAbandoned, afterContract, afterMission, farmsCalling, halfDone, starRow, starsOf } from './game/reputation';
import { ENCHENTE_AT, REMEDIO_MINUTES, burningCount, cellCentre, dropHits, fotoFarmFor, gadoSpotFor, herdFound, missionsOn, newFire, photoTaken, stepFire, wet, type Fire, type MissionKind } from './game/missions';
import { MissionMarksView } from './world/mission-marks';
import { DulcePlane } from './world/dulce-plane';
import { MODEL_IDS, buyPlane as buyFleetPlane, dulcePlane, modelOf, parkedOf, priceWithTrade, readModel, rentOf, speedRange, stallHornKmh, type ModelId } from './game/fleet';
import { Hud, type HudState } from './game/hud';
import { cropOf, Cockpit, ELASTIC_FLOOR, SPEED_MAX, SPEED_MIN, PANEL_H } from './game/cockpit';
import { PaperMap } from './game/paper-map';
import { Clipboard, type ClipboardTab } from './game/clipboard';
import { SAVE_VERSION, contractBox, cutCoverage, eraseSlot, isSave, latestSave, pasteCoverage, polaroidDate, readSlots, writeAuto, writeSlot, type SaveState } from './game/save-game';
import { CONSERVATION_NAMES, defectsOf, toConservation, type Conservation } from './game/conservation';
import { CabinSmoke, ExhaustSmoke, wear, wearFrame } from './game/aircraft-wear';
import { shake, type Shake } from './game/vibration';
import { LIGHT, PALETTE } from './world/palette';
import { Sky } from './world/sky';
import { AircraftShadow } from './game/aircraft-shadow';
import { SprayEffects } from './game/spray-effects';
import { GRID_CELL, GRID_HALF, GRID_SIZE, SWATH_HALF, bandText, boomAdvice, setDifficultyBand, type Swath } from './game/drift';
import { PassPilot, crabbed, planPasses } from './game/pass-pilot';
import { StripPilot } from './game/strip-pilot';
import { SPRAYER_INSTRUCTOR } from './game/instructor';
import { DAMAGE_NAMES, TOUCH, damageAt, type Damage, type Surface } from './game/ground';
import { Dust } from './game/dust';
import { TitleScreen } from './game/title';
import { onBoard, serviceFor } from './game/season-orders';
import { ECONOMY, collect, contractPay, daySummary, newLedger, onTab, owe, payTab, readLedger, reais, repairBill, seasonSummary, spend, payDebt, nextOverhaul, payOverhaul, type Ledger } from './game/economy';
import { CABIN_PITCH, CABIN_YAW, Cabin } from './game/cabin';
import { Cabin3D } from './game/cabin3d';
import { GameAudio } from './game/audio';
import { offDayFor, offDayKey, offDayPanels, seasonYear, type OffDay } from './game/off-days';
import { END_DAY, LETTERS, act2Of, authorNote, chapterOf, disclaimer, farmOpen, goalOf, lettersFound, screenPanels, screensFor, storyDone, type SeasonBalance, type StoryEvent } from './game/story';
import { AIRCRAFT_MODEL, GAME_START, LENT_STAGE, PLAYER, PLAYER_AGE, calendarDate, gameDate, REGISTRATION, TEST_STAGE, contractDone as passTest, deliverLicence, finishContract, markSeen, nextContract, flightHours, newCampaign, offSeasonStart, readCampaign, seasonOf, seasonStart, turnNight, type Campaign } from './game/campaign';
import { handCursor } from './game/pixel-draw';
import { PauseScreen } from './game/pause';
import { clipboardHoldsTime, mapKey } from './game/clipboard-time';
import { RadioBubble } from './game/radio-bubble';
import { darkSkippable, stillDark } from './game/dark-screen';
import { HeightRuler } from './game/height-ruler';
import { DAY_AUTOLAND, DAY_END, DAY_LATE, DAY_START, dayEnd, forcedLandingLine, workDoneAfterContract } from './game/day';
import { BOOSTS, dayEndShift, morningStart, overlapCounted, paymentWith, plateOf, shakeWith } from './game/meals';
import { CHECK_PRICE, NO_TUNING, buyNew, buyUsed, failingToday, fit, morning, onOrder, order, partOf, scrapOffers, scrapOpen, shopOpen, tuningOf, unfit, type PartId, type Tuning } from './game/parts';
import { Hangar, type HangarPlace } from './game/hangar';
import { PhotoNovel, type Panel } from './game/photo-novel';
import { FILL_REACH, TRUCKS, TRUCK_BOXES, buildParking, buildStripGear, nearestTruck } from './world/strip-gear';
import { LandingCard, touchOf } from './game/landing-card';
import { RIVER_HALF_WIDTH, riverWaterAt, terrainHeightAt } from './world/height';
import { buildFieldMap, FIELD_MAP_HALF } from './world/field-map';
import { buildRiver } from './world/river-mesh';
import { buildTown, withGlow } from './world/town';
import { buildWindbreaks } from './world/windbreaks';
import { Flaggers } from './world/flaggers';
import { AssistTrail, SHOWN, markHeight } from './world/assist-trail';
import { AssistPath, lineKey } from './game/assist-path';
import { wantMood, type Mood } from './game/music';
import { DEV_TOOLS } from './env';
import { buildAirport } from './world/airport';
import { buildParkedPlanes } from './world/parked-planes';
/** The radio's lines murmured at this many letters a second (the photo-novel's own pace is TYPE_RATE, game/portraits.ts). */
const RADIO_SPEAK_RATE = 15;
import { buildBridges } from './world/bridges';
import { buildRoads } from './world/roads';
import { Traffic, type VehicleKind } from './world/traffic';
import { Tutorial } from './game/tutorial';
import { gpuInfo } from './game/gpu-info';
import { TOWN_CENTRE, SEDES, STRIPS, CONTRACTS, CONTRACT_FIELDS, TEST_CONTRACT, BOARD_CONTRACTS, FIELD_CANE, FIELD_CORN, FIELD_SOY, FIELD_SOY_CONTOUR, FIELD_MATA, FIELD_RICE, FIELD_SCRUB, FIELD_TAIPA, FIELD_TOWN, FIELD_VEREDA, RIVER_POINTS, PARKING, fieldKey, km, onStrip, polylineDistance, segmentDistance } from './world/map-mvp';
import { SprayField } from './world/spray';
import { FIELD_SEASON, FIELD_WIND, TerrainStreamer } from './world/terrain';
import { SEASON_SLOTS, cropTints } from './world/crop-season';
import { Clouds } from './world/clouds';
import { daylightAt, mistLife } from './world/daylight';
import { Rain } from './world/rain';
import { washedDose } from './world/rain-data';
import { forecastLines, seasonWeather, type Weather } from './world/weather';
import { RainGlass } from './game/rain-glass';
import { PUDDLE_UNIFORMS } from './world/puddles';
import { PixelLook } from './world/look';
import { QUALITY, QUALITY_NAMES, nextQuality, readSettings, writeSettings } from './game/settings';
import { bind, keyFor, keyName, readBindings, remap, writeBindings, type KeyBindings } from './game/keys';
import { plainText, setKeyResolver } from './game/key-marks';
import { loadFarm, loadKit, loadProps, placeBuildings, placeMerged, buildingBoxes, FARM_YARD, YARD_PROPS, type BuildingBox } from './world/buildings';
import { FARM_PROPS, FARM_RURAL, STONE_PLACES, TOWN_KIT, buildFarmLife } from './world/farms';
import { TOWN_PALMS, TOWN_PLACES, TOWN_TREES, TOWN_YARDS } from './world/town-layout';
import { kitTrees } from './world/kit-trees';
import { loadTrees } from './world/tree-kit';
import { CROP_FAR, TREE_FAR, VegetationStreamer } from './world/vegetation-streamer';
import { loadWorld } from './world/world-store';
import { L, justSwitched } from './game/lang.ts';

/** The spike: 8 km of generated farm, streamed around a camera craft. */

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 20261208);
/** How many of the baked plants are drawn, 0..1 (the [ and ] keys turn it). */
const initialDensity = Math.min(1, Number(params.get('density') ?? 1));

/**
 * Which way the mouse moves the aim: kept in the settings (MENU > MOUSE INVERTIDO, and the
 * keys I and O, which now say so on the panel and are remembered). The URL still wins, for the tests.
 */
const invert = {
  pitch: params.get('invertPitch') === '1',
  roll: params.get('invertRoll') === '1',
};
/** The player's keys (game/keys.ts), kept in the browser. */
let keyBindings: KeyBindings = readBindings(storageOrNull());
// The keys named in the texts ({k:...}, game/key-marks.ts) are the ones the player has now.
setKeyResolver((action) => keyName(keyFor(keyBindings, action)));
function storageOrNull(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function setInvert(axis: 'pitch' | 'roll', value: boolean): void {
  invert[axis] = value;
  if (axis === 'pitch') settings.invertPitch = value;
  else settings.invertRoll = value;
  writeSettings(storage, settings);
}

const canvas = document.getElementById('view') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud') as HTMLElement;
const keysRoot = document.getElementById('keys') as HTMLElement;
const reticle = document.getElementById('reticle') as HTMLElement;
const zone = document.getElementById('zone') as HTMLElement;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
/** The video chip it draws on (game/gpu-info.ts): MENU's PLACA DE VÍDEO help shows it. */
const GPU = (() => {
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  return gpuInfo(String(debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
})();
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight, false);
// Filmic tone mapping: a strong sun no longer burns the crops flat, and the
// shaded side keeps some colour.
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = LIGHT.exposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// The pixel look: the world drawn at a third of the resolution, a short
// palette and an outline. The HUD, the aim and the nose cross are HTML on top,
// so they stay sharp. `?look=clean` turns it off, `?pixel=` is the size of a
// game pixel, `?levels=` the colour levels per channel.
// The player's settings (game/settings.ts) pick both; the URL wins.
const settings = readSettings(((): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})());
// The difficulty's green band (PIÁ 5-10 m, PILOTO 3-7 m: game/drift.ts).
setDifficultyBand(settings.difficulty);
/** PIÁ <-> PILOTO (MENU > CONTROLES, and the new game's choice): PIÁ has the arches; PILOTO is as it was, without them (the player may still turn them on). */
const toggleDifficulty = (): void => {
  settings.difficulty = settings.difficulty === 'pia' ? 'piloto' : 'pia';
  settings.assist = settings.difficulty === 'pia';
  setDifficultyBand(settings.difficulty);
  writeSettings(storage, settings);
};
// The mouse's axes from the settings, unless the URL says (the tests).
if (!params.has('invertPitch')) invert.pitch = settings.invertPitch;
if (!params.has('invertRoll')) invert.roll = settings.invertRoll;
/** The look the game started with: a change waits for the next start. */
const startLook = settings.look;
const pixelLook = params.has('look') ? params.get('look') !== 'clean' : settings.look === 'pixel';
const look = new PixelLook(renderer, Number(params.get('pixel') ?? QUALITY[settings.quality].pixel), Number(params.get('levels') ?? 14), pixelLook);
const sizeLook = (): void => {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  look.setSize(size.x, size.y);
};
sizeLook();

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.fog);
// Thick enough that the land is about half fog at 2.6 km, where the detail
// ends, and gone into the horizon by the edge of the coarse sheet.
scene.fog = new THREE.FogExp2(PALETTE.fog, LIGHT.fogDensity);

// A weak sky fill and a strong, warm sun: the ground gets a lit side and a shaded side.
const fill = new THREE.HemisphereLight(PALETTE.hemiSky, PALETTE.hemiGround, LIGHT.hemisphere);
scene.add(fill);
const sun = new THREE.DirectionalLight(PALETTE.sun, LIGHT.sun);
// The pixel look takes a lower, raking sun: the relief reads in light and shade.
if (pixelLook) sun.position.set(0.62, 0.48, 0.38).normalize().multiplyScalar(1000);
else sun.position.set(0.45, 0.9, 0.3).normalize().multiplyScalar(1000);
scene.add(sun);
const sunDirection = sun.position.clone().normalize();
const sky = new Sky({ horizon: PALETTE.fog, zenith: PALETTE.skyZenith, glow: PALETTE.sunGlow }, sunDirection);
scene.add(sky.mesh);
// Low "maquete" cumulus drifting with the wind, and their shadows on the land (world/clouds.ts).
// 45: `WIND_FROM` below (declared later); the trails of small clouds lie downwind.
const clouds = new Clouds(sunDirection, terrainHeightAt(PARKING.x, PARKING.z), 45);
scene.add(clouds.mesh);
// The afternoon showers under some of the big clouds (world/rain.ts), and their drops on the glass.
const rain = new Rain(clouds, terrainHeightAt);
scene.add(rain.group);
const rainGlass = new RainGlass();
/** When the radio last said to wait the rain out (elapsed s). */
let rainWarnedAt = -1e9;
/** The ground's wetness after a shower, 0..1: it dries over two hours of the day (world/puddles.ts). */
let wetGround = 0;
let wetMinute = DAY_START;
/**
 * The day's weather (world/weather.ts): the season and the date draw it, and
 * it sets the day's sky, wind, haze and showers. Drawn again when the day
 * changes (the next morning, a saved game put back).
 */
let weather: Weather = seasonWeather(1, gameDate)[0]!;
let weatherDay = -1;
/** The day Rosália last read the weather on the radio. */
let bulletinDay = 0;
function applyWeatherDay(): void {
  weatherDay = day.number;
  weather = seasonWeather(day.number, gameDate).at(-1)!;
  clouds.setDay(1986 + day.number * 977, weather.windFrom, weather.cover);
  rain.setOdds(weather.showers);
  wetGround = 0;
  seasonOrders();
  // The crops' colour for the week (world/crop-season.ts).
  const date = gameDate(day.number);
  const tints = cropTints(date.month, date.day);
  SEASON_SLOTS.forEach((slot, i) => FIELD_SEASON.uSeason.value[i]!.set(...tints[slot]));
}
const SMOKE_HAZE = new THREE.Color(0xc9a67a);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 1, 30000);
const rig = new CameraRig(camera, terrainHeightAt);

const aircraft = new Aircraft();
const plane = aircraftModel();
/** Test hook: body rates and throttle forced on the animation, instead of the flight's. */
let posed: AircraftReading | null = null;
const shadowForward = new THREE.Vector3();
scene.add(plane);
/** The crops' tops for the shadow: it lies on them, not under them (the tallest of each kind). */
const CROP_TOPS: Record<number, number> = { [FIELD_CORN]: 2.05, [FIELD_CANE]: 2.55, [FIELD_SOY]: 0.95, [FIELD_SOY_CONTOUR]: 0.95, [FIELD_RICE]: 0.9 };
/** The crop's top over the ground here, m (0 off the crops and on a strip). */
function cropTopAt(x: number, z: number): number {
  if (onStrip(x, z)) return 0;
  const ix = Math.floor((x + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
  const iz = Math.floor((z + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
  return CROP_TOPS[fieldMap.kinds[iz * fieldMap.size + ix] ?? 0] ?? 0;
}
const shadow = new AircraftShadow(terrainHeightAt, cropTopAt);
scene.add(shadow.mesh);

/**
 * The lights, on the panel's LUZES switch or L: red on the left wingtip,
 * green on the right, white on the tail, a strobe on the tips and the landing
 * light's beam ahead. Plain unlit shapes, no light sources: they cost nothing.
 */
const navLights = new THREE.Group();
navLights.visible = false;
const lamp = (colour: number, x: number, y: number, z: number, size = 0.3): THREE.Mesh => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color: colour }));
  mesh.position.set(x, y, z);
  navLights.add(mesh);
  return mesh;
};
// The model's +X is the pilot's left. Where aircraft-ag.glb has them (owner, 13/12: they floated
// a metre over the wings, set for an older model): the wingtips end at x 6.25, y 0.4 to 0.6, z -1.1
// to 0.4; the rudder's top is at y 2.05 and its trailing edge at z -4.97; the cowl's front at z 1.87 (the short nose, 18/12).
lamp(0xff2a1a, 6.3, 0.5, 0.1);
lamp(0x2aff5a, -6.3, 0.5, 0.1);
lamp(0xffffff, 0, 1.85, -4.95, 0.22);
const strobes = [lamp(0xffffff, 6.3, 0.5, -0.6, 0.2), lamp(0xffffff, -6.3, 0.5, -0.6, 0.2)];
/** The landing light: burnt out on the worn aircraft (conservation.ts), and its beam with it. */
const landingLamp = lamp(0xfff4d0, 0, -0.3, 1.91, 0.24);
const beam = new THREE.Mesh(
  new THREE.ConeGeometry(5, 44, 12, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
);
// The cone's tip at the light, opening ahead and a little down.
beam.geometry.translate(0, -22, 0);
beam.rotation.x = -Math.PI / 2 + 0.12;
beam.position.set(0, -0.3, 2.01);
navLights.add(beam);
plane.add(navLights);

const fieldMap = buildFieldMap();

// The world is generated once, behind a loading bar, and kept in IndexedDB:
// the next opening reads it back. `?bake=fresh` generates it again.
const loading = document.createElement('div');
loading.style.cssText =
  'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;' +
  'background:#1d2a24;color:#e8e2c8;font:14px/1.4 monospace;z-index:50;image-rendering:pixelated';
// The Seriema flies over the bar, spraying it: the filled part is the swath laid (owner, 13/12).
const LOADING_PLANE =
  '<svg width="99" height="45" viewBox="0 0 33 15" shape-rendering="crispEdges" style="display:block"><rect x="1" y="1" width="2" height="6" fill="#b0302a"/><rect x="1" y="2" width="2" height="1" fill="#f0e2be"/><rect x="1" y="4" width="2" height="1" fill="#f0e2be"/><rect x="3" y="3" width="3" height="4" fill="#5f6b35"/><rect x="3" y="6" width="23" height="4" fill="#5f6b35"/><rect x="5" y="7" width="21" height="1" fill="#f0e2be"/><rect x="9" y="9" width="2" height="1" fill="#8e4a22"/><rect x="18" y="6" width="2" height="1" fill="#8e4a22"/><rect x="15" y="2" width="7" height="4" fill="#1e1814"/><rect x="16" y="3" width="5" height="3" fill="#9cc7d1"/><rect x="18" y="3" width="1" height="3" fill="#1e1814"/><rect x="26" y="5" width="3" height="6" fill="#8f8c80"/><rect x="26" y="5" width="1" height="6" fill="#5c5a52"/><rect x="12" y="9" width="12" height="2" fill="#4e5436"/><rect x="11" y="12" width="14" height="1" fill="#5c5a52"/><rect x="13" y="11" width="1" height="1" fill="#5c5a52"/><rect x="22" y="11" width="1" height="1" fill="#5c5a52"/><rect x="14" y="13" width="2" height="2" fill="#1e1814"/><rect x="22" y="13" width="2" height="2" fill="#1e1814"/><g class="lp-a"><rect x="29" y="1" width="1" height="13" fill="#3a2618"/><rect x="29" y="1" width="1" height="2" fill="#e0662a"/><rect x="29" y="12" width="1" height="2" fill="#e0662a"/></g><g class="lp-b"><rect x="29" y="6" width="1" height="3" fill="#3a2618"/><rect x="30" y="7" width="2" height="1" fill="#e0662a"/></g></svg>';
loading.innerHTML =
  '<style>#loading-track{position:relative;width:320px;padding-top:52px}#loading-plane{position:absolute;bottom:22px;left:-64px;transition:left .35s ease-out;animation:lp-bob 1.4s ease-in-out infinite}#loading-plane .lp-b{display:none}#loading-plane .lp-a{animation:lp-prop .12s steps(1) infinite}#loading-plane .lp-spray i{position:absolute;top:36px;width:3px;height:3px;background:#e8e2c8;opacity:0;animation:lp-drop .8s linear infinite}@keyframes lp-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes lp-prop{0%{opacity:1}50%{opacity:0.15}}@keyframes lp-drop{0%{transform:translate(0,0);opacity:.9}100%{transform:translate(-14px,22px);opacity:0}}@media (prefers-reduced-motion:reduce){#loading-plane,#loading-plane .lp-a,#loading-plane .lp-spray i{animation:none}}</style>' +
  L('<div>BRasas · preparando o mundo</div>', '<div>BRasas · preparing the world</div>') +
  '<div id="loading-track"><div id="loading-plane">' + LOADING_PLANE + '<div class="lp-spray"><i style="left:36px;animation-delay:0s"></i><i style="left:45px;animation-delay:0.25s"></i><i style="left:54px;animation-delay:0.5s"></i><i style="left:63px;animation-delay:0.12s"></i><i style="left:72px;animation-delay:0.37s"></i></div></div>' +
  '<div style="height:14px;border:2px solid #e8e2c8;padding:2px"><div id="loading-bar" style="height:100%;width:0;background:#d9a441"></div></div></div>' +
  '<div id="loading-label">&nbsp;</div>';
document.body.appendChild(loading);
const loadingBar = loading.querySelector('#loading-bar') as HTMLElement;
const loadingPlane = loading.querySelector('#loading-plane') as HTMLElement;
const loadingLabel = loading.querySelector('#loading-label') as HTMLElement;
const { world, report: worldReport } = await loadWorld(
  { kinds: fieldMap.kinds, size: fieldMap.size, half: fieldMap.half },
  1,
  (done, label) => {
    loadingBar.style.width = `${Math.round(done * 100)}%`;
    // The boom's middle over the edge of the fill.
    loadingPlane.style.left = `${Math.round(done * 324) - 54}px`;
    loadingLabel.textContent = label;
  },
  params.get('bake') === 'fresh',
);
loading.remove();
console.info(
  `world: ${worldReport.fromCache ? 'from the cache' : 'baked'} in ${Math.round(worldReport.ms)} ms, ${(worldReport.bytes / 1e6).toFixed(1)} MB`,
);

const spray = new SprayField(fieldMap.talhoes, CONTRACT_FIELDS.length + 1);
const terrain = new TerrainStreamer(fieldMap.texture, FIELD_MAP_HALF, spray.map, pixelLook, world.grid, world.outer);
scene.add(terrain.group);
scene.add(buildRiver());
const town = buildTown();
scene.add(town.group);
// The rows of eucalyptus at the edge of the crops (B7): obstacles, like the wires.
const windbreaks = buildWindbreaks();
scene.add(windbreaks.group);
// Tião and Neném with their flags at the ends of the next swath, until the GPS of chapter 4.
const flaggers = new Flaggers();
scene.add(flaggers.group);
/** ASSISTÊNCIA (owner, 15/12): the way to fly drawn in the air, in every mission (MENU > CONTROLES). */
const assistPath = new AssistPath();
const assistTrail = new AssistTrail();
scene.add(assistTrail.mesh);
/**
 * The assistance's hand on the aim (owner, 15/12: "ainda não consegue seguir as bolinhas", for beginners with the
 * mouse alone): in the air, with ASSISTÊNCIA on, once the ball ASSIST_AHEAD m ahead is one shown (the approach,
 * the swath, the final), the aim drifts to it, so the aircraft lines up and holds the swath by itself. The mouse wins: moved, it steers as always, and the hand comes back softly a moment
 * after it rests. Not on the wheels (the take-off is the player's), nor low on the final (the flare is too).
 */
const ASSIST_AHEAD = 160;
/** How far off the arches' line (across, and before its start) the hand still takes it, m. */
const ASSIST_NEAR = 600;
/** Seconds the hand waits after the mouse moved, and how fast it then turns the aim (1/s). */
const ASSIST_WAIT = 0.6;
const ASSIST_RATE = 2.2;
let mouseAt = -Infinity;
/**
 * The line whose arches were flown through, two in a row: the hand takes only that line (owner, 15/12: "garanta que precisa
 * realmente passar dentro do retângulo para ele assumir"); `assistOnLine` says it holds now (the radio's step).
 */
let assistLine: string | null = null;
/** The line of the last arch flown through, and how many of its arches in a row (ASSIST_GATES hand it over). */
let assistPending: string | null = null;
let assistCount = 0;
const ASSIST_GATES = 2;
let assistOnLine = false;
const assistFrom = new THREE.Vector3();
let sprayTank = 1;
/** What the parts on the aircraft do today (game/parts.ts), read each frame. */
let tuning: Tuning = NO_TUNING;
/** The fuel, 0..1: it goes down slowly in flight; both tanks are filled on a strip. */
let fuel = 1;
let spraying = false;
/**
 * The product in the air: where and when each frame's product will touch the
 * crop. The coverage (the score, and the darker ground) is laid when it does,
 * not when it leaves the boom. A ring of [x, z, due, first of a run].
 */
const AIRBORNE = 1024;
const AIRBORNE_STRIDE = 7;
const airborne = new Float64Array(AIRBORNE * AIRBORNE_STRIDE);
/** The swath of the stretch being laid: the newer landing's. */
const laying: Swath = { half: 0, ramp: 0, peak: 0, kept: 0 };
let airborneHead = 0;
let airborneCount = 0;
let wasSprayingLast = false;
/** The last touchdown laid, the start of the next stretch of swath. */
const lastSprayPosition = new THREE.Vector3();
let hasLastLanding = false;

// The rural kit from the Prestes project, placed in the yard, and its props.
const airport = buildAirport();
scene.add(airport.group);
// The fleet's other planes on the apron, under their tarps until they are for sale.
const parkedPlanes = buildParkedPlanes();
scene.add(parkedPlanes.group);
const bridges = buildBridges();
scene.add(bridges.group);
const roads = buildRoads();
scene.add(roads.group);
// Now and then a car, a truck or a bus along the highway (world/traffic.ts).
const traffic = new Traffic();
/** The hiring test as a guided flight over the test plot (game/tutorial.ts). */
const tutorial = new Tutorial();
/** The guided flight's step last said on the radio: each is said once, then waits on the display. */
let tutorialSaid: string | null = null;
scene.add(traffic.group);
let obstacles: BuildingBox[] = [...town.boxes, ...TRUCK_BOXES, ...airport.boxes, ...bridges.boxes];
const stripGear = buildStripGear();
/** The parking square before the hangar, and its arrow (shown after a landing at Aero Brasa). */
const parking = buildParking();
stripGear.add(parking.group);
/** After a landing at Aero Brasa: the arrow and the radio say to taxi to the square. */
let taxiToHangar = false;
const landingCard = new LandingCard();
scene.add(stripGear);
void loadFarm()
  .then((kit) => {
    scene.add(placeBuildings(kit));
    obstacles.push(...buildingBoxes(kit, FARM_YARD));
    scene.add(placeBuildings(kit, FARM_RURAL));
    obstacles.push(...buildingBoxes(kit, FARM_RURAL));
  })
  .catch((error: unknown) => {
    console.warn('farm kit did not load', error);
  });

void loadProps()
  .then((kit) => {
    scene.add(placeBuildings(kit, YARD_PROPS));
    obstacles.push(...buildingBoxes(kit, YARD_PROPS));
    scene.add(placeBuildings(kit, FARM_PROPS));
    obstacles.push(...buildingBoxes(kit, FARM_PROPS));
  })
  .catch((error: unknown) => {
    console.warn('props did not load', error);
  });

// The town: its own set from Blender (tools/blender-cidade), laid out as the village map.
void loadKit('cidade.glb')
  .then((kit) => {
    withGlow(kit.material);
    scene.add(placeMerged(kit, [...TOWN_PLACES, ...TOWN_YARDS], 'cidade'));
    obstacles.push(...buildingBoxes(kit, TOWN_PLACES));
  })
  .catch((error: unknown) => {
    console.warn('town did not load', error);
  });
// The water tanks at the farm seats and the stones, from the Prestes project.
void loadKit('buildings-town.glb')
  .then((kit) => {
    scene.add(placeBuildings(kit, TOWN_KIT));
    obstacles.push(...buildingBoxes(kit, TOWN_KIT));
  })
  .catch((error: unknown) => {
    console.warn('town kit did not load', error);
  });
void loadKit('stones.glb')
  .then((kit) => {
    scene.add(placeBuildings(kit, STONE_PLACES));
  })
  .catch((error: unknown) => {
    console.warn('stones did not load', error);
  });
const farmLife = buildFarmLife();
scene.add(farmLife.group);
obstacles.push(...farmLife.boxes);

// The tree kit is loaded before the first tile, so no field is drawn twice.
const trees = await loadTrees().catch((error: unknown) => {
  console.warn('trees did not load', error);
  return null;
});

// The palms and trees of the town, the yards, the orchards and the airport: the tree kit's
// own models (owner, 16/12: no more ball trees beside the Prestes ones), merged into one mesh.
if (trees) {
  const palmMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  withGlow(palmMaterial);
  scene.add(placeMerged({ geometry: (name) => trees.geometry(name), material: palmMaterial, names: trees.names }, [...TOWN_PALMS, ...TOWN_TREES, ...kitTrees()], 'palmeiras'));
}

const vegetation = new VegetationStreamer(world, trees, initialDensity);
scene.add(vegetation.group);

const hud = new Hud(hudRoot, keysRoot);

// The pilot's HUD in pixel art, and the paper map on M.
const cockpit = new Cockpit(fieldMap.talhoes, spray.doses, {
  toggleSpray: () => {
    boomLatched = !boomLatched;
  },
  toggleLights: () => toggleLights(),
  toggleEngine: () => toggleEngine(),
  toggleMusic: () => void toggleRadinho(),
  toggleMap: () => toggleClipboard(!(clipboard.open && clipboard.tab === 'mapa'), 'mapa'),
  openClipboard: () => toggleClipboard(true, 'os'),
  toggleElastic: () => toggleElastic(),
  setTargetSpeed: (value: number) => {
    targetSpeed = Math.max(speeds.min, Math.min(speeds.max, value));
  },
});

/** The panel has no lettering: until the player has opened the help once, the game opens with the tip. */
const HELP_SEEN_KEY = 'brasas.ajuda-vista';
const helpSeen = (): boolean => {
  try {
    return localStorage.getItem(HELP_SEEN_KEY) === '1';
  } catch {
    return false;
  }
};
if (!helpSeen()) cockpit.toast(L('F1: AJUDA', 'F1: HELP'), 7);

/**
 * The aircraft's state of conservation, 0 (as bought, rusted) to 3 (new): the
 * panel's plate and faults, the airframe's wear and the engine's smoke. For
 * now it is kept in this browser and changed with K (in the debug panel's
 * keys) or `__brasas.conservacao(n)`; the mending that earns it comes later.
 */
const CONSERVATION_KEY = 'brasas.conservacao';
const smoke = new ExhaustSmoke();
scene.add(smoke.mesh);
/** 16:20 and still flying: the wisp out of the cabin (game/aircraft-wear.ts, day.ts). */
const cabinSmoke = new CabinSmoke();
scene.add(cabinSmoke.mesh);
let conservation: Conservation = toConservation(params.get('conservacao') ?? readStored(CONSERVATION_KEY));
function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
/** The 3D cabin (game/cabin3d.ts), drawn over the world in the cockpit view; `cabinMode` below says when. */
const cabin3d = new Cabin3D(cockpit.panelCanvas, sunDirection);
cabin3d.setClock(cockpit.clockCanvas);
let cabin3dShown = false;
/** The radio lines already beeped for. */
let heardLines = 0;
/** Below this, in the air, the stall horn blares: a little under the dial's red arc (140). */
/** The model flying (game/fleet.ts), and the one the scene has loaded. */
let shownModel: ModelId = 'seriema';
const boom = { width: 1, drift: 1 };
look.overlay = { scene: cabin3d.scene, visible: () => cabin3dShown };
function setConservation(value: number): Conservation {
  conservation = toConservation(value);
  try {
    localStorage.setItem(CONSERVATION_KEY, String(conservation));
  } catch {
    // No storage (a private window, say): the stage holds for this visit.
  }
  const defects = defectsOf(conservation);
  cockpit.setConservation(conservation);
  cabin3d.setStage(conservation);
  wear.value = defects.wear;
  smoke.enabled = defects.smoke;
  aircraft.vibration = defects.vibration;
  aircraft.heaviness = defects.heaviness;
  landingLamp.visible = !defects.landingLightOut;
  beam.visible = !defects.landingLightOut;
  return conservation;
}
setConservation(conservation);

/**
 * How much of the shaking the camera takes, 1, 0.5 or 0: for comfort (J, or
 * `?sacudida=`). The aircraft, the stick and the flight shake all the same.
 */
const CAMERA_SHAKE_KEY = 'brasas.sacudida';
const toCameraShake = (value: unknown): number => ([1, 0.5, 0].includes(Number(value)) && value !== null ? Number(value) : 1);
let cameraShake = toCameraShake(params.get('sacudida') ?? readStored(CAMERA_SHAKE_KEY));
function setCameraShake(value: number): number {
  cameraShake = toCameraShake(value);
  try {
    localStorage.setItem(CAMERA_SHAKE_KEY, String(cameraShake));
  } catch {
    // No storage: for this visit only.
  }
  return cameraShake;
}
/** This frame's shaking, as it looks (vibration.ts). */
let shaking: Shake = shake(0, 0, 0);
const shakeOffset = new THREE.Vector3();

const paperMap = new PaperMap(fieldMap.kinds, fieldMap.size, fieldMap.half, () => toggleClipboard(false));
/** The clipboard tied the elastic itself: closing it lets go and gives the stick back to the mouse. */
let clipboardTiedElastic = false;
/** The boom opened from the panel: it stays open until clicked again (Space opens it while held). */
let boomLatched = false;
/** Seconds until the next "too high" warning may be said. */
let boomWarnLeft = 0;
/** When the radio last said the sink on final was too fast (elapsed s). */
let sinkWarnedAt = -Infinity;
const boomOpen = (): boolean => spraying || boomLatched;

/**
 * The ignition key (G, or a click on the lock between the tubes): on the ground only.
 * Off, the engine stops and she stands; on, it runs up from idle (owner, 13/12).
 */
/** Looked round the aircraft with C since leaving the hangar (the guided flight's walk-round). */
let lookedAround = false;
function toggleEngine(): void {
  if (!aircraft.reading.onGround || inHangar) {
    cockpit.toast(L('NO AR A CHAVE FICA LIGADA', 'IN THE AIR THE KEY STAYS ON'), 3);
    return;
  }
  // A dry tank does not start: fill it on the strip first (owner, 19/12).
  if (!aircraft.engineOn && fuel <= 0) {
    cockpit.toast(L('SEM COMBUSTÍVEL: ABASTEÇA PRIMEIRO', 'NO FUEL: FILL UP FIRST'), 3);
    return;
  }
  aircraft.engineOn = !aircraft.engineOn;
  audio?.click();
  cockpit.toast(aircraft.engineOn ? L('MOTOR LIGADO', 'ENGINE ON') : L('MOTOR DESLIGADO', 'ENGINE OFF'), 2);
}

function toggleLights(): void {
  navLights.visible = !navLights.visible;
}

/** The volumes, 0..1, kept between visits: the sound (game/sound) reads them. */
const VOLUME_KEY = 'brasas.volume';
const volumes: { master: number; radio: number; voices: number; music: number } = (() => {
  try {
    const stored = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? 'null') as { master?: number; radio?: number; voices?: number; music?: number } | null;
    return { master: stored?.master ?? 0.8, radio: stored?.radio ?? 0.7, voices: stored?.voices ?? 1, music: stored?.music ?? 0.7 };
  } catch {
    return { master: 0.8, radio: 0.7, voices: 1, music: 0.7 };
  }
})();
/**
 * The sound (game/audio.ts), on with the first click or key. `?som=0` keeps it
 * off; `?som=proc` keeps the aircraft's sounds made in code, the recordings left out.
 */
const audio = params.get('som') === '0' ? null : new GameAudio(params.get('som') === 'proc');
if (audio) {
  audio.voice = settings.engine;
  audio.musicOn = settings.music;
}
/** What is under the aircraft, for the ambience: the town, a farm seat, or the open land. */
/** 1 at `near` metres or closer, 0 from `far` on. */
const closeness = (d: number, near: number, far: number): number => Math.max(0, Math.min(1, (far - d) / (far - near)));
/** What the ambience hears near (game/audio.ts): the strayed herd, a farm's yard, the queimada. */
function soundsNear(x: number, z: number): { herd: number; yard: number; fire: number } {
  const yard = Math.max(0, ...SEDES.map((sede) => closeness(Math.hypot(x - sede.at.x, z - sede.at.z), 80, 380)));
  let herd = 0;
  let fire = 0;
  if (mission?.kind === 'gado') {
    const spot = gadoSpotFor(day.number);
    herd = closeness(Math.hypot(x - spot.x, z - spot.z), 60, 500);
  }
  const burning = mission?.fire;
  if (burning && !burning.out) {
    const centre = cellCentre(burning, Math.floor(burning.cols / 2) + Math.floor(burning.rows / 2) * burning.cols);
    fire = closeness(Math.hypot(x - centre.x, z - centre.z), 80, 700) * Math.min(1, 0.3 + burningCount(burning) / 15);
  }
  return { herd, yard, fire };
}

function placeBelow(x: number, z: number): 'town' | 'farm' | 'open' {
  if (Math.hypot(x - TOWN_CENTRE.x, z - TOWN_CENTRE.z) < 450) return 'town';
  if (SEDES.some((sede) => Math.hypot(x - sede.at.x, z - sede.at.z) < 350)) return 'farm';
  return 'open';
}
audio?.setVolumes(volumes.master, volumes.radio, volumes.voices, volumes.music);
function setVolume(kind: 'master' | 'radio' | 'voices' | 'music', value: number): void {
  volumes[kind] = Math.max(0, Math.min(1, value));
  audio?.setVolumes(volumes.master, volumes.radio, volumes.voices, volumes.music);
  try {
    localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes));
  } catch {
    // No storage: the volume holds for this visit.
  }
}

const storage = ((): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

/** Ourselves letting the mouse go (the elastic, the clipboard): not the player's Esc. */
let releasingLock = false;
function releaseMouse(): void {
  if (!document.pointerLockElement) return;
  releasingLock = true;
  document.exitPointerLock();
}

const clipboard = new Clipboard({
  order: () => cockpit.orderInfo,
  sketch: () => cockpit.sketchImage(),
  stamp: () => cockpit.stampImage,
  ledger: () => ledger,
  name: () => campaign.name,
  pay: () => ({
    // In money: Seu Arlindo's order says his 60% (QA 0.3.0).
    full: Math.round(paymentWith(contractPay(spray.contractHectares, 1, 0, 0, serviceNow().rate).payment, campaign.boost) * cashShare(contractIndex)),
    now: Math.round(paymentWith(contractPay(spray.contractHectares, spray.coverage, overlapCounted(spray.overlap, campaign.boost), spray.sensitiveCells, serviceNow().rate).payment, campaign.boost) * cashShare(contractIndex)),
  }),
  score: () => ({ coverage: spray.coverage, overlap: spray.overlap, drift: spray.driftOff, boomHeight: sprayEffects.height }),
  drawBoomHeight: (c, height, y, x, width) => cockpit.drawBoomHeight(c, height, y, x, width),
  showMap: (value, left, top, scale, crop) => {
    if (value) paperMap.placeAt(left, top, scale, crop);
    if (value !== paperMap.open) paperMap.toggle(contractIndex, value);
  },
  menu: {
    shake: () => cameraShake,
    cycleShake: () => {
      setCameraShake(cameraShake === 1 ? 0.5 : cameraShake === 0.5 ? 0 : 1);
    },
    volume: (kind) => volumes[kind],
    setVolume,
    debug: () => hudVisible,
    conservation: () => `${conservation} · ${CONSERVATION_NAMES[conservation]}`,
    cycleConservation: () => {
      setConservation((conservation + 1) % 4);
    },
    quit: () => window.location.reload(),
    quality: () => QUALITY_NAMES[settings.quality],
    cycleQuality: () => {
      settings.quality = nextQuality(settings.quality);
      writeSettings(storage, settings);
      applyQuality();
    },
    look: () => (settings.look === 'pixel' ? 'PIXEL' : L('LIMPO', 'CLEAN')),
    toggleLook: () => {
      settings.look = settings.look === 'pixel' ? 'limpo' : 'pixel';
      writeSettings(storage, settings);
    },
    lookPending: () => settings.look !== startLook,
    gpu: () => GPU,
    engine: () => ({ boxer: 'A · BOXER', antigo: L('B · ANTIGO', 'B · VINTAGE'), gravado: L('C · GRAVADO', 'C · RECORDED') })[settings.engine],
    toggleEngine: () => {
      settings.engine = ({ boxer: 'antigo', antigo: 'gravado', gravado: 'boxer' } as const)[settings.engine];
      writeSettings(storage, settings);
      if (audio) audio.voice = settings.engine;
    },
    invertPitch: () => invert.pitch,
    toggleInvertPitch: () => setInvert('pitch', !invert.pitch),
    invertRoll: () => invert.roll,
    toggleInvertRoll: () => setInvert('roll', !invert.roll),
    keyFor: (action) => keyFor(keyBindings, action),
    bindKey: (action, key) => {
      keyBindings = bind(keyBindings, action, key);
      writeBindings(storage, keyBindings);
    },
    resetKeys: () => {
      keyBindings = {};
      writeBindings(storage, keyBindings);
    },
    assist: () => settings.assist,
    toggleAssist: () => {
      settings.assist = !settings.assist;
      writeSettings(storage, settings);
    },
    difficulty: () => settings.difficulty,
    toggleDifficulty,
    guides: () => settings.guides,
    toggleGuides: () => {
      settings.guides = !settings.guides;
      writeSettings(storage, settings);
    },
    diorama: () => settings.diorama,
    dioramaShows: () => settings.quality === 'alta' && settings.look === 'pixel',
    toggleDiorama: () => {
      settings.diorama = !settings.diorama;
      writeSettings(storage, settings);
      applyQuality();
    },
    fullscreen: () => document.fullscreenElement !== null,
    toggleFullscreen: () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      else void document.documentElement.requestFullscreen().catch(() => undefined);
    },
  },
  slots: () => readSlots(storage),
  save: (slot) => saveGame(slot),
  load: (slot) => loadGame(slot),
  erase: (slot) => eraseSlot(storage, slot),
  close: (): void => (clipboard.solo ? closeTitleSettings() : toggleClipboard(false)),
  clock: () => L(`DIA ${day.number} · ${clockText()}`, `DAY ${day.number} · ${clockText()}`),
  skipTest: () => skipTest(),
  pilot: () => ({
    licence: campaign.licence,
    name: PLAYER.name,
    registration: REGISTRATION,
    hours: flightHours(campaign),
    aircraft: AIRCRAFT_MODEL,
    stage: conservation,
    day: day.number,
    date: calendarDate(day.number),
    born: GAME_START.year - PLAYER_AGE,
    issued: GAME_START.year,
  }),
  click: () => audio?.paper('page'),
});

/**
 * The clipboard in the pilot's lap (M, a click on it, Esc): opening it ties
 * the elastic (the hands are on the paper) and frees the mouse; closing it
 * lets go and the mouse flies again. Under 15 m it opens all the same, but
 * the elastic does not take: the aircraft stays as it was, and so does the
 * mouse.
 */
function toggleClipboard(value = !clipboard.open, tab: ClipboardTab = clipboard.tab): void {
  // A glance at the map turns into the clipboard proper: the glance ends first.
  if (peeking) endPeek();
  if (value && clipboard.open) {
    if (tab !== clipboard.tab) clipboard.select(tab);
    return;
  }
  if (value === clipboard.open) return;
  if (value && !aircraft.elastic && !aircraft.reading.onGround) {
    if (aircraft.engageElastic(ELASTIC_FLOOR)) clipboardTiedElastic = true;
    else cockpit.refuseElastic();
  }
  if (value) releaseMouse();
  if (!value && clipboardTiedElastic) {
    clipboardTiedElastic = false;
    if (aircraft.elastic) {
      aircraft.releaseElastic();
      // Closing with a key or a click is a gesture: the mouse can be locked again.
      if (!mouseFlying()) void canvas.requestPointerLock()?.catch?.(() => undefined);
    }
  }
  clipboard.show(value, tab);
  if (value) audio?.paper('open');
  holdClipboardSound(value);
  // From the hangar, the clipboard goes over it; closed, the hangar is back.
  if (inHangar) {
    if (value) hangar.hide();
    else hangar.show();
  }
  updatePrompt();
}

/**
 * The clipboard open stops the game like the pause (game/clipboard-time.ts):
 * the sound goes quiet a moment after the paper's rustle, and comes back on closing.
 */
let soundHold = 0;
function holdClipboardSound(value: boolean): void {
  window.clearTimeout(soundHold);
  if (paused) return;
  if (value) soundHold = window.setTimeout(() => clipboard.open && !peeking && audio?.pause(true), 260);
  else audio?.pause(false);
}

/**
 * Holding M: a glance at the MAPA tab while the flight goes on. Nothing else
 * changes: no elastic, the mouse stays on the stick, time runs. Let go, it
 * closes and the clipboard keeps the tab it had.
 */
let peeking = false;
let peekTab: ClipboardTab = 'os';
function startPeek(): void {
  peeking = true;
  peekTab = clipboard.tab;
  clipboard.show(true, 'mapa');
  audio?.paper('open');
  if (inHangar) hangar.hide();
  updatePrompt();
}
function endPeek(): void {
  if (!peeking) return;
  peeking = false;
  clipboard.show(false, peekTab);
  if (inHangar) hangar.show();
  updatePrompt();
}

/** A picture of the view for the polaroid: drawn now and read at once, a square from the middle. */
function snapshot(): string {
  look.render(scene, camera);
  const size = 106;
  const shot = document.createElement('canvas');
  shot.width = size;
  shot.height = size;
  const c = shot.getContext('2d')!;
  const side = Math.min(canvas.width, canvas.height);
  c.drawImage(canvas, (canvas.width - side) / 2, (canvas.height - side) / 2, side, side, 0, 0, size, size);
  try {
    return shot.toDataURL('image/jpeg', 0.72);
  } catch {
    return '';
  }
}

/** The contract's talhões, as outlines: the cut of the coverage a save keeps. */
function contractCut(): { ix0: number; iz0: number; w: number; h: number } {
  const keys = CONTRACTS[contractIndex]!.fields;
  return contractBox(CONTRACT_FIELDS.filter((field) => keys.includes(fieldKey(field))).map((field) => field.points), GRID_SIZE, GRID_HALF, GRID_CELL);
}

function saveGame(slot: number): boolean {
  // Nothing of the free mode goes back to the campaign.
  if (freeMode) return false;
  const box = contractCut();
  const p = aircraft.position;
  const state: SaveState = {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    conservation,
    contract: contractIndex,
    mission: campaign.mission,
    coverage: cutCoverage(spray.doses, GRID_SIZE, box.ix0, box.iz0, box.w, box.h),
    counts: { inside: spray.insideCells, outside: spray.outsideCells, sensitive: spray.sensitiveCells },
    aircraft: { x: p.x, y: p.y, z: p.z, heading: aircraft.reading.heading, onGround: aircraft.reading.onGround, speed: aircraft.reading.speed },
    tanks: { fuel, calda: sprayTank },
    money: ledger.cash,
    debt: ledger.debt,
    ledger,
    campaign,
    food: null,
    thumbnail: snapshot(),
    damage: [...aircraft.damage],
    day: { ...day },
  };
  return writeSlot(storage, slot, state);
}

function loadGame(slot: number): boolean {
  const state = readSlots(storage)[slot];
  if (!state) return false;
  loadState(state);
  return true;
}

/** A save put back: a slot, or the game saved by itself. */
function loadState(state: SaveState): void {
  applyState(state);
  // A save is a morning: the day's work starts over, and a crash puts back this one, not the one before the load.
  workDone = false;
  startDay();
  toggleClipboard(false);
  cockpit.toast(L('JOGO CARREGADO', 'GAME LOADED'));
}

/** A saved state put back: the stage, the contract, the coverage, the tanks, the damage, the day and the aircraft. */
function applyState(state: SaveState): void {
  if (cardOpen) closeResult();
  filling = false;
  setConservation(state.conservation);
  setContract(state.contract);
  spray.restore((visit) => pasteCoverage(state.coverage, GRID_SIZE, visit), state.counts);
  sprayEffects.clear();
  hasLastLanding = false;
  airborneCount = 0;
  spraying = false;
  boomLatched = false;
  fuel = state.tanks.fuel;
  sprayTank = state.tanks.calda;
  const a = state.aircraft;
  aircraft.placeAt(a.x, a.y, a.z, a.heading, a.onGround, a.speed);
  aircraft.damage = [...((state.damage ?? []) as Damage[])];
  ledger = readLedger(state.ledger);
  campaign = readCampaign(state.campaign);
  if (!state.ledger && typeof state.debt === 'number') ledger.debt += state.debt;
  if (state.day) Object.assign(day, state.day);
  clipboardTiedElastic = false;
  rig.update(aircraft, cameraMode, 1);
}

/**
 * The day. It starts when the game loads and again when a contract is
 * finished: then its state is kept (the day's autosave, apart from the three
 * slots), with the aircraft parked by the truck on Aero Brasa. A crash, or
 * the aircraft lost past the service area, puts that morning back.
 */
/**
 * The day's flying runs 6:00 to 16:20 (620 minutes) in DAY_REAL_MINUTES of
 * play; the clock waits in the hangar, the clipboard and the photo-novels.
 */
/**
 * How long the day's flying (6:00 to 16:20, 620 game minutes) lasts in real
 * minutes of play. 72: the test pilot's day on the old aircraft, T1 and T2
 * with their trips to the truck (37 to 42 real minutes), ends between 11:20
 * and 12:00, leaving about four hours to fly for fun before and between the
 * jobs, ferry, wait for a tow or make a mistake. 45 was too tight.
 */
const DAY_REAL_MINUTES = 72;
const CLOCK_RATE = (DAY_END - DAY_START) / (DAY_REAL_MINUTES * 60);
const DAY_KEY = 'brasas.dia';
const day = { number: 1, minutes: DAY_START };
/** Warned today already: at 15:30, the sun going down; at 16:20, the end of the day's flying. */
const warned = { late: false, end: false, smoke: false };
function clockText(minutes = day.minutes): string {
  const m = Math.floor(minutes) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** The clock, the radio's warnings, and the hangar when stopped by it on Aero Brasa. */
let inHangar = false;
/**
 * The cockpit round the cockpit camera: low poly in 3D, the panel on its dash
 * (game/cabin3d.ts, the default); `?cabine=2d` the pixel-art layers over the
 * view (game/cabin.ts), with the 2D panel below; `?cabine=0` none.
 */
const cabinMode = params.get('cabine') === '2d' ? '2d' : params.get('cabine') === '0' ? 'off' : '3d';
const cabinOn = cabinMode === '2d';
const cabin = new Cabin();
canvas.after(cabin.canvas);
/** The head turns as far as the seat lets it, in either cabin. */
const cabinLimits = (): boolean => cameraMode === 'cockpit' && cabinMode !== 'off';
let hangarArmed = false;
let stoppedAtBase = 0;
const HANGAR_REACH = 40;
/**
 * Minutes the day's flying runs past 16:20: FÔLEGO (game/meals.ts) 40, the landing light (game/parts.ts) to
 * 18:00. The larger one, not both: the light is the day's end in the dark, the plate does not push past it (QA 0.3.0).
 */
const dayShift = (): number => Math.max(dayEndShift(campaign.boost), tuningOf(campaign.parts, day.number).later);

function updateDay(dt: number): void {
  // The clock waits in the hangar, the clipboard and the photo-novels; it runs in the village.
  if ((inHangar && hangar.scene === 'hangar') || clipboardHolds() || photoNovel.open || title.open) return;
  // The free mode (campanha-longa, 6): no clock pressing.
  if (!freeMode) day.minutes += dt * CLOCK_RATE;
  const shift = dayShift();
  const shifted = day.minutes - shift;
  if (!warned.late && shifted >= DAY_LATE && shifted < DAY_END) {
    warned.late = true;
    // The warning tells the real hour when the day runs late (QA 0.3.0); on a plain day, the line as recorded.
    const lines: [string, string] = shift
      ? [L(`JÁ SÃO ${clockText()}. POUSA`, `IT'S ${clockText()} ALREADY. LAND`), L(`ANTES DAS ${clockText(DAY_END + shift)}, VIU?`, `BEFORE ${clockText(DAY_END + shift)}, HEAR?`)]
      : [L('JÁ SÃO 15:30. POUSA', "IT'S 15:30 ALREADY. LAND"), L('ANTES DAS 16:20, VIU?', 'BEFORE 16:20, HEAR?')];
    cockpit.say(lines, 16, 'dulce', 'serio');
  }
  const stand = TRUCKS[0]!.stand;
  const p = aircraft.position;
  const away = Math.hypot(p.x - stand.x, p.z - stand.z);
  if (!warned.end && !testing) {
    const end = dayEnd({ minutes: shifted, inHangar, parkedAtBase: aircraft.reading.stopped && !aircraft.reading.offField && away < HANGAR_REACH });
    // 16:20 in the air: the wisp out of the cabin and Rosália on the radio; the day ends at 16:30.
    if (end.kind === 'smoke' && !warned.smoke) {
      warned.smoke = true;
      cabinSmoke.enabled = true;
      cockpit.say([L('FUMACINHA NA CABINE?', 'SMOKE IN THE COCKPIT?'), L('POUSA ESSE TROÇO, HOMEM!', 'LAND THAT THING, MAN!')], 12, 'rosalia', 'rindo');
    }
    if (end.kind === 'parked' || end.kind === 'forced') {
      warned.end = true;
      warned.late = true;
      cabinSmoke.enabled = false;
    }
    if (end.kind === 'forced') forcedLanding(end.cost);
  }
  if (away > HANGAR_REACH * 2 || !aircraft.reading.onGround) hangarArmed = true;
  // Stopped in the parking square before the hangar (or by the truck, as before), the hangar opens.
  if (!testing && hangarArmed && aircraft.reading.stopped && !aircraft.reading.offField && (inParking() || away < HANGAR_REACH)) stoppedAtBase += dt;
  else stoppedAtBase = 0;
  if (stoppedAtBase > 1) enterHangar();
}

/**
 * 16:30 and still out (the cabin smoking since 16:20): a dark screen, and the aircraft is back in the hangar
 * scratched, with a small bill (the save's debt). No tow, no day put back.
 */
/** The money (game/economy.ts): cash, the debt to Dona Dulce, the bar's tab, the statement. */
let ledger: Ledger = newLedger();
/** The campaign (game/campaign.ts): the hiring test, the licence, the hours in the air. */
let campaign: Campaign = newCampaign();

/** What the story needs of the game now (game/story.ts). */
function storyFacts(): { day: number; stage: number; debt: number; licence: boolean; act2: number; milestones: readonly string[] } {
  return { day: day.number, stage: conservation, debt: ledger.debt, licence: campaign.licence, act2: act2Of(campaign.seen), milestones: campaign.milestones };
}

/** The 1st season in money, for screen 11 (the balance, the first morning of the off-season). */
function seasonBalance(): SeasonBalance {
  const summary = seasonSummary(ledger, seasonStart(1), offSeasonStart(1) - 1);
  return { earned: summary.earned, spent: summary.spent, debt: summary.debt, hours: flightHours(campaign), best: summary.best?.text ?? null };
}

/**
 * The screens `event` brings, played one after the other, then `then`.
 * False when there are none (call `then` yourself).
 */
function story(event: StoryEvent, then: () => void, skippable = false): boolean {
  const screens = screensFor(event, storyFacts(), campaign.seen);
  if (screens.length === 0) return false;
  markSeen(campaign, screens);
  // The morning's and the hangar's screens, seen, stay seen after a crash: the morning put back is taken again with
  // them (QA 0.5, M5: screen 13 rang again the next morning). The aircraft is parked then, never in the air.
  if ((event === 'dia' || event === 'hangar') && aircraft.reading.onGround && !testing) startDay();
  const ended = screens.includes(10);
  // The calls at the bar's phone ring first.
  if (screens.some((n) => n === 13 || n === 23 || n === 24)) audio?.phone();
  photoNovel.play(
    screens.flatMap((n) => screenPanels(n, PLAYER.first, REGISTRATION, n === 11 ? seasonBalance() : undefined)),
    () => {
      if (ended) cockpit.toast(L('FIM DO PRIMEIRO ATO. O JOGO SEGUE LIVRE', 'END OF THE FIRST ACT. THE GAME GOES ON, FREE'), 5);
      then();
    },
    skippable,
  );
  return true;
}

/** A new game (the title's NOVO JOGO, or the first visit): the hiring test, in the new aircraft. */
function beginCampaign(): void {
  campaign = newCampaign();
  ledger = newLedger();
  if (!params.has('conservacao')) setConservation(TEST_STAGE);
  setContract(TEST_CONTRACT);
  // Nothing of a game played before stays on the ground.
  spray.reset();
  sprayEffects.clear();
  tutorial.reset();
  tutorialSaid = null;
  // The morning a crash puts back is this game's, not the one before it (owner, 13/12: a crash in the test went
  // on to Kaminski's lot 1, the day saved when the page opened).
  startDay();
}

/**
 * The guided test flight, a frame of it: the radio says each step, the panel
 * points at its item. Only in the test, on the test plot's order, in the air or on the strip.
 */
function updateTutorial(dt: number): void {
  if (campaign.mission !== 'teste' || contractIndex !== TEST_CONTRACT || inHangar || testing) {
    cockpit.focus = null;
    return;
  }
  const reading = aircraft.reading;
  const step = tutorial.update(dt, {
    onGround: reading.onGround,
    speed: reading.speed,
    height: reading.height,
    lever: aircraft.lever,
    coverage: spray.coverage,
    toPlot: Math.hypot(aircraft.position.x - TARGET.x, aircraft.position.z - TARGET.z),
    passed: campaign.passed,
    looked: lookedAround,
    engineOn: aircraft.engineOn,
    // The radio teaches the arches only where they take the aim (PIÁ).
    assist: settings.assist && settings.difficulty === 'pia',
    onArches: assistOnLine,
  });
  // A new step, said once: it stays on the radio's display until done (owner, 13/12: "fica repetindo sem parar").
  const now = tutorial.step;
  if (now && (step || now.id !== tutorialSaid)) {
    tutorialSaid = now.id;
    cockpit.say(now.lines, 45, now.who, now.expression ?? 'neutro');
  }
  cockpit.focus = now?.spot ?? null;
}

/** PULAR O TESTE (PILOTO tab): passed as it is; the licence at the base. */
function skipTest(): void {
  if (campaign.licence) return;
  passTest(campaign);
  tutorial.end();
  cockpit.focus = null;
  if (inHangar) {
    toggleClipboard(false);
    enterHangar();
    return;
  }
  cockpit.say([L('TÁ BOM, JUVENAL... A CARTEIRA', 'FINE, JUVENAL... YOUR LICENSE'), L('TE ESPERA NO HANGAR.', 'WAITS IN THE HANGAR.')], 20, 'dulce', 'alegre');
}

/**
 * Back at Aero Brasa with the test passed: the photo-novel, Dona Dulce hands
 * over the licence and the old aircraft, lent. True when it plays (the
 * hangar comes after it).
 */
function handOverLicence(then: () => void): boolean {
  if (!deliverLicence(campaign)) return false;
  markSeen(campaign, [4]);
  photoNovel.play(
    screenPanels(4, PLAYER.first, REGISTRATION),
    () => {
      setConservation(LENT_STAGE);
      // The first real job: the T1 of the Kaminskis.
      setContract(0);
      cockpit.toast(L('CARTEIRA NA PRANCHETA: ABA PILOTO', 'LICENSE ON THE CLIPBOARD: PILOT TAB'), 4);
      then();
    },
  );
  return true;
}
/** The fuel put in at the truck, paid when the filling stops. */
let fuelBill = 0;
let forcedToday: string | null = null;
/** The day's work over (a contract done from noon on): the day ends back in the hangar. */
let workDone = false;
function forcedLanding(cost: number): void {
  if (!aircraft.damage.includes('arranhado')) aircraft.damage.push('arranhado');
  // The hour it came down: 16:30, or later on a day that runs late (QA 0.3.0).
  const shift = dayShift();
  const at = clockText(DAY_AUTOLAND + shift);
  spend(ledger, day.number, L(`POUSOU SOZINHO ${at}`, `LANDED ITSELF ${at}`), cost);
  forcedToday = forcedLandingLine(cost, at);
  darkScreen(shift ? L(`Às ${at} o Seriema pousou sozinho...`, `At ${at} the Seriema landed itself...`) : L('Às 16:30 o Seriema pousou sozinho...', 'At 16:30 the Seriema landed itself...'), 'pousou-sozinho');
  parkAtBase();
  enterHangar();
}

/** The aircraft inside the parking square before the hangar. */
function inParking(): boolean {
  const p = aircraft.position;
  return Math.abs(p.x - PARKING.x) < PARKING.half && Math.abs(p.z - PARKING.z) < PARKING.half;
}

function enterHangar(): void {
  taxiToHangar = false;
  stoppedAtBase = 0;
  hangarArmed = false;
  filling = false;
  inHangar = true;
  if (cardOpen) closeResult();
  advanceContract();
  if (handOverLicence(() => enterHangar())) return;
  if (story('hangar', () => enterHangar())) return;
  if (day.minutes - dayShift() >= DAY_END || workDone) {
    // The day closed in the hangar with no dinner is a hungry night too, as the bed at home is (owner, 19/12).
    const hungry = campaign.ate === 'nada';
    if (hungry) campaign.hungry = true;
    const books = closeBooks();
    photoNovel.play(
      [
        { scene: 'sunset', art: 'fim-dia-hangar', lines: [L(`FIM DO DIA ${day.number}.`, `END OF DAY ${day.number}.`), ...(forcedToday ? [forcedToday] : []), L('O SERIEMA DORME NO HANGAR.', 'THE SERIEMA SLEEPS IN THE HANGAR.'), ...(hungry ? [L(`E O ${PLAYER.first} VAI DORMIR COM FOME.`, `AND ${PLAYER.first} GOES TO BED HUNGRY.`)] : [])] },
        { scene: 'hangar', art: 'fim-dia-hangar', who: 'dulce', expression: 'alegre', lines: [L('AMANHÃ CEDO TEM MAIS.', 'MORE TOMORROW MORNING.'), L('VAI DESCANSAR, MENINO.', 'GO GET SOME REST, KID.')] },
      ],
      // The day's receipt on the hangar, then the morning.
      () => endOfDayReceipt(books, 'hangar'),
    );
    return;
  }
  hangar.show();
}

/** The morning after: the clock at 6:00, the tanks full, and the day's autosave. */
/** A polygon's area, m² (the shoelace). */
function areaOf(points: readonly { x: number; z: number }[]): number {
  let sum = 0;
  points.forEach((p, index) => {
    const q = points[(index + 1) % points.length]!;
    sum += p.x * q.z - q.x * p.z;
  });
  return Math.abs(sum) / 2;
}

/** Where the camera hears the aircraft from: how far, and how fast they close (the Doppler; ~0 in the chase camera). */
const heardFrom = { x: 0, d: 0 };
function heard(dt: number): { closing: number; distance: number } {
  const p = aircraft.position;
  const c = camera.position;
  const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
  // Smoothed: the camera's own jitter must not wobble the pitch.
  const now = heardFrom.d > 0 && dt > 0 ? (heardFrom.d - d) / dt : 0;
  heardFrom.x += (now - heardFrom.x) * Math.min(1, dt * 4);
  const closing = heardFrom.x;
  heardFrom.d = d;
  return { closing: Math.max(-150, Math.min(150, closing)), distance: d };
}

/** The day's end in money: what the co-op still owed is paid in, then the day in short. */
function closeBooks(): string[] {
  const paid = collect(ledger, day.number);
  const summary = daySummary(ledger, day.number);
  return [
    ...(paid > 0 ? [L(`A COOPERATIVA DEPOSITOU ${reais(paid)}.`, `THE CO-OP DEPOSITED ${reais(paid)}.`)] : []),
    L(`GANHOU ${reais(summary.earned)} · GASTOU ${reais(summary.spent)}`, `EARNED ${reais(summary.earned)} · SPENT ${reais(summary.spent)}`),
    L(`NO BOLSO ${reais(ledger.cash)} · DEVE ${reais(ledger.debt)}`, `IN POCKET ${reais(ledger.cash)} · OWE ${reais(ledger.debt)}`),
  ];
}

/** The day's receipt (game/place-sheets.ts) over `scene`; put away, the next morning starts in the hangar. */
function endOfDayReceipt(books: string[], scene: 'hangar' | 'casa'): void {
  hangar.show(scene);
  hangar.dayReceipt(day.number, books, () => {
    nextDay();
    // The hangar's screens wait on the morning too: all paid before the season's last week, the end plays the
    // morning it comes, not only on a landing (found playing it through, 14/12).
    // The morning's news (the plate's boost, the parts) on a note in the hangar, once the screens are over:
    // a toast went under the hangar and the photo-novel and was never seen (QA 0.3.0).
    const inHangarNow = (): void => {
      hangar.show('hangar');
      if (morningNews.length) hangar.notice(L('BOM DIA', 'GOOD MORNING'), morningNews.splice(0));
    };
    const open = (): void => {
      if (!story('hangar', inHangarNow)) inHangarNow();
    };
    const morning = (): void => {
      if (!playMorning(open)) open();
    };
    if (!story('dia', morning)) morning();
  });
}

/**
 * The morning's frames, before the hangar: the season's marked day (the weather
 * thread fills that part when its art comes, world/weather.ts), then what the
 * rest of the week had (game/off-days.ts). Applies what they leave (Seu Ozias's
 * free fix). Empty when the morning is a plain one.
 */
function morningPanels(dayNumber: number): Panel[] {
  const panels: Panel[] = [];
  const today = seasonWeather(dayNumber, gameDate).at(-1)!;
  // The marked day (world/weather.ts): its picture, Dona Rosália saying it on the radio.
  if (today.special) panels.push({ scene: 'plain', art: today.special, who: 'rosalia', expression: 'microfone', lines: [...today.bulletin] });
  const date = gameDate(dayNumber);
  const event = offDayFor(
    { day: dayNumber, year: date.year, month: date.month, date: date.day, kind: today.kind, special: today.special, licence: campaign.licence, damages: aircraft.damage.length },
    campaign.offDays,
  );
  if (event) panels.push(...offDayMorning(event, dayNumber));
  return panels;
}

/** A day without flying told, and what it leaves. */
function offDayMorning(event: OffDay, dayNumber: number): Panel[] {
  const date = gameDate(dayNumber);
  campaign.offDays.push(offDayKey(event, seasonYear(date.year, date.month), dayNumber));
  let fixed: string | null = null;
  if (event === 'oficina' && aircraft.damage.length > 0) {
    // Seu Ozias takes the cheapest one, for nothing.
    const cheapest = repairBill(aircraft.damage).items.sort((a, b) => a.price - b.price)[0]!;
    aircraft.damage = aircraft.damage.filter((damage) => damage !== cheapest.name);
    fixed = DAMAGE_NAMES[cheapest.name as Damage] ?? cheapest.name;
  }
  return offDayPanels(event, PLAYER.first, fixed);
}

/** The morning's frames played, then `then`. False when there are none (call `then` yourself). */
function playMorning(then: () => void): boolean {
  const panels = morningPanels(day.number);
  if (panels.length === 0) return false;
  photoNovel.play(panels, then);
  return true;
}

/**
 * The plane of the day (game/fleet.ts): the one leaving keeps its stage, its
 * damage and its parts on; the one coming in brings its own.
 */
function flyPlane(index: number): string {
  const fleet = campaign.fleet;
  const target = fleet.planes[index];
  if (!target) return '';
  if (index === fleet.flying) return L('ESTE JÁ É O AVIÃO DE HOJE.', "THIS IS TODAY'S PLANE ALREADY.");
  if (!aircraft.reading.onGround || !inHangar) return L('SÓ DÁ PARA TROCAR NO HANGAR.', 'YOU CAN ONLY SWAP IN THE HANGAR.');
  const leaving = fleet.planes[fleet.flying]!;
  leaving.stage = conservation;
  leaving.damage = [...aircraft.damage];
  leaving.fitted = campaign.parts.owned.flatMap((one, n) => (one.fitted ? [n] : []));
  for (const one of campaign.parts.owned) one.fitted = false;
  for (const n of target.fitted) if (campaign.parts.owned[n]) campaign.parts.owned[n]!.fitted = true;
  aircraft.damage = [...target.damage] as Damage[];
  setConservation(target.stage);
  fleet.flying = index;
  campaign.model = target.model;
  return target.mine ? L('O SEU AVIÃO ENTROU NO HANGAR.', 'YOUR PLANE IS IN THE HANGAR.') : L('O SERIEMA DA AERO BRASA: A DULCE FICA COM 20% DOS CONTRATOS DE HOJE.', "AERO BRASA'S SERIEMA: DULCE KEEPS 20% OF TODAY'S CONTRACTS.");
}

/** The scrapyard's parts Seu Ozias has opened this visit (game/parts.ts): bought after, the defect is known. */
const scrapChecked = new Set<string>();

/** A new part off the shelves (on the aircraft at once), or a rare one ordered: the answer, in words. */
function buyPart(id: PartId): string {
  const part = partOf(id);
  if (part.lead && onOrder(campaign.parts, id)) return L('ESSA JÁ ESTÁ A CAMINHO.', 'THAT ONE IS ON ITS WAY.');
  if (ledger.cash < part.price) return L(`FALTA DINHEIRO: ${reais(part.price)}.`, `NOT ENOUGH MONEY: ${reais(part.price)}.`);
  spend(ledger, day.number, part.name, part.price);
  if (part.lead) {
    const placed = order(campaign.parts, id, day.number);
    return L(`PEDIDO FEITO. CHEGA DIA ${calendarDate(placed.arrives)}.`, `ORDERED. IT COMES ON ${calendarDate(placed.arrives)}.`);
  }
  buyNew(campaign.parts, id, day.number).plane = campaign.fleet.flying;
  return L(`O OZIAS MONTOU: ${part.name}.`, `OZIAS FITTED IT: ${part.name}.`);
}

/** What the morning brought, told on a note when the hangar opens (endOfDayReceipt). */
const morningNews: string[] = [];

/** The morning's parts: the orders come, a used part that lasted its season goes, one fails today. */
function partsMorning(): void {
  const news = morning(campaign.parts, day.number);
  morningNews.push(
    ...news.came.map((id) => L(`CHEGOU DE ÔNIBUS: ${partOf(id).name}`, `CAME ON THE BUS: ${partOf(id).name}`)),
    ...news.broke.map((id) => L(`PEÇA USADA ACABOU: ${partOf(id).name}`, `USED PART WORN OUT: ${partOf(id).name}`)),
    ...failingToday(campaign.parts, day.number).map((name) => L(`PEÇA USADA FALHOU HOJE: ${name}`, `USED PART FAILED TODAY: ${name}`)),
    // The second season's first morning: the Anu's tarp comes off (game/fleet.ts, parkedOf).
    ...(day.number === seasonStart(2) ? [L('O BILÉ: O ANU 150 ESTÁ À VENDA, NA PISTA', 'BILÉ: THE ANU 150 IS FOR SALE, ON THE STRIP')] : []),
    // The side missions on the bar's board today (game/missions.ts).
    ...missionsOn(day.number).map((offer) => L(`RECADO NO BAR: ${offer.title}`, `NOTE AT THE BAR: ${offer.title}`)),
  );
  // The name in town (game/reputation.ts): the better farms phone once it is known.
  if (campaign.licence && !freeMode) {
    const called = campaign.milestones.filter((key) => key.endsWith('-ligou')).map((key) => key.slice(0, -'-ligou'.length));
    for (const farm of farmsCalling(campaign.name, seasonOf(day.number).season, called)) {
      campaign.milestones.push(`${farm}-ligou`);
      morningNews.push(
        farm === 'takeda'
          ? L('ROSÁLIA: O SEU TAKEDA LIGOU. A COLÔNIA DO TOMATE QUER SERVIÇO FINO, PERTO DA HORTA.', 'ROSÁLIA: SEU TAKEDA CALLED. THE TOMATO COLÔNIA WANTS FINE WORK, BY THE HORTA.')
          : L('ROSÁLIA: OS MOURA LIGARAM. SANTA CLARA É LONGE, NO CHAPADÃO: TEM PISTA LÁ, CURTINHA.', 'ROSÁLIA: THE MOURAS CALLED. SANTA CLARA IS FAR, ON THE CHAPADA: IT HAS A STRIP, A SHORT ONE.'),
      );
    }
  }
}

/** The side mission taken today (game/missions.ts): the parcel's deadline, the fire. Not kept in the save: a day's job. */
let mission: { kind: MissionKind; pay: number; deadline: number; fire: Fire | null; shot: boolean[] } | null = null;
const fireView = new FireView(terrainHeightAt);
scene.add(fireView.group);
const missionMarks = new MissionMarksView();
scene.add(missionMarks.group);
/** Dona Dulce's new Seriema (fleet.ts, dulcePlane): in act 2, up with her by day, else on the strip. */
const dulceInAir = new DulcePlane();
let dulceSaid = 0;
scene.add(dulceInAir.group);
const dulceToday = () => (freeMode ? 'lona' : dulcePlane(seasonOf(day.number).season, campaign.seen, day.minutes));
const parkedToday = () => parkedOf(seasonOf(day.number).season, campaign.fleet, dulceToday());
/** The fire's grid: the pasture south of the capão east of the river, 320 × 300 m, running north to the trees. */
const FIRE_AT = km(1.33, 0.0);

function acceptMission(kind: MissionKind): string {
  const offer = missionsOn(day.number).find((one) => one.kind === kind);
  if (!offer) return '';
  if (mission) return L('JÁ TEM UM RECADO NA MÃO HOJE.', 'YOU HAVE A JOB IN HAND TODAY.');
  if (campaign.milestones.includes(`missao-${kind}-${day.number}`)) return L('ESSE JÁ FOI FEITO HOJE.', 'THAT ONE IS DONE TODAY.');
  mission = { kind, pay: offer.pay, deadline: day.minutes + REMEDIO_MINUTES, fire: kind === 'queimada' ? newFire(FIRE_AT.x, FIRE_AT.z, 16, 15) : null, shot: [false, false, false] };
  if (kind === 'remedio') return L(`PACOTE A BORDO. POUSE NO CHAPADÃO ATÉ AS ${clockOf(mission.deadline)}.`, `PARCEL ON BOARD. LAND AT THE CHAPADÃO BY ${clockOf(mission.deadline)}.`);
  if (kind === 'gado') return L(`O GADO ESTÁ ${gadoSpotFor(day.number).where}. VOE BAIXO ATÉ ACHAR.`, `THE CATTLE ARE ${gadoSpotFor(day.number).where}. FLY LOW TILL YOU FIND THEM.`);
  if (kind === 'foto') return L(`A CÂMERA ESTÁ NO BANCO. AS CRUZES BRANCAS ESTÃO NA ${fotoFarmFor(day.number).farm.toUpperCase()}.`, `THE CAMERA IS ON THE SEAT. THE WHITE CROSSES ARE AT ${fotoFarmFor(day.number).farm.toUpperCase()}.`);
  if (kind === 'enchente') return L('O SACO DE MANTIMENTO ESTÁ NO HOPPER. ABRA A BARRA BAIXO, EM CIMA DO TELHADO.', 'THE FOOD SACK IS IN THE HOPPER. OPEN THE BOOM LOW, RIGHT OVER THE ROOF.');
  return L('O FOGO JÁ CORRE. ENCHA DE ÁGUA E VOE PARA LESTE DO RIO.', 'THE FIRE IS RUNNING. FILL UP WITH WATER AND FLY EAST OF THE RIVER.');
}

/** What the clipboard's board says of the mission in hand. */
function missionInHand(): string | null {
  if (!mission) return null;
  if (mission.kind === 'remedio') return L(`O PACOTE: POUSAR NO CHAPADÃO ATÉ AS ${clockOf(mission.deadline)}`, `THE PARCEL: LAND AT THE CHAPADÃO BY ${clockOf(mission.deadline)}`);
  if (mission.kind === 'queimada') return L(`A QUEIMADA: ${burningCount(mission.fire!)} FOCOS ACESOS`, `THE FIRE: ${burningCount(mission.fire!)} PATCHES BURNING`);
  if (mission.kind === 'gado') return L(`O GADO: ${gadoSpotFor(day.number).where}`, `THE CATTLE: ${gadoSpotFor(day.number).where}`);
  if (mission.kind === 'foto') return L(`AS FOTOS: ${mission.shot.filter(Boolean).length} DE 3, NA ${fotoFarmFor(day.number).farm.toUpperCase()}`, `THE PHOTOS: ${mission.shot.filter(Boolean).length} OF 3, AT ${fotoFarmFor(day.number).farm.toUpperCase()}`);
  return L('A ENCHENTE: O SACO NO TELHADO, NA BEIRA DO RIO', 'THE FLOOD: THE SACK ON THE ROOF, BY THE RIVER');
}

const clockOf = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

/** A mission done or lost: the pay owed by whoever asked (the co-op pays it in), the line said. */
function endMission(done: boolean, line: string): void {
  if (!mission) return;
  if (!freeMode) campaign.name = afterMission(campaign.name, done);
  if (done) {
    owe(ledger, line, mission.pay);
    campaign.milestones.push(`missao-${mission.kind}-${day.number}`);
    cockpit.toast(L(`${line}: ${reais(mission.pay)}`, `${line}: ${reais(mission.pay)}`), 6);
  } else cockpit.toast(line, 6);
  mission = null;
}

/** Each frame in the air or on the ground: the parcel's landing, the fire and the water on it. */
function updateMission(dt: number): void {
  const fire = mission?.fire ?? null;
  fireView.update(fire, dt);
  missionMarks.set(
    !mission
      ? null
      : mission.kind === 'gado'
        ? { kind: 'gado', herd: gadoSpotFor(day.number) }
        : mission.kind === 'foto'
          ? { kind: 'foto', marks: fotoFarmFor(day.number).marks, shot: mission.shot }
          : mission.kind === 'enchente'
            ? { kind: 'enchente', fed: false }
            : null,
  );
  paperMap.setMarks(
    !mission
      ? []
      : mission.kind === 'gado'
        ? [{ ...gadoSpotFor(day.number), label: L('GADO', 'CATTLE') }]
        : mission.kind === 'foto'
          ? fotoFarmFor(day.number).marks.map((mark, index) => ({ x: mark.x, z: mark.z, label: mission!.shot[index] ? 'OK' : L('FOTO', 'PHOTO') }))
          : mission.kind === 'enchente'
            ? [{ x: ENCHENTE_AT.x, z: ENCHENTE_AT.z, label: L('ENCHENTE', 'FLOOD') }]
            : mission.kind === 'queimada'
              ? [{ x: FIRE_AT.x - 160, z: FIRE_AT.z + 40, label: L('FOGO', 'FIRE') }]
              : [{ x: STRIPS[1]!.to.x, z: STRIPS[1]!.to.z + 20, label: L('REMÉDIO', 'MEDICINE') }],
  );
  if (!mission) return;
  if (mission.kind === 'gado' || mission.kind === 'foto' || mission.kind === 'enchente') {
    if (inHangar || aircraft.reading.onGround) return;
    const p = aircraft.position;
    const height = p.y - terrainHeightAt(p.x, p.z);
    if (mission.kind === 'gado' && herdFound(day.number, p.x, p.z, height)) endMission(true, L('GADO ACHADO: O PEÃO JÁ VAI BUSCAR', 'CATTLE FOUND: THE HAND IS RIDING OUT'));
    else if (mission.kind === 'foto') {
      const marks = fotoFarmFor(day.number).marks;
      marks.forEach((mark, index) => {
        if (!mission || mission.shot[index] || !photoTaken(mark, p.x, p.z, height, aircraft.reading.bank)) return;
        mission.shot[index] = true;
        cockpit.toast(L(`CLIQUE! FOTO ${mission.shot.filter(Boolean).length} DE 3`, `CLICK! PHOTO ${mission.shot.filter(Boolean).length} OF 3`), 3);
      });
      if (mission?.shot.every(Boolean)) endMission(true, L('AS FOTOS DA FAZENDA', "THE FARM'S PHOTOS"));
    } else if (mission.kind === 'enchente' && boomOpen() && dropHits(p.x, p.z, height)) {
      missionMarks.set({ kind: 'enchente', fed: true });
      endMission(true, L('MANTIMENTO ENTREGUE NO TELHADO', 'FOOD DELIVERED ON THE ROOF'));
    }
    return;
  }
  if (mission.kind === 'remedio') {
    const chapadao = STRIPS[1]!;
    const { distance } = segmentDistance(aircraft.position.x, aircraft.position.z, chapadao.from, chapadao.to);
    if (aircraft.reading.onGround && aircraft.reading.speed < 2 && distance < chapadao.half) endMission(true, L('REMÉDIO ENTREGUE', 'MEDICINE DELIVERED'));
    else if (day.minutes > mission.deadline) endMission(false, L('O REMÉDIO CHEGOU TARDE: FOI DE CAMINHONETE', 'THE MEDICINE WAS LATE: IT WENT BY TRUCK'));
    return;
  }
  if (!fire) return;
  // The fire waits while he is in town or in the hangar: it runs from the door on (QA 0.5, A2).
  if (inHangar) return;
  stepFire(fire, dt);
  if (boomOpen() && sprayTank > 0 && !aircraft.reading.onGround) wet(fire, sprayEffects.landing.x, sprayEffects.landing.z, Math.max(4, sprayEffects.swath.half));
  if (fire.out) endMission(true, L('QUEIMADA APAGADA', 'FIRE PUT OUT'));
  else if (fire.lost) endMission(false, L('O FOGO CHEGOU NO CAPÃO', 'THE FIRE REACHED THE WOODS'));
}

function nextDay(): void {
  // The night's fuel top-up is paid too.
  if (fuel < 1) spend(ledger, day.number, L('COMBUSTÍVEL', 'FUEL'), (1 - fuel) * ECONOMY.fuelTank);
  // Last night's dinner (game/meals.ts): the morning starts earlier, later, or as always.
  const boost = turnNight(campaign, day.number);
  day.number += 1;
  day.minutes = morningStart(DAY_START, boost);
  cockpit.hush();
  morningNews.length = 0;
  mission = null;
  if (boost) morningNews.push(`${BOOSTS[boost].name}: ${BOOSTS[boost].effect}`);
  // The parts (game/parts.ts): what the bus brought, what lasted its season, what fails today.
  partsMorning();
  warned.late = false;
  warned.end = false;
  warned.smoke = false;
  cabinSmoke.enabled = false;
  forcedToday = null;
  workDone = false;
  parkAtBase();
  sprayTank = 1;
  fuel = 1;
  // The ground sprayed yesterday dries: only the contract still under way keeps its marks (as a save does).
  const box = contractCut();
  const kept = cutCoverage(spray.doses, GRID_SIZE, box.ix0, box.iz0, box.w, box.h);
  spray.restore((visit) => pasteCoverage(kept, GRID_SIZE, visit), { inside: spray.insideCells, outside: spray.outsideCells, sensitive: spray.sensitiveCells });
  sprayEffects.clear();
  // An order left half done when its farm stopped asking for it: the name in town drops (game/reputation.ts).
  if (!testing && !freeMode && campaign.licence && contractIndex !== TEST_CONTRACT && !campaign.done.includes(contractIndex) && halfDone(spray.coverage) && !openOrder(contractIndex)) {
    campaign.name = afterAbandoned(campaign.name);
    morningNews.push(L(`O.S. LARGADA PELA METADE: ${CONTRACTS[contractIndex]!.name.toUpperCase()}. A PRAÇA COMENTA.`, `ORDER LEFT HALF DONE: ${CONTRACTS[contractIndex]!.name.toUpperCase()}. THE TOWN TALKS.`));
  }
  startDay();
  // Each morning the game saves itself: closing the window loses at most a day (not in the free mode).
  if (!freeMode) writeAuto(storage, dayState());
}

const hangar = new Hangar({
  stage: () => conservation,
  damage: () => aircraft.damage.map((damage) => DAMAGE_NAMES[damage]),
  tankSeconds: () => Math.round(defectsOf(conservation).tankSeconds * tuning.capacity * modelOf(campaign.model).tank),
  day: () => ({ number: day.number, clock: clockText(), end: clockText(DAY_END + dayShift()) }),
  tanks: () => ({ calda: sprayTank, fuel }),
  fill: () => {
    if (fuel < 1) spend(ledger, day.number, L('COMBUSTÍVEL', 'FUEL'), (1 - fuel) * ECONOMY.fuelTank);
    sprayTank = 1;
    fuel = 1;
  },
  money: () => ({ cash: ledger.cash, debt: ledger.debt, tab: ledger.tab, owed: ledger.owed.reduce((sum, item) => sum + item.value, 0) }),
  repairs: () => repairBill(aircraft.damage).items.map((item) => ({ name: DAMAGE_NAMES[item.name as Damage] ?? item.name, price: item.price })),
  overhaul: () => nextOverhaul(conservation),
  letters: () => lettersFound(storyFacts()).map((letter) => ({ n: letter.n, read: campaign.letters.includes(letter.n), name: letter.name })),
  readLetter: (n) => {
    const letter = LETTERS.find((item) => item.n === n);
    if (!letter) return;
    if (!campaign.letters.includes(n)) campaign.letters.push(n);
    photoNovel.play([{ scene: 'paper', lines: letter.lines, sheet: { art: letter.art, area: letter.area } }], () => hangar.show('hangar'));
  },
  payDebt: (value) => {
    const paid = payDebt(ledger, day.number, value);
    // The debt paid with the aircraft as new: the MVP's end.
    if (paid > 0) queueMicrotask(() => story('hangar', () => hangar.show('hangar')));
    return paid;
  },
  chapter: () => {
    const chapter = chapterOf(storyFacts());
    return { n: chapter.n, title: chapter.title, goal: chapter.n <= 4 && storyDone(storyFacts()) && !seasonOf(day.number).offSeason ? (day.number < END_DAY && !campaign.seen.includes(10) ? L('TUDO PAGO. MAS O OZIAS ANDA CALADO...', 'ALL PAID. BUT OZIAS HAS GONE QUIET...') : L('JOGO LIVRE: A SAFRA CONTINUA', 'FREE PLAY: THE HARVEST GOES ON')) : goalOf(storyFacts()) };
  },
  doOverhaul: () => {
    const next = nextOverhaul(conservation);
    if (!next) return L('O SERIEMA JÁ ESTÁ ZERO.', 'THE SERIEMA IS ALREADY LIKE NEW.');
    if (!payOverhaul(ledger, day.number, conservation)) return L(`FALTA DINHEIRO: ${reais(next.price)}, À VISTA.`, `NOT ENOUGH MONEY: ${reais(next.price)}, CASH.`);
    setConservation(next.stage);
    // A new stage may open a chapter (the rival at stage 1, the end at 3 with the debt paid).
    queueMicrotask(() => story('hangar', () => hangar.show('hangar')));
    return L(`${next.name}: ESTÁGIO ${next.stage}.`, `${next.name}: STAGE ${next.stage}.`);
  },
  entered: (scene) => {
    if (scene === 'pecas') story('ferro-velho', () => hangar.show('pecas'));
  },
  repair: () => {
    const bill = repairBill(aircraft.damage);
    if (bill.total === 0) return L('NADA PARA CONSERTAR.', 'NOTHING TO REPAIR.');
    const short = spend(ledger, day.number, L('CONSERTOS NA OFICINA', 'WORKSHOP REPAIRS'), bill.total);
    aircraft.damage = [];
    return short > 0 ? L(`CONSERTADO. DONA DULCE ADIANTOU ${reais(short)}.`, `REPAIRED. DONA DULCE ADVANCED ${reais(short)}.`) : L(`CONSERTADO POR ${reais(bill.total)}.`, `REPAIRED FOR ${reais(bill.total)}.`);
  },
  collect: () => collect(ledger, day.number),
  parts: () => ({ state: campaign.parts, day: day.number, shop: shopOpen(campaign.seen, seasonOf(day.number).season), scrap: scrapOpen(campaign.seen), offers: scrapOffers(campaign.parts, day.number), checked: [...scrapChecked] }),
  buyPart: (id) => buyPart(id),
  parked: () => parkedToday(),
  missions: () => ({ offers: missionsOn(day.number).filter((one) => !campaign.milestones.includes(`missao-${one.kind}-${day.number}`)), active: missionInHand() }),
  acceptMission: (kind) => acceptMission(kind as MissionKind),
  model: () => campaign.model,
  flyPlane: (index) => flyPlane(index),
  buyPlane: (model) => {
    const id = readModel(model);
    const { price } = priceWithTrade(campaign.fleet, id);
    // The Tuiuiú is financed by the co-op (screen 21): 20% down, the rest on the account book.
    const down = id === 'tuiuiu' ? Math.round(price * 0.2) : price;
    if (ledger.cash < down) return L(`FALTA DINHEIRO: ${reais(down)}.`, `NOT ENOUGH MONEY: ${reais(down)}.`);
    spend(ledger, day.number, modelOf(id).name, down);
    if (down < price) ledger.debt += price - down;
    const index = buyFleetPlane(campaign.fleet, id);
    const bought = `${id}-comprado`;
    if (!campaign.milestones.includes(bought)) campaign.milestones.push(bought);
    flyPlane(index);
    // The morning a crash puts back holds the plane bought (QA 0.5, M5: a crash gave the money back and took the plane).
    startDay();
    return L('É SEU. JÁ ESTÁ NO HANGAR, PRONTO PARA VOAR.', "IT'S YOURS. IT'S IN THE HANGAR, READY TO FLY.");
  },
  fitPart: (index, on) => {
    if (!on) return unfit(campaign.parts, index);
    // The big hopper stays in the plane it was built into (campanha-longa, 5).
    const part = campaign.parts.owned[index];
    if (part?.id === 'tanque-grande') {
      if (part.plane !== undefined && part.plane !== campaign.fleet.flying) return L('O TANQUE GRANDE FICOU NO OUTRO AVIÃO.', 'THE BIG HOPPER STAYS IN THE OTHER PLANE.');
      part.plane = campaign.fleet.flying;
    }
    fit(campaign.parts, index, day.number);
  },
  checkScrap: (key) => {
    if (ledger.cash < CHECK_PRICE) return L(`FALTA DINHEIRO: ${reais(CHECK_PRICE)}.`, `NOT ENOUGH MONEY: ${reais(CHECK_PRICE)}.`);
    spend(ledger, day.number, L('O OZIAS OLHOU UMA PEÇA', 'OZIAS CHECKED A PART'), CHECK_PRICE);
    scrapChecked.add(key);
    return L('O OZIAS ABRIU E FECHOU. AGORA VOCÊ SABE.', 'OZIAS OPENED IT UP. NOW YOU KNOW.');
  },
  buyScrap: (key) => {
    const offer = scrapOffers(campaign.parts, day.number).find((one) => one.key === key);
    if (!offer) return L('ESSA JÁ FOI.', 'THAT ONE IS GONE.');
    if (ledger.cash < offer.price) return L(`FALTA DINHEIRO: ${reais(offer.price)}.`, `NOT ENOUGH MONEY: ${reais(offer.price)}.`);
    spend(ledger, day.number, L(`${partOf(offer.id).name} USADA`, `USED ${partOf(offer.id).name}`), offer.price);
    buyUsed(campaign.parts, offer, day.number, scrapChecked.has(key)).plane = campaign.fleet.flying;
    return L(`O OZIAS MONTOU: ${partOf(offer.id).name}.`, `OZIAS FITTED IT: ${partOf(offer.id).name}.`);
  },
  eat: (kind = 'simples') => {
    // The plain plate fills him up; the plate of the day (game/meals.ts) leaves tomorrow's boost.
    if (kind === 'do-dia') onTab(ledger, day.number, L(`PF DO DIA: ${plateOf(day.number).name}`, `PLATE OF THE DAY: ${plateOf(day.number).name}`), ECONOMY.dinnerSpecial);
    else onTab(ledger, day.number, L('PRATO FEITO', 'PLAIN PLATE'), ECONOMY.dinner);
    if (campaign.ate !== 'do-dia') campaign.ate = kind;
    return ledger.tab;
  },
  ate: () => campaign.ate !== 'nada',
  // The bar's orelhão (act 2): who has called, and what they ask for this month.
  phone: () => {
    if (!farmOpen('boaesperanca', campaign.seen)) return [L('NINGUÉM LIGOU AINDA.', 'NOBODY HAS CALLED YET.'), L('A ROSÁLIA AVISA QUANDO TOCAR.', 'ROSÁLIA WILL SAY WHEN IT RINGS.')];
    const service = serviceFor(BOA_ESPERANCA, gameDate(day.number).month);
    return [L('SEU ARLINDO, DA BOA ESPERANÇA:', 'SEU ARLINDO, FROM BOA ESPERANÇA:'), ...(service
      ? [L(`QUER ${service.product}.`, `WANTS ${service.product}.`), L('O PEDIDO ESTÁ NO QUADRO DO HANGAR.', "THE ORDER IS ON THE HANGAR'S BOARD.")]
      : [L('ESTE MÊS NÃO TEM SERVIÇO.', 'NO JOB THIS MONTH.'), L('ELE LIGA QUANDO PRECISAR.', "HE'LL CALL WHEN HE NEEDS YOU.")])];
  },
  plate: () => {
    const boost = BOOSTS[plateOf(day.number).boost];
    return { name: plateOf(day.number).name, boost: boost.name, effect: boost.effect };
  },
  payTab: () => payTab(ledger, day.number),
  click: () => audio?.click(),
  paper: (kind) => audio?.paper(kind),
  // The orders the season has on the board (game/season-orders.ts), and the one being flown.
  board: () =>
    CONTRACTS.slice(0, BOARD_CONTRACTS).flatMap((contract, index) => {
      if (index !== contractIndex && !openOrder(index)) return [];
      const fields = CONTRACT_FIELDS.filter((field) => contract.fields.includes(fieldKey(field)));
      const { crop } = cropOf(fields[0]?.kind ?? 0);
      const { product, rate } = serviceOf(index);
      const hectares = fields.reduce((sum, field) => sum + areaOf(field.points), 0) / 10000;
      return [{ number: index + 1, farm: contract.name.toLocaleUpperCase('pt-BR'), crop, product, rate, cash: cashShare(index), hectares, current: index === contractIndex, done: campaign.done.includes(index) }];
    }),
  statement: () => ledger.entries,
  signer: () => PLAYER.name,
  contracts: (index?: number) => {
    // A paper picked off the board: that order is the one flown (not during the test, not one done).
    if (index !== undefined && index !== contractIndex && campaign.mission !== 'teste' && !campaign.done.includes(index)) {
      setContract(index);
      startDay();
    }
    toggleClipboard(true, 'os');
  },
  save: () => toggleClipboard(true, 'salvar'),
  fly: function flyOut(): void {
    if (story('voar', () => flyOut())) return;
    inHangar = false;
    hangarArmed = false;
    parkAtBase();
    // Out of the hangar the engine is off: the walk-round first (C looks at her, L the lights), then the key (owner, 13/12).
    aircraft.engineOn = false;
    lookedAround = false;
    cockpit.toast(L('NA CABECEIRA: {k:look} OLHA O AVIÃO, {k:ignition} LIGA O MOTOR', 'ON THE STRIP: {k:look} LOOK AROUND, {k:ignition} STARTS THE ENGINE'), 6);
    // The click that took him out is the gesture the lock wants: the mouse flies at once (owner, 13/12).
    grabMouse();
  },
  clipboard: () => toggleClipboard(true, 'salvar'),
  sleep: function sleepAtHome(hungry = false): void {
    if (hungry) campaign.hungry = true;
    if (story('dormir-casa', () => sleepAtHome(hungry))) return;
    const books = closeBooks();
    const night = campaign.ate === 'nada' ? L(`O ${PLAYER.first} VAI DORMIR COM FOME.`, `${PLAYER.first} GOES TO BED HUNGRY.`) : L(`O ${PLAYER.first} JANTA E VAI DORMIR.`, `${PLAYER.first} HAS DINNER AND GOES TO BED.`);
    photoNovel.play(
      [{ scene: 'sunset', art: 'fim-dia-casa', lines: [L(`FIM DO DIA ${day.number}.`, `END OF DAY ${day.number}.`), ...(forcedToday ? [forcedToday] : []), night] }],
      () => endOfDayReceipt(books, 'casa'),
    );
  },
  forecast: () => {
    const [today, tomorrow] = seasonWeather(day.number + 1, gameDate).slice(-2);
    const read = (w: Weather) => ({ low: w.low, high: w.high, humidity: w.noonHumidity });
    return { today: forecastLines(today!), tomorrow: forecastLines(tomorrow!), date: calendarDate(day.number + 1).slice(0, 5), read: { today: read(today!), tomorrow: read(tomorrow!) } };
  },
  toggleMusic: () => toggleRadinho(),
  radioLine: () =>
    day.minutes - dayShift() >= DAY_LATE
      ? { who: 'dulce', expression: 'alegre', lines: [L(`JÁ TÁ TARDE, ${PLAYER.first}. A PARCELA`, `IT'S LATE, ${PLAYER.first}. THE INSTALLMENT`), L('ESPERA. AMANHÃ A GENTE CONTINUA.', 'CAN WAIT. WE GO ON TOMORROW.')] }
      : day.number > 1
        ? { who: 'rosalia', lines: [...seasonWeather(day.number, gameDate).at(-1)!.bulletin] }
        : { who: 'rosalia', lines: [L('BOM DIA! O KAMINSKI LIGOU,', 'MORNING! KAMINSKI CALLED,'), L('A SOJA DELE TÁ ESPERANDO.', 'HIS SOY IS WAITING.')] },
});

/** The tests fly with crashes that do not put the day back. */
let testing = false;

/** On its wheels by the truck on Aero Brasa, pointing down the strip. */
function parkAtBase(): void {
  const truck = TRUCKS[0]!;
  aircraft.park(truck.stand.x, truck.stand.z, truck.heading);
  aircraft.level();
  aircraft.aim.yaw = truck.heading;
  targetSpeed = speeds.min;
}

function dayState(): SaveState {
  const box = contractCut();
  const truck = TRUCKS[0]!;
  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    conservation,
    contract: contractIndex,
    mission: campaign.mission,
    coverage: cutCoverage(spray.doses, GRID_SIZE, box.ix0, box.iz0, box.w, box.h),
    counts: { inside: spray.insideCells, outside: spray.outsideCells, sensitive: spray.sensitiveCells },
    aircraft: { x: truck.stand.x, y: 0, z: truck.stand.z, heading: truck.heading, onGround: true, speed: 0 },
    tanks: { fuel: 1, calda: 1 },
    money: ledger.cash,
    debt: ledger.debt,
    ledger,
    campaign,
    food: null,
    thumbnail: '',
    damage: [...aircraft.damage],
    day: { number: day.number, minutes: DAY_START },
  };
}

function startDay(): void {
  try {
    // The hour too: a crash after a contract done puts back that moment, not the morning.
    storage?.setItem(DAY_KEY, JSON.stringify({ ...dayState(), day: { number: day.number, minutes: day.minutes } }));
  } catch {
    // No storage: a crash then just puts the aircraft back on the strip.
  }
}

/** The morning put back, after a dark screen with `text`. */
function resetDay(text: string, art?: string): void {
  darkScreen(text, art);
  let state: SaveState | null = null;
  try {
    state = JSON.parse(storage?.getItem(DAY_KEY) ?? 'null') as SaveState | null;
  } catch {
    state = null;
  }
  // A save that does not load is no reason to stay under the black: the aircraft goes back to the strip.
  try {
    if (isSave(state)) applyState(state);
  } catch (error) {
    console.warn('the morning save did not load: back on the strip', error);
  }
  parkAtBase();
  fuel = 1;
  sprayTank = 1;
  // A crash in the test flight: the guided flight starts over from the strip.
  if (campaign.mission === 'teste' && !campaign.passed) {
    tutorial.reset();
    tutorialSaid = null;
  }
}

function toggleElastic(): void {
  clipboardTiedElastic = false;
  if (aircraft.elastic) {
    aircraft.releaseElastic();
    updatePrompt();
    return;
  }
  if (!aircraft.engageElastic(ELASTIC_FLOOR)) {
    cockpit.refuseElastic();
    return;
  }
  // The mouse is free while the elastic holds the stick: the panel is clickable.
  releaseMouse();
  cockpit.toast(L('ELÁSTICO NO MANCHE · CLIQUE NA VISTA PARA PILOTAR', 'BUNGEE ON THE STICK · CLICK THE VIEW TO FLY'), 3.5);
  updatePrompt();
}

// The pass card: what the treatment earned.
const card = document.createElement('div');
card.style.cssText =
  'position:fixed;inset:0;display:none;place-items:center;background:rgb(16 22 26 / 78%);color:#e9e3d2;' +
  'font:13px/1.7 ui-monospace,Consolas,monospace;z-index:10;text-align:center;';
document.body.appendChild(card);
let cardOpen = false;

function showResult(): void {
  const coverage = spray.coverage;
  const overlap = spray.overlap;
  const hectares = spray.hectares;
  const { quality, payment: paid } = contractPay(spray.contractHectares, coverage, overlapCounted(overlap, campaign.boost), spray.sensitiveCells, serviceNow().rate);
  const payment = paymentWith(paid, campaign.boost);
  card.innerHTML = `<div style="border:1px solid rgb(233 227 210 / 22%);border-radius:6px;padding:22px 34px;background:rgb(16 22 26 / 92%)">
    <div style="letter-spacing:.18em;color:#d9a441;margin-bottom:12px">PASSAGEM ENCERRADA</div>
    <div style="min-width:280px;text-align:left;display:inline-block">
      <div>área tratada ......... ${hectares.toFixed(1)} ha</div>
      <div>talhão coberto ....... ${(coverage * 100).toFixed(0)} %</div>
      <div>sobreposição ......... ${(overlap * 100).toFixed(0)} %</div>
      <div style="color:${spray.sensitiveCells > 0 ? '#e0705a' : '#7fc46a'}">áreas sensíveis ...... ${spray.sensitiveCells} célula(s)</div>
      <div>vento ................ ${(windSpeed * 3.6).toFixed(0)} km/h de ${windLabel()}</div>
      <div style="margin-top:10px;color:#7fc46a">qualidade ............ ${(quality * 100).toFixed(0)} %</div>
      <div style="color:#d9a441;font-size:20px;margin-top:6px">R$ ${payment.toLocaleString('pt-BR')}</div>
    </div>
    <div style="margin-top:16px;color:#8c9aa3">Enter para nova passagem</div>
  </div>`;
  card.style.display = 'grid';
  cardOpen = true;
}

function closeResult(): void {
  card.style.display = 'none';
  cardOpen = false;
  spray.reset();
  sprayEffects.clear();
  hasLastLanding = false;
  airborneCount = 0;
  sprayTank = 1;
}

/**
 * The service area: the square the work is in, ±3.6 km. Past it a warning
 * counts down; back inside, it goes away. When it runs out the aircraft is
 * given up for lost: the screen goes dark and it starts again on Aero Brasa,
 * as after a crash. The world goes on past it (the chapada, the serra) but
 * nothing is generated for it.
 */
const FLIGHT_HALF = 3600;
const LOST_AFTER = 30;
const LOST_DARK = 2.6;
/** The dark screen with an event's picture over the words stays longer, to be seen. */
const LOST_PICTURE = 5;
const boundary = { outside: false, left: LOST_AFTER, lostAt: -Infinity, losses: 0, darkFor: LOST_DARK };
const boundaryWarning = document.createElement('div');
boundaryWarning.style.cssText =
  'position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);display:none;padding:18px 34px;text-align:center;' +
  'background:#1e1814;color:#ffd23f;border:3px solid #b03a28;box-shadow:6px 6px 0 rgb(0 0 0 / 55%);' +
  'font:bold 28px/1.35 ui-monospace,Consolas,monospace;letter-spacing:.08em;pointer-events:none;z-index:8;';
document.body.appendChild(boundaryWarning);
const lostScreen = document.createElement('div');
lostScreen.style.cssText =
  'position:fixed;inset:0;display:grid;place-items:center;background:#000;color:#f0e2be;opacity:0;' +
  'font:bold 30px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.06em;pointer-events:none;z-index:9;transition:opacity .6s;';
lostScreen.textContent = L('O avião foi dado como perdido', 'The plane was given up as lost');
document.body.appendChild(lostScreen);
/** The dark screen now: `text`, under the event's picture `art` (public/hud/eventos/) when there is one. */
function darkScreen(text: string, art?: string): void {
  lostScreen.replaceChildren();
  if (art) {
    const picture = document.createElement('img');
    // Hidden until it loads: an empty frame never shows before the picture (owner, 16/12).
    picture.onload = () => (picture.style.visibility = 'visible');
    picture.src = `hud/eventos/${art}.png`;
    picture.alt = '';
    // 118vh: the picture, its words and the CLIQUE PARA CONTINUAR under them all fit a 16:9 screen (at 150vh the words
    // ran into the hint).
    picture.style.cssText = 'display:block;width:min(86vw,118vh);aspect-ratio:624/330;image-rendering:pixelated;margin:0 auto 18px;box-shadow:0 0 0 4px #3a2618;visibility:hidden;';
    const words = document.createElement('div');
    words.textContent = text;
    const box = document.createElement('div');
    box.style.textAlign = 'center';
    box.append(picture, words);
    lostScreen.append(box);
  } else lostScreen.textContent = text;
  boundary.lostAt = wallClock();
  boundary.darkFor = art ? LOST_PICTURE : LOST_DARK;
  updateDark();
}
/** Seconds on the wall clock: the dark screens count on it (game/dark-screen.ts). */
const wallClock = (): number => performance.now() / 1000;
const darkNow = (): boolean => stillDark(wallClock(), boundary.lostAt, boundary.darkFor);
/** Every frame, whatever holds the game: the dark screen shows while its time lasts. */
function updateDark(): void {
  const opacity = darkNow() ? '1' : '0';
  if (lostScreen.style.opacity !== opacity) lostScreen.style.opacity = opacity;
  // After a moment, a word on how to go on.
  const hint = darkNow() && wallClock() - boundary.lostAt > 2 ? '1' : '0';
  if (darkHint.style.opacity !== hint) darkHint.style.opacity = hint;
}
const darkHint = document.createElement('div');
darkHint.textContent = L('CLIQUE PARA CONTINUAR', 'CLICK TO CONTINUE');
darkHint.style.cssText =
  'position:fixed;left:50%;bottom:6vh;transform:translateX(-50%);color:#f0e2be;opacity:0;pointer-events:none;z-index:9;' +
  'font:bold 16px/1 ui-monospace,Consolas,monospace;letter-spacing:.12em;transition:opacity .4s;';
document.body.appendChild(darkHint);
/** A click, Enter, Space or Esc on a dark screen lifts it (after a moment), and does nothing else. */
function skipDark(event: Event): boolean {
  if (!darkNow()) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (darkSkippable(wallClock(), boundary.lostAt, boundary.darkFor)) {
    boundary.darkFor = 0;
    updateDark();
  }
  return true;
}
window.addEventListener('pointerdown', (event) => void skipDark(event), true);
window.addEventListener(
  'keydown',
  (event) => {
    if ([' ', 'Enter', 'Escape'].includes(event.key)) skipDark(event);
  },
  true,
);
let warningShown = '';

function updateBoundary(dt: number): void {
  const p = aircraft.position;
  const outside = Math.max(Math.abs(p.x), Math.abs(p.z)) > FLIGHT_HALF;
  boundary.outside = outside;
  if (outside) boundary.left = Math.max(0, boundary.left - dt);
  else boundary.left = LOST_AFTER;
  if (outside && boundary.left === 0) {
    boundary.lostAt = wallClock();
    boundary.darkFor = LOST_DARK;
    boundary.losses += 1;
    boundary.left = LOST_AFTER;
    boundary.outside = false;
    aircraft.crash(L('PERDIDO', 'LOST'));
  }
  updateDark();
  const text = boundary.outside ? L(`VOLTE PARA A ÁREA DO SERVIÇO<br>${Math.ceil(boundary.left)}`, `BACK TO THE JOB AREA<br>${Math.ceil(boundary.left)}`) : '';
  if (text !== warningShown) {
    warningShown = text;
    boundaryWarning.innerHTML = text;
    boundaryWarning.style.display = text ? 'block' : 'none';
  }
}

const frustum = new THREE.Frustum();
const projection = new THREE.Matrix4();
/**
 * The contract flown: the keys 1 to 5 pick one (map-mvp.ts, CONTRACTS). The
 * score counts its talhões; the compass points at their middle.
 */
let contractIndex = 0;
const TARGET = { x: 0, z: 0 };
let contractDone = false;
/** Seu Arlindo's corn (act 2): on the board once he has phoned (game/story.ts, screen 13). */
const BOA_ESPERANCA = CONTRACTS.findIndex((contract) => contract.fields.includes('boaesperanca/milho'));
const SCHULTZ = CONTRACTS.findIndex((contract) => contract.fields.includes('schultz/soja'));
const VIDAL = CONTRACTS.findIndex((contract) => contract.fields.includes('vidal/soja'));
/** Act 3's farms: they phone when the name in town is known (game/reputation.ts). */
const TAKEDA = CONTRACTS.findIndex((contract) => contract.fields.includes('takeda/T1'));
const SANTA_CLARA = CONTRACTS.findIndex((contract) => contract.fields.includes('santaclara/A'));
/** The share of contract `index`'s pay that comes in money: Seu Arlindo pays 60%, the rest in kind (screen 14). */
function cashShare(index: number): number {
  return index === BOA_ESPERANCA ? 0.6 : 1;
}
/** Whether order `index` is on the board today: its farm asks for it this month, and the farm is open. */
function openOrder(index: number): boolean {
  if (index === BOA_ESPERANCA && !farmOpen('boaesperanca', campaign.seen)) return false;
  // Dona Ingrid's from screen 15, gone for the season after a poor job; Vidal's from his emergency (screen 19).
  if (index === SCHULTZ && (!farmOpen('schultz', campaign.seen) || campaign.milestones.includes(`ingrid-saiu-${seasonOf(day.number).season}`))) return false;
  if (index === VIDAL && (!farmOpen('vidal', campaign.seen) || campaign.milestones.includes('vidal-ajudado'))) return false;
  if (index === TAKEDA && !campaign.milestones.includes('takeda-ligou')) return false;
  if (index === SANTA_CLARA && !campaign.milestones.includes('santaclara-ligou')) return false;
  return onBoard(index, gameDate(day.number).month);
}
/** The contract flown done: back at the base, the next work order takes its place (game/campaign.ts). */
function advanceContract(): void {
  if (campaign.mission === 'teste' || !campaign.done.includes(contractIndex)) return;
  setContract(nextContract(campaign, BOARD_CONTRACTS, contractIndex, (index) => openOrder(index)));
}
/**
 * The service an order asks for this month (game/season-orders.ts). An order
 * flown past its months (signed the week before) keeps its crop's usual one.
 */
function serviceOf(index: number): { product: string; rate: number } {
  const contract = CONTRACTS[index]!;
  const field = CONTRACT_FIELDS.find((item) => contract.fields.includes(fieldKey(item)));
  return serviceFor(index, gameDate(day.number).month) ?? { product: cropOf(field?.kind ?? 0).product, rate: 1 };
}
const serviceNow = (): { product: string; rate: number } => serviceOf(contractIndex);
/** A new week: an order the season took off the board, not started, gives way to one on it. */
function seasonOrders(): void {
  if (campaign.mission === 'teste' || contractIndex === TEST_CONTRACT) return;
  if (openOrder(contractIndex) || spray.coverage > 0.05) {
    // The same order, this month's service on its paper.
    const contract = CONTRACTS[contractIndex]!;
    cockpit.setContract(contractIndex, contract.name, contract.fields, serviceNow().product);
    return;
  }
  setContract(nextContract(campaign, BOARD_CONTRACTS, contractIndex, (index) => openOrder(index)));
}

function setContract(index: number): void {
  contractDone = false;
  // The radio's line stays until another (13/12), but not into another order: the test's words were left on it.
  cockpit.hush();
  contractIndex = Math.max(0, Math.min(CONTRACTS.length - 1, index));
  const contract = CONTRACTS[contractIndex]!;
  const ids: number[] = [];
  let sx = 0;
  let sz = 0;
  let count = 0;
  CONTRACT_FIELDS.forEach((field, at) => {
    if (!contract.fields.includes(fieldKey(field))) return;
    ids.push(at + 1);
    for (const point of field.points) {
      sx += point.x;
      sz += point.z;
      count += 1;
    }
  });
  spray.contract = ids;
  TARGET.x = sx / Math.max(1, count);
  TARGET.z = sz / Math.max(1, count);
  cockpit.setContract(contractIndex, contract.name, contract.fields, serviceNow().product);
  if (paperMap.open) paperMap.toggle(contractIndex, true);
  if (clipboard.open) clipboard.draw();
}
setContract(0);

/**
 * The wind the product drifts on, m/s. It pushes the swath sideways as it
 * falls, the smoke and the mist with it. A moderate breeze from about the
 * north-east, 8 to 16 km/h, that turns and gusts slowly (minutes, not seconds).
 */
const WIND = { x: 0, z: 0 };
const WIND_FROM = 45;
let windFrom = WIND_FROM;
let windSpeed = 3.4;
/** The tests' wind, held where they put it. */
let windHold: { x: number; z: number } | null = null;
function updateWind(time: number): void {
  if (windHold) {
    WIND.x = windHold.x;
    WIND.z = windHold.z;
    return;
  }
  // The day's wind (world/weather.ts) turning and gusting about its mean.
  windFrom = weather.windFrom + 22 * Math.sin(time / 97) + 9 * Math.sin(time / 41 + 1.3);
  windSpeed = (3.4 + 0.8 * Math.sin(time / 63 + 2.1) + 0.3 * Math.sin(time / 23 + 0.4)) * weather.windScale;
  // From θ, clockwise from the north (+Z) toward the east (−X): it blows the other way.
  const radians = (windFrom * Math.PI) / 180;
  WIND.x = Math.sin(radians) * windSpeed;
  WIND.z = -Math.cos(radians) * windSpeed;
}
updateWind(0);

// The product leaving the boom, and the mist it leaves over the treated crop.
const CANOPY: Record<number, number> = { [FIELD_MATA]: 9, [FIELD_SCRUB]: 4, [FIELD_VEREDA]: 3 };
/**
 * The day passing (world/daylight.ts): the sun walks from the east to the north
 * and the west, the light warms and cools, the haze thickens in the morning and
 * thins at noon, and the spray's mist lasts less in the dry noon air. The pixel
 * look keeps the sun under 40° up, where its relief still reads.
 */
function applyDaylight(): void {
  const light = daylightAt(day.minutes, { declination: weather.declination, maxElevation: pixelLook ? 40 : 75 });
  sunDirection.set(light.sun.x, light.sun.y, light.sun.z);
  sun.position.copy(sunDirection).multiplyScalar(1000);
  sun.color.setHex(light.sunColour);
  sun.intensity = light.sunIntensity;
  fill.intensity = light.fill;
  const fog = scene.fog as THREE.FogExp2;
  fog.color.setHex(light.haze);
  fog.density = light.hazeDensity * weather.haze;
  // A queimada's smoke: the haze yellow-brown, the sun ruddy through it.
  if (weather.smoke > 0) {
    fog.color.lerp(SMOKE_HAZE, weather.smoke);
    sun.color.lerp(SMOKE_HAZE, 0.4 * weather.smoke);
  }
  (scene.background as THREE.Color).copy(fog.color);
  sky.setSun(sunDirection);
  sky.setColours({ horizon: light.haze, zenith: light.zenith, glow: light.glow });
  clouds.setSun(sunDirection);
  cabin3d.setSun(sunDirection);
  sprayEffects.setMistLife(mistLife(light.humidity + weather.humidity));
  // A shower about: the light a little greyer; in it, the haze closes in and the sun is gone.
  const wet = rain.amount;
  sun.intensity *= (1 - 0.15 * rain.storm) * (1 - 0.55 * wet);
  fog.density *= 1 + 3 * wet;
  fog.color.lerp(RAIN_HAZE, 0.55 * wet);
  (scene.background as THREE.Color).copy(fog.color);
  PUDDLE_UNIFORMS.uPuddleSky.value.setHex(light.zenith).lerp(fog.color, 0.5);
  sky.setColours({ horizon: fog.color.getHex(), zenith: light.zenith, glow: light.glow });
}
const RAIN_HAZE = new THREE.Color(0x9ea6ab);

const sprayEffects = new SprayEffects(terrainHeightAt, WIND, (x, z) => {
  if (polylineDistance(x, z, RIVER_POINTS) < RIVER_HALF_WIDTH) return { lift: 0, water: riverWaterAt(x, z) };
  const ix = Math.floor((x + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
  const iz = Math.floor((z + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
  const kind = fieldMap.kinds[iz * fieldMap.size + ix] ?? 0;
  return { lift: CANOPY[kind] ?? 0, water: null };
});
scene.add(sprayEffects.group);
const dust = new Dust(WIND);
scene.add(dust.points);

/**
 * What the wheels meet: a strip; open flat ground (pasture, crop, road,
 * sparse cerrado), where a controlled touch is a landing off the strip; or
 * what breaks the aircraft: water, the woods, the vereda, the flooded rice,
 * the town, a steep slope.
 */
const HAZARD_KINDS = new Set([FIELD_MATA, FIELD_VEREDA, FIELD_RICE, FIELD_TAIPA, FIELD_TOWN]);
function surfaceAt(x: number, z: number): Surface {
  if (onStrip(x, z)) return 'strip';
  if (polylineDistance(x, z, RIVER_POINTS) < RIVER_HALF_WIDTH + 4) return 'hazard';
  const ix = Math.floor((x + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
  const iz = Math.floor((z + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
  if (HAZARD_KINDS.has(fieldMap.kinds[iz * fieldMap.size + ix] ?? 0)) return 'hazard';
  const slope = Math.hypot(terrainHeightAt(x + 4, z) - terrainHeightAt(x - 4, z), terrainHeightAt(x, z + 4) - terrainHeightAt(x, z - 4)) / 8;
  return slope > 0.14 ? 'hazard' : 'open';
}
aircraft.surfaceAt = surfaceAt;
aircraft.wind = WIND;

/** Where the wind comes from, as the pilots say it: N, NE, L... */
function windLabel(): string {
  const degrees = ((windFrom % 360) + 360) % 360;
  return L('N NE L SE S SO O NO', 'N NE E SE S SW W NW').split(' ')[Math.round(degrees / 45) % 8] ?? 'N';
}

/** The speed the throttle holds, set with the wheel. 64 m/s ≈ 124 kt, a working speed. */
let targetSpeed = 64;
/** The throttle wheel's speeds, m/s: the model of the day's (game/fleet.ts, speedRange). */
const speeds = { min: SPEED_MIN, max: SPEED_MAX };
// The game starts parked by the truck on Aero Brasa: the day begins there.
parkAtBase();
startDay();
// The game opens on the title, then the hangar (`?hangar=0` skips both, for
// the tests; `?titulo=0` skips the title).
const title = new TitleScreen({
  saved: () => {
    // The newest of the three slots and the game saved by itself each morning.
    const state = latestSave(storage);
    if (!state) return null;
    const when = polaroidDate(state.savedAt);
    return L(`SALVO ${when.day} ${when.time}`, `SAVED ${when.day} ${when.time}`);
  },
  start: (continued) => {
    freeMode = false;
    // A test scenario (?cenario=..., dev or ?debug=1): either button plays it, the saves left as they are.
    if (startScenario(params.get('cenario'))) return;
    const state = latestSave(storage);
    if (continued && state) {
      // A save that does not load is no reason to freeze on the title: a new game instead (14/12).
      try {
        loadState(state);
        if (aircraft.reading.onGround) enterHangar();
        return;
      } catch (error) {
        console.error('the save did not load: a new game', error);
      }
    }
    beginCampaign();
    // A new game is the newest save: CONTINUAR no longer goes back to an older one.
    writeAuto(storage, dayState());
    // The new game's intro can be skipped (owner, 16/12: PULAR INTRO).
    if (!story('novo-jogo', () => enterHangar(), true)) enterHangar();
  },
  settings: () => openTitleSettings(),
  free: () => freeModels(),
  startFree: (model, stage) => startFree(readModel(model), stage),
  pickDifficulty: (difficulty) => {
    if (settings.difficulty !== difficulty) toggleDifficulty();
  },
});
title.settingsOpen = () => clipboard.solo && clipboard.open;

/**
 * Test scenarios for the owner to play past the test without flying the weeks (13/12: "se quiser fazer um save
 * para eu testar outras coisas além do tutorial"). `?cenario=<name>` (only with the debug tools: dev or ?debug=1);
 * the title's button then starts there, in the hangar. The cash and debt are guesses of a game going fair.
 */
const SCENARIOS: Record<string, { day: number; stage: number; cash: number; debt: number; seen: number[]; hours: number }> = {
  // Licence in hand, the old Seriema lent, Kaminski's lot 1 on the board (chapter 2).
  'teste-feito': { day: 1, stage: LENT_STAGE, cash: 400, debt: 18000, seen: [1, 2, 3, 4], hours: 0.4 },
  // Mid-November: the engine and the radio done (stage 1, chapter 3); Dulce's first two letters in the hangar.
  novembro: { day: 12, stage: 1, cash: 2500, debt: 14000, seen: [1, 2, 3, 4, 5, 6, 7, 8], hours: 30 },
  // Early February: stage 2 (chapter 4); four of Dulce's papers in the hangar.
  fevereiro: { day: 23, stage: 2, cash: 4000, debt: 6000, seen: [1, 2, 3, 4, 5, 6, 7, 8, 9], hours: 70 },
  // Late March: as new and the debt paid; the hangar plays the last screen (Dulce's secret).
  final: { day: 27, stage: 3, cash: 6000, debt: 0, seen: [1, 2, 3, 4, 5, 6, 7, 8, 9], hours: 95 },
  // The 0.3.0: the first off-season (screens 11 and 12 on the morning), the parts' shop and scrapyard open.
  entressafra: { day: 36, stage: 3, cash: 15000, debt: 0, seen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], hours: 110 },
  // July in the off-season (game/missions.ts): the grass fire and the parcel on the bar's board.
  queimada: { day: 39, stage: 3, cash: 15000, debt: 0, seen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], hours: 115 },
  // The second season's first day: the phone rings (screen 13), Boa Esperança opens.
  safra2: { day: 42, stage: 3, cash: 15000, debt: 2000, seen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], hours: 120 },
};

/** Plays scenario `name` from the hangar; false when there is none (or no debug tools). */
/** The free mode (campanha-longa, 6): on, the clock stands, the saves are off, the money is plenty. */
let freeMode = false;

/** The free mode's planes: all of them, from the first game on. */
function freeModels(): { id: ModelId; name: string }[] | null {
  // From the first game on, every plane (the owner, 19/12: he looked for it online and it was locked).
  return MODEL_IDS.map((id) => ({ id, name: modelOf(id).name }));
}

/** Flies `model` at `stage` in a July of the off-season (the fire and the parcel on the board), every screen seen. */
function startFree(model: ModelId, stage: number): void {
  playScenario({ day: 39, stage, cash: 999999, debt: 0, seen: Array.from({ length: 14 }, (_, n) => n + 1), hours: 200 }, L('MODO LIVRE', 'FREE MODE'));
  freeMode = true;
  campaign.model = model;
  campaign.fleet = { planes: [{ model, mine: true, stage, damage: [], fitted: [] }], flying: 0 };
}

function startScenario(name: string | null): boolean {
  const scenario = name && DEV_TOOLS ? SCENARIOS[name] : undefined;
  if (!scenario) return false;
  playScenario(scenario, `CENÁRIO DE TESTE: ${name!.toUpperCase()}`);
  return true;
}

function playScenario(scenario: (typeof SCENARIOS)[string], label: string): void {
  freeMode = false;
  beginCampaign();
  campaign.passed = true;
  campaign.licence = true;
  campaign.mission = 'livre';
  campaign.seen = [...scenario.seen];
  campaign.flightSeconds = scenario.hours * 3600;
  setConservation(scenario.stage);
  day.number = scenario.day;
  day.minutes = DAY_START;
  ledger.cash = scenario.cash;
  ledger.debt = scenario.debt;
  let first = 0;
  while (first < BOARD_CONTRACTS - 1 && !openOrder(first)) first += 1;
  setContract(first);
  startDay();
  cockpit.toast(label, 4);
  // The morning's screens first, as a real morning would (11 and 12 in the off-season, 13 on the phone): QA 0.3.0.
  if (!story('dia', () => enterHangar())) enterHangar();
}
/**
 * The title's CONFIGURAÇÕES (owner, 13/12): the clipboard's MENU card alone, over the
 * title. Not through toggleClipboard: nothing to pause or hold, and the sound stays on
 * so the volumes can be heard as they move.
 */
function openTitleSettings(): void {
  clipboard.solo = true;
  clipboard.show(true, 'menu');
  audio?.paper('open');
}
function closeTitleSettings(): void {
  clipboard.show(false);
  clipboard.solo = false;
}
if (params.get('hangar') !== '0') {
  // The notice first (the lore's words; ?aviso=0 skips it), then the title.
  const showTitle = (): void => {
    // After a flag on the title (game/lang.ts), straight back to the title.
    if (params.get('aviso') === '0' || justSwitched()) title.show();
    else
      photoNovel.play(
        [
          { scene: 'paper', lines: disclaimer(PLAYER.first) },
          { scene: 'paper', lines: authorNote() },
        ],
        () => title.show(),
      );
  };
  window.setTimeout(() => (params.get('titulo') === '0' ? enterHangar() : showTitle()), 0);
}
const held = new Set<string>();
let cameraMode: CameraMode = 'chase';
let debugView: { x: number; y: number; z: number; tx: number; ty: number; tz: number } | null = null;
let hudVisible = false;
/**
 * The debug panel folded into a ladybug in the corner (owner, 13/12: the panel was ugly).
 * A click on her, or H, opens and closes it. Only where the debug tools are (dev, ?debug=1).
 */
// The cockpit's ladybug (game/cockpit.ts): shown only where the debug tools are.
cockpit.debugBug.style.display = DEV_TOOLS ? 'block' : 'none';
cockpit.debugBug.style.cursor = 'pointer';
cockpit.debugBug.title = 'Depuração (H)';
cockpit.debugBug.style.opacity = '.8';
cockpit.debugBug.addEventListener('pointerdown', (event) => event.stopPropagation());
cockpit.debugBug.addEventListener('click', (event) => {
  event.stopPropagation();
  if (DEV_TOOLS) toggleDebug();
});
function toggleDebug(): void {
  hudVisible = !hudVisible;
  hudRoot.style.display = hudVisible ? 'block' : 'none';
  keysRoot.style.display = hudVisible ? 'block' : 'none';
  cockpit.debugBug.style.opacity = hudVisible ? '1' : '.8';
}
let density = initialDensity;

// The mouse flies only with the pointer locked, as in arcade mouse aim: there
// is no cursor on the screen, so there is no "middle of the screen" to bring
// it back to. The view is the aim; stop moving the mouse and the aircraft
// holds the new heading. Esc frees the mouse and the aircraft keeps flying
// to the last aim.
const lockPrompt = document.createElement('div');
lockPrompt.textContent = L('Clique para pilotar · Esc abre a prancheta', 'Click to fly · Esc opens the clipboard');
lockPrompt.style.cssText =
  'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);padding:10px 18px;border-radius:4px;' +
  'background:rgb(16 22 26 / 72%);color:#e9e3d2;font:13px/1.4 ui-monospace,Consolas,monospace;' +
  'letter-spacing:.06em;pointer-events:none;z-index:5;';
document.body.appendChild(lockPrompt);
const mouseFlying = (): boolean => document.pointerLockElement === canvas;
/**
 * The mouse takes the stick without a click of its own (owner, 13/12: you throttle up and
 * forget to click): leaving the hangar, and any key in flight, ask for the lock. The browser
 * gives it only on a gesture, so the click on the screen still works as before.
 */
function grabMouse(): void {
  if (mouseFlying() || inHangar || title.open || photoNovel.open || clipboard.open || paused || aircraft.elastic) return;
  try {
    void canvas.requestPointerLock()?.catch?.(() => undefined);
  } catch {
    // No gesture yet: the click will do.
  }
}
/** The prompt shows only when nothing holds the stick and the mouse is free. */
function updatePrompt(): void {
  const display = mouseFlying() || aircraft.elastic || clipboard.open || paused ? 'none' : 'block';
  if (lockPrompt.style.display !== display) lockPrompt.style.display = display;
}
document.addEventListener('pointerlockchange', () => {
  // The browser takes the first Esc to let the mouse go, and the page never
  // sees that key: a lock lost that we did not let go is the player's Esc.
  // Not under a dark screen: the lock goes there by itself, and the clipboard would wait unseen under the black.
  if (!mouseFlying() && !releasingLock && (!clipboard.open || peeking) && !darkNow()) toggleClipboard(true);
  releasingLock = false;
  updatePrompt();
  // Esc while looking around: the look ends with the lock.
  if (!mouseFlying()) held.delete('c');
});

const pickRay = new THREE.Raycaster();
const pickAt = new THREE.Vector2();
const cabinEye = new THREE.Vector3();
const cabinForward = new THREE.Vector3();
const cabinUp = new THREE.Vector3();
/** The 3D cabin's panel under the mouse, in its block's pixels, or null. */
function panelUnder(event: { clientX: number; clientY: number }): { x: number; y: number } | null {
  if (!cabin3dShown || mouseFlying()) return null;
  pickAt.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
  pickRay.setFromCamera(pickAt, camera);
  return cabin3d.pick(pickRay);
}
/**
 * The music on or off: the hangar's radio and the battery radio on the dash are the same one
 * (Juvenal takes it along), so one setting serves both (B, a click on either).
 */
function toggleRadinho(): boolean {
  settings.music = !settings.music;
  writeSettings(storage, settings);
  if (audio) audio.musicOn = settings.music;
  if (!inHangar) cockpit.toast(settings.music ? L('RADINHO LIGADO', 'WALKMAN ON') : L('RADINHO DESLIGADO', 'WALKMAN OFF'), 2);
  return settings.music;
}
/** A press that landed on the 3D panel: its click must not take the stick. */
let pressedPanel = false;
canvas.addEventListener('pointerdown', (event) => {
  // The battery radio on the dash: a click switches the music.
  if (cabin3dShown && !mouseFlying()) {
    pickAt.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    pickRay.setFromCamera(pickAt, camera);
    if (cabin3d.pickRadio(pickRay)) {
      toggleRadinho();
      pressedPanel = true;
      event.preventDefault();
      return;
    }
  }
  const at = panelUnder(event);
  pressedPanel = at !== null && cockpit.pressAt(at.x, at.y, 'down');
  if (pressedPanel) {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
  }
});
canvas.addEventListener('pointermove', (event) => {
  if (!cabin3dShown || mouseFlying()) return;
  const at = panelUnder(event);
  if (pressedPanel && at) cockpit.pressAt(at.x, at.y, 'move');
  canvas.style.cursor = at && cockpit.controlAt(at.x, at.y) ? handCursor() : '';
});
canvas.addEventListener('pointerup', () => {
  if (pressedPanel) cockpit.pressAt(0, 0, 'up');
});
canvas.addEventListener('click', (event) => {
  if (pressedPanel) {
    pressedPanel = false;
    return;
  }
  // A click on a truck, with the mouse free, fills; anything else takes the stick back.
  if (!mouseFlying()) {
    pickAt.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    pickRay.setFromCamera(pickAt, camera);
    const hit = pickRay.intersectObjects(stripGear.children.filter((child) => child.name === 'caminhao-pipa'), false);
    if (hit.length > 0) {
      toggleFill();
      return;
    }
  }
  if (aircraft.elastic) aircraft.releaseElastic();
  if (!mouseFlying()) void canvas.requestPointerLock()?.catch?.(() => undefined);
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  targetSpeed = Math.max(speeds.min, Math.min(speeds.max, targetSpeed - Math.sign(event.deltaY) * 2));
}, { passive: false });
// The wheel works the throttle over the panel as well.
window.addEventListener('wheel', (event) => {
  if (event.target === canvas) return;
  targetSpeed = Math.max(speeds.min, Math.min(speeds.max, targetSpeed - Math.sign(event.deltaY) * 2));
}, { passive: true });

// Point and go: the mouse turns the aim (the view) and the instructor flies the
// nose to it. The movement is added up into a direction in the world, so the
// aim stays where the hand left it.
canvas.addEventListener('pointermove', (event) => {
  if (!mouseFlying()) return;
  if (event.movementX === 0 && event.movementY === 0) return;
  mouseMoved(event.movementX, event.movementY);
});

function mouseMoved(movementX: number, movementY: number): void {
  // Mouse right turns right, and a right turn takes the heading down.
  const yaw = -movementX * MOUSE_SENSITIVITY * (invert.roll ? -1 : 1);
  const pitch = -movementY * MOUSE_SENSITIVITY * (invert.pitch ? -1 : 1);
  // C held: the mouse looks around and the aim stays where it is in the world;
  // the instructor keeps flying to it.
  if (held.has('c')) {
    rig.freeLook.yaw = THREE.MathUtils.euclideanModulo(rig.freeLook.yaw + yaw + Math.PI, Math.PI * 2) - Math.PI;
    rig.freeLook.pitch = THREE.MathUtils.clamp(rig.freeLook.pitch + pitch, FREE_LOOK_DOWN, FREE_LOOK_UP);
    if (Math.abs(rig.freeLook.yaw) > 1) lookedAround = true;
    // In the cockpit the head turns as far as the seat lets it: 110 degrees across, 20 up or down.
    if (cabinLimits()) {
      rig.freeLook.yaw = THREE.MathUtils.clamp(rig.freeLook.yaw, -CABIN_YAW, CABIN_YAW);
      rig.freeLook.pitch = THREE.MathUtils.clamp(rig.freeLook.pitch, -CABIN_PITCH, CABIN_PITCH);
    }
    return;
  }
  aircraft.autopilot = false;
  aircraft.releaseElastic();
  aircraft.steer(yaw, pitch);
  mouseAt = elapsed;
}

window.addEventListener('keydown', (event) => {
  // The player's keys (MENU > TECLAS) turned into the ones the code below reads.
  const key = remap(keyBindings, event.key.toLowerCase());
  if (!key) return;
  // Pause/Break and F2: the pause (P is the elastic, Esc the clipboard).
  if ((key === 'pause' || key === 'f2') && !event.repeat) {
    event.preventDefault();
    setPaused(!paused);
    return;
  }
  // Paused, the flight takes no keys; Esc resumes.
  if (paused) {
    if (key === 'escape') setPaused(false);
    return;
  }
  if (!['escape', 'c', 'p', 'm', 'enter', 'h', 'tab'].includes(key) && !event.repeat) grabMouse();
  if (key === 'z') held.add(key);
  // The keys on the stick: held, they fly their axis directly.
  if ('wasdqe'.includes(key) && key.length === 1) held.add(key);
  // Holding C sends repeats; a set ignores them.
  if (key === 'c') held.add(key);
  // 1 to 5: the contract, only with the debug panel up (H): in play the board picks it. V: the camera, chase or cockpit.
  if (hudVisible && key >= '1' && key <= '5' && key.length === 1) setContract(Number(key) - 1);
  if (key === 'v') cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
  if (key === 'enter') {
    if (cardOpen) closeResult();
    else showResult();
  }
  // The panel's shortcuts: they work in normal flight too, without the elastic.
  if (key === 'p' && !event.repeat) toggleElastic();
  if (key === 'f' && !event.repeat) toggleFill();
  if (key === 'l' && !event.repeat) toggleLights();
  if (key === 'g' && !event.repeat) toggleEngine();
  if (key === 'm') {
    const action = mapKey({ open: clipboard.open, peeking }, true, event.repeat);
    if (action === 'peek') startPeek();
    else if (action === 'mapa') clipboard.select('mapa');
  }
  if (key === 'escape' && !event.repeat) {
    // On the title, Esc opens and closes its settings.
    if (title.open) {
      if (clipboard.open) closeTitleSettings();
      else openTitleSettings();
    } else if (clipboard.open) toggleClipboard(false);
    else toggleClipboard(true);
  }
  if (key === 't' && !event.repeat) cockpit.nextTip();
  if (key === 'n' && !event.repeat) cockpit.toggleRadio();
  if (key === 'b' && !event.repeat) toggleRadinho();
  if (key === '+' || key === '=') targetSpeed = Math.min(speeds.max, targetSpeed + 2);
  if (key === '-' || key === '_') targetSpeed = Math.max(speeds.min, targetSpeed - 2);
  if (key === ' ') {
    event.preventDefault();
    spraying = true;
    // Space takes the boom over from the panel's lever: released, it closes.
    boomLatched = false;
  }
  if (key === 'k' && !event.repeat) {
    setConservation((conservation + 1) % 4);
    cockpit.toast(L(`CONSERVAÇÃO ${conservation} · ${CONSERVATION_NAMES[conservation]}`, `CONDITION ${conservation} · ${CONSERVATION_NAMES[conservation]}`));
  }
  if (key === 'j' && !event.repeat) {
    setCameraShake(cameraShake === 1 ? 0.5 : cameraShake === 0.5 ? 0 : 1);
    cockpit.toast(L(`SACUDIDA DA CÂMERA ${Math.round(cameraShake * 100)}%`, `CAMERA SHAKE ${Math.round(cameraShake * 100)}%`));
  }
  // Flipped by a stray key, the mouse seemed broken (owner, 13/12): the panel says it now.
  if (key === 'i' && !event.repeat) {
    setInvert('pitch', !invert.pitch);
    cockpit.toast(invert.pitch ? L('MOUSE INVERTIDO: CIMA/BAIXO · {k:i}', 'MOUSE INVERTED: UP/DOWN · {k:i}') : L('MOUSE NORMAL: CIMA/BAIXO · {k:i}', 'MOUSE NORMAL: UP/DOWN · {k:i}'), 3);
  }
  if (key === 'o' && !event.repeat) {
    setInvert('roll', !invert.roll);
    cockpit.toast(invert.roll ? L('MOUSE INVERTIDO: LADOS · {k:o}', 'MOUSE INVERTED: SIDES · {k:o}') : L('MOUSE NORMAL: LADOS · {k:o}', 'MOUSE NORMAL: SIDES · {k:o}'), 3);
  }
  if (key === 'r') {
    aircraft.reset();
    rig.update(aircraft, cameraMode, 1);
  }
  // F1: the help layer, the names of the panel (it has no lettering) and the keys.
  if (key === 'f1') {
    event.preventDefault();
    if (!event.repeat && cockpit.toggleHelp()) {
      try {
        localStorage.setItem(HELP_SEEN_KEY, '1');
      } catch {
        // No storage: the tip comes back next time, no harm.
      }
    }
  }
  if (key === 'h' && DEV_TOOLS) toggleDebug();
  if (DEV_TOOLS && (key === ']' || key === '[')) {
    density = Math.max(0.1, Math.min(1, density * (key === ']' ? 1.25 : 0.8)));
    vegetation.setDensity(density);
  }
});

window.addEventListener('keyup', (event) => {
  const key = remap(keyBindings, event.key.toLowerCase());
  if (key === ' ') spraying = false;
  if (key === 'm' && mapKey({ open: clipboard.open, peeking }, false, false) === 'end') endPeek();
  held.delete(key);
});

// A key released while the window is not focused never sends its keyup: without
// this the rudder or the stick would stay pressed and the aircraft would fly away.
const releaseAll = (): void => {
  held.clear();
  endPeek();
};
// The window left (another window, the tab hidden): the flight pauses itself.
window.addEventListener('blur', () => {
  releaseAll();
  if (canPause()) setPaused(true);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  releaseAll();
  if (canPause()) setPaused(true);
});

/**
 * The pause (game/pause.ts): in flight only, since the hangar and the story
 * wait for a click anyway. Everything updateWorld moves stands still; the frame
 * still draws, under the plate.
 */
let paused = false;
const pauseScreen = new PauseScreen(() => setPaused(!paused));
pauseScreen.resize(cockpit.scale);
const heightRuler = new HeightRuler();
heightRuler.resize(cockpit.scale);
landingCard.resize(cockpit.scale);
/** The clipboard open for real (not a glance at the map) stops the world. */
function clipboardHolds(): boolean {
  return clipboardHoldsTime({ open: clipboard.open, peeking });
}
function canPause(): boolean {
  return !inHangar && !title.open && !photoNovel.open;
}
function setPaused(value: boolean): void {
  if (value && !canPause()) return;
  if (value === paused) return;
  paused = value;
  pauseScreen.paused = value;
  audio?.pause(value);
  if (value) {
    releaseAll();
    spraying = false;
    releaseMouse();
  } else {
    // No leap: the time spent paused is not a frame.
    clock.last = performance.now();
  }
  updatePrompt();
}

/**
 * The frame: the panel covers the bottom of the window, so the view is centred
 * on the free part above it. The frustum is taller than the window by the
 * panel and the window shows its top; the field of view is widened to match,
 * so the free part shows as much as a 58° view did. The aim and the nose cross
 * are projected with this camera, so they follow.
 */
const FOV = 58;
function frameCamera(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const panel = cockpit.panelHeight;
  const full = h + panel;
  camera.fov = (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * (full / h)) * 180) / Math.PI;
  camera.aspect = w / full;
  camera.setViewOffset(w, full, 0, panel, w, h);
  camera.updateProjectionMatrix();
  keysRoot.style.bottom = `${panel + 12}px`;
}
frameCamera();

document.addEventListener('fullscreenchange', () => clipboard.draw());

/** The quality, live: the game pixel's size, the vegetation's reach, the blob shadow. */
function applyQuality(): void {
  const quality = QUALITY[settings.quality];
  if (!params.has('pixel')) {
    look.scale = quality.pixel;
    sizeLook();
  }
  vegetation.setReach(quality.reach);
  shadow.mesh.visible = quality.shadow;
  // The miniature's lens: up to five game pixels of blur at the edges, only on ALTA.
  look.tilt = settings.diorama && settings.quality === 'alta' ? 5 : 0;
}
applyQuality();
window.addEventListener('resize', () => {
  cockpit.layout();
  paperMap.layout();
  clipboard.layout();
  pauseScreen.resize(cockpit.scale);
  heightRuler.resize(cockpit.scale);
  landingCard.resize(cockpit.scale);
  frameCamera();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  sizeLook();
});

const aimPoint = new THREE.Vector3();
/** Puts a screen marker over a world point, or hides it when the point is behind the camera. */
function placeMarker(element: HTMLElement, point: THREE.Vector3): void {
  point.project(camera);
  const visible = point.z < 1 && Math.abs(point.x) < 1.2 && Math.abs(point.y) < 1.2;
  element.style.display = visible ? 'block' : 'none';
  element.style.left = `${((point.x + 1) / 2) * window.innerWidth}px`;
  element.style.top = `${((1 - point.y) / 2) * window.innerHeight}px`;
}

const clock = { last: performance.now() };
let average = 1 / 60;
/** Radians per mouse count, for flying and for looking around alike. */
const MOUSE_SENSITIVITY = 0.0022;
/** Free look limits, radians: 60 degrees down, 80 up; any heading. */
const FREE_LOOK_DOWN = -(60 * Math.PI) / 180;
const FREE_LOOK_UP = (80 * Math.PI) / 180;
/** 1/s: 95 % of the way back in 0.4 s. */
const FREE_LOOK_RETURN = 7.5;

let worst = 0;
let worstWindow = 0;
let elapsed = 0;
let lastHud = 0;

/** What happened to the aircraft this frame: a notice now; the tow and the day come with them (main, below). */
/** The kinds of the last frame's events, for the tests. */
let lastEvents: string[] = [];
/** The soundtrack's facts (game/music.ts): the last scare, the work's progress. */
let scareAt = -Infinity;
let musicCoverage = 0;
let workAt = -Infinity;
let workDay = 0;
/** The mood the last frame asked of the soundtrack (for the musica hook). */
let musicWant: Mood | null = null;
/** A scare: the music after it (a hard landing, a bounce, off the strip, a crash, a brush with the crop). */
function scared(): void {
  if (elapsed - scareAt > 60) scareAt = elapsed;
}
/** A frame of the soundtrack: what the moment asks for, played by game/audio.ts. */
function updateMusic(dt: number): void {
  if (!audio) return;
  if (spray.coverage > musicCoverage + 1e-4 && !inHangar) {
    workAt = elapsed;
    workDay = day.number;
  }
  musicCoverage = spray.coverage;
  const reading = aircraft.reading;
  // The wheels a hand's breadth off the crop, away from the strips: a scare too.
  if (!inHangar && !reading.onGround && reading.height < 1.5 && reading.speed > 15) {
    const p = aircraft.position;
    const nearStrip = STRIPS.some((strip) => {
      const dx = strip.to.x - strip.from.x;
      const dz = strip.to.z - strip.from.z;
      const t = Math.max(0, Math.min(1, ((p.x - strip.from.x) * dx + (p.z - strip.from.z) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(p.x - strip.from.x - dx * t, p.z - strip.from.z - dz * t) < 400;
    });
    if (!nearStrip) scared();
  }
  // On the ground for the music: the scenes too, from the first notice on (the title, the
  // photo-novel, an event's dark screen with its picture): music from the start (owner, 13/12).
  const ground = inHangar || title.open || photoNovel.open || Number(lostScreen.style.opacity) > 0.5;
  const want = wantMood({
    ground,
    rainy: weather.kind === 'pancadas' || weather.kind === 'nublado',
    raining: rain.amount > 0.3,
    minutes: day.minutes,
    clear: weather.kind === 'limpo' || weather.kind === 'aberto',
    sinceWork: elapsed - workAt,
    coverage: spray.coverage,
    sinceScare: elapsed - scareAt,
    workedToday: workDay === day.number,
    offSeason: seasonOf(day.number).offSeason,
  });
  musicWant = want;
  audio.music(dt, want, ground);
}
function handleAircraftEvents(): void {
  const p = aircraft.position;
  const ground = terrainHeightAt(p.x, p.z);
  for (const event of aircraft.events) {
    if (event.kind === 'touchdown') {
      // The verdict, stamped; dust off the wheels, a thud, and a word on the radio.
      const touch = touchOf(event.sink);
      landingCard.show(touch, `${event.sink.toFixed(1).replace('.', ',')} M/S`);
      audio?.paper('stamp');
      dust.puff(p.x, ground, p.z, touch === 'macio' ? 30 : 48, touch === 'macio' ? 4 : 6, aircraft.velocity.x, aircraft.velocity.z);
      audio?.thump(event.sink / 2.5);
      if (touch === 'duro') scared();
      if (!testing) {
        const said = { macio: [L('QUE POUSO! NEM', "WHAT A LANDING! DIDN'T"), L('ACORDOU O GATO.', 'EVEN WAKE THE CAT.')], firme: [L('POUSO FIRME, VIU?', 'FIRM LANDING, HUH?'), L('O TREM AGUENTA.', 'THE GEAR CAN TAKE IT.')], duro: [L('EITA! CHEGOU DE', 'WHOA! CAME DOWN'), L('UMA VEZ SÓ, HEIN.', 'ALL AT ONCE, HUH.')] }[touch as 'macio' | 'firme' | 'duro'];
        cockpit.say(said as [string, string], 6, 'rosalia', touch === 'macio' ? 'alegre' : 'preocupado');
      }
    }
    if (event.kind === 'bounce') {
      landingCard.show('quicou', event.reason ?? '');
      scared();
      dust.puff(p.x, ground, p.z, 60, 7, aircraft.velocity.x, aircraft.velocity.z);
      audio?.thump(1);
    }
    if (event.kind === 'offField') {
      cockpit.toast(event.excursion ? L('SAIU DA PISTA', 'RAN OFF THE STRIP') : L('POUSO FORA DA PISTA', 'LANDED OFF THE STRIP'), 3);
      scared();
      dust.puff(p.x, ground, p.z, 50, 6, aircraft.velocity.x, aircraft.velocity.z);
      offFieldFrom.set(p.x, ground, p.z);
    }
    if (event.kind === 'stopped' && event.offField) landedOff();
    // Stopped on Aero Brasa's strip, away from the square: taxi to the hangar.
    if (event.kind === 'stopped' && !event.offField && !testing && !inHangar && hangarArmed && !inParking()) {
      const home = STRIPS[0]!;
      const along = Math.hypot(p.x - (home.from.x + home.to.x) / 2, p.z - (home.from.z + home.to.z) / 2);
      if (along < 450 && !taxiToHangar) {
        taxiToHangar = true;
        cockpit.say([L('TAXIA ATÉ O QUADRADO', "TAXI TO THE HANGAR'S"), L('AMARELO DO HANGAR.', 'YELLOW SQUARE.')], 12, 'rosalia', 'neutro');
      }
    }
    if (event.kind === 'liftoff') {
      filling = false;
      taxiToHangar = false;
    }
    if (event.kind === 'crash') {
      audio?.crash();
      scared();
      if (event.reason) cockpit.toast(event.reason, 3);
      if (!testing) resetDay(...(event.reason === L('PERDIDO', 'LOST') ? [L('O avião foi dado como perdido', 'The plane was given up as lost'), 'perdido'] : [L('O dia não terminou bem...', "The day didn't end well..."), 'bateu']) as [string, string]);
    }
  }
  lastEvents = aircraft.events.map((event) => (event.kind === 'crash' || event.kind === 'bounce' ? `${event.kind}:${event.reason}` : event.kind));
  aircraft.events.length = 0;
  // A trail of dust off the wheels at speed.
  if (aircraft.reading.onGround && aircraft.reading.speed > 14 && Math.random() < 0.35) dust.puff(p.x, ground, p.z, 1, 2);
}

/**
 * Down and stopped off the strip: a damage, a mark on the crop if it was a
 * talhão, and the tow, as a short photo-novel: the tractor brings the aircraft
 * back to Aero Brasa and the day goes on an hour and a half later.
 */
const offFieldFrom = new THREE.Vector3();
const photoNovel = new PhotoNovel();
// The photo-novel murmurs; the recorded voices speak only over the radio, in flight (owner, 15/12: "quero as vozes somente durante o voo").
photoNovel.onLetter = (who, text, index) => audio?.murmur(who, text, index);
function landedOff(): void {
  const p = aircraft.position;
  const damage = damageAt(p.x, p.z, aircraft.damage);
  if (!aircraft.damage.includes(damage)) aircraft.damage.push(damage);
  const index = Math.floor((p.z + GRID_HALF) / GRID_CELL) * GRID_SIZE + Math.floor((p.x + GRID_HALF) / GRID_CELL);
  const crop = (fieldMap.talhoes[index] ?? 0) > 0;
  if (crop) markTrack(offFieldFrom.x, offFieldFrom.z, p.x, p.z);
  if (testing) return;
  const lines = [L('POUSO FORA DA PISTA. NINGUÉM SE MACHUCOU.', 'LANDED OFF THE STRIP. NOBODY GOT HURT.'), L(`AVARIA: ${DAMAGE_NAMES[damage]}.`, `DAMAGE: ${DAMAGE_NAMES[damage]}.`)];
  if (crop) lines.push(L('A RODA MARCOU A LAVOURA.', 'THE WHEELS RUTTED THE CROP.'));
  lines.push(L('CLIQUE PARA CHAMAR O REBOQUE.', 'CLICK TO CALL THE TOW.'));
  window.setTimeout(() => {
    photoNovel.play(
      [
        { scene: 'plain', art: 'pouso-fora', lines },
        { scene: 'tow', art: 'reboque', lines: [L('O TRATOR DO KAMINSKI VEIO BUSCAR O SERIEMA.', "KAMINSKI'S TRACTOR CAME TO FETCH THE SERIEMA."), L('DEVAGAR, PELA ESTRADA DE TERRA.', 'SLOWLY, DOWN THE DIRT ROAD.')] },
        { scene: 'hangar', art: 'avaria', lines: [L('DE VOLTA NA AERO BRASA. A AVARIA FICA', 'BACK AT AERO BRASA. THE DAMAGE GOES'), L('ANOTADA PARA A OFICINA.', 'IN THE BOOK FOR THE WORKSHOP.'), L('LÁ SE FOI UMA HORA E MEIA DO DIA.', 'THERE GOES AN HOUR AND A HALF OF THE DAY.')] },
      ],
      () => {
        parkAtBase();
        day.minutes += 90;
        spend(ledger, day.number, L('REBOQUE DO TRATOR', 'TRACTOR TOW'), ECONOMY.tow);
        cockpit.toast(DAMAGE_NAMES[damage], 3);
      },
    );
  }, 1200);
}

/** The wheels' track through the crop, a dark line on the ground. */
const trackMaterial = new THREE.MeshBasicMaterial({ color: 0x5a4226, transparent: true, opacity: 0.8, depthWrite: false });
function markTrack(x0: number, z0: number, x1: number, z1: number): void {
  const length = Math.hypot(x1 - x0, z1 - z0);
  if (length < 2) return;
  const geometry = new THREE.PlaneGeometry(2.6, length);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, trackMaterial);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  mesh.position.set(mx, terrainHeightAt(mx, mz) + 0.9, mz);
  mesh.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  mesh.name = 'rastro';
  scene.add(mesh);
}

/**
 * The truck: stopped by it (its stand, on the centreline abreast of it), F
 * or a click on it fills the hopper and the fuel in FILL_SECONDS, a hose
 * across; F again, or moving off, stops it where it is.
 */
const FILL_SECONDS = 12;
let filling = false;
let fillShown = -1;
const hose = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x2b2622 }));
hose.visible = false;
hose.frustumCulled = false;
scene.add(hose);

function toggleFill(): void {
  if (filling) {
    filling = false;
    cockpit.toast(L(`PAROU EM ${Math.round(sprayTank * 100)}%`, `STOPPED AT ${Math.round(sprayTank * 100)}%`));
    return;
  }
  const near = nearestTruck(aircraft.position.x, aircraft.position.z);
  if (!aircraft.reading.onGround || aircraft.reading.offField || aircraft.reading.speed > 0.5 || near.distance > FILL_REACH) {
    cockpit.toast(L('PARE PERTO DO CAMINHÃO-PIPA', 'STOP NEAR THE TANK TRUCK'));
    return;
  }
  filling = true;
  fillShown = -1;
}

function updateFill(dt: number): void {
  const near = nearestTruck(aircraft.position.x, aircraft.position.z);
  if (filling && (aircraft.reading.speed > 0.5 || !aircraft.reading.onGround)) filling = false;
  if (!filling && fuelBill > 0) {
    spend(ledger, day.number, L('COMBUSTÍVEL', 'FUEL'), fuelBill);
    fuelBill = 0;
  }
  if (filling) {
    sprayTank = Math.min(1, sprayTank + dt / FILL_SECONDS);
    const fuelBefore = fuel;
    fuel = Math.min(1, fuel + dt / FILL_SECONDS);
    fuelBill += (fuel - fuelBefore) * ECONOMY.fuelTank;
    const shown = Math.floor(sprayTank * 10);
    if (shown !== fillShown) {
      fillShown = shown;
      cockpit.toast(L(`ENCHENDO ${Math.round(sprayTank * 100)}%`, `REFILLING ${Math.round(sprayTank * 100)}%`), 1.5);
    }
    if (sprayTank >= 1 && fuel >= 1) {
      filling = false;
      cockpit.toast(L('TANQUES CHEIOS', 'TANKS FULL'));
    }
    const truck = near.truck;
    const points = hose.geometry.getAttribute('position') as THREE.BufferAttribute;
    points.setXYZ(0, truck.x, terrainHeightAt(truck.x, truck.z) + 2.2, truck.z);
    points.setXYZ(1, aircraft.position.x, aircraft.position.y + 0.6, aircraft.position.z);
    points.needsUpdate = true;
  }
  hose.visible = filling;
}

function updateWorld(dt: number): void {
  // C released: the view eases back behind the aim, settled in about 0.4 s.
  if (!held.has('c')) {
    const back = Math.exp(-FREE_LOOK_RETURN * dt);
    rig.freeLook.yaw *= back;
    rig.freeLook.pitch *= back;
    if (Math.abs(rig.freeLook.yaw) < 1e-4 && Math.abs(rig.freeLook.pitch) < 1e-4) {
      rig.freeLook.yaw = 0;
      rig.freeLook.pitch = 0;
    }
  }
  // Z holds the aim on the nose: wings level, altitude held.
  if (held.has('z')) aircraft.level();
  // W/S pitch (S pulls the nose up, as on a stick), A/D roll, Q/E rudder: each
  // held key flies its axis directly over the instructor; the mouse still aims.
  const axis = (minus: string, plus: string): number | undefined => {
    const value = (held.has(plus) ? 1 : 0) - (held.has(minus) ? 1 : 0);
    return held.has(plus) || held.has(minus) ? value : undefined;
  };
  const stick = axis('w', 's');
  aircraft.hand.pitch = stick === undefined ? undefined : stick * (invert.pitch ? -1 : 1);
  aircraft.hand.roll = axis('a', 'd');
  aircraft.hand.yaw = axis('q', 'e');
  // The wheel sets the speed; the instructor works the throttle to hold it.
  aircraft.aim.speed = targetSpeed;
  // On the wheels the lever is the power: idle brakes, a few notches taxi (game/ground.ts).
  aircraft.lever = (targetSpeed - speeds.min) / (speeds.max - speeds.min);
  // A bigger hopper weighs a little more full: 26 s is the old load, 40 s a quarter more.
  aircraft.load = sprayTank * (1 + (0.25 * (defectsOf(conservation).tankSeconds - 26)) / 14);
  // The parts on the aircraft (game/parts.ts): the hopper, the engine, the nozzles, the panel's altimeter, the light.
  tuning = tuningOf(campaign.parts, day.number);
  aircraft.tuning = tuning;
  // The model of the day (game/fleet.ts): its envelope, its boom; its 3D when it changes.
  const spec = modelOf(campaign.model);
  aircraft.envelope = spec.envelope;
  // Its throttle wheel too: a Tuiuiú is never asked to fly at the Seriema's 48 (QA 0.5, A1).
  Object.assign(speeds, speedRange(spec));
  cockpit.speedRange = speeds;
  targetSpeed = Math.max(speeds.min, Math.min(speeds.max, targetSpeed));
  if (shownModel !== spec.id) {
    shownModel = spec.id;
    void loadAircraft(plane, spec);
  }
  boom.width = tuning.width * spec.swath;
  boom.drift = tuning.drift;
  sprayEffects.nozzles = boom;
  cockpit.swathWidth = 2 * SWATH_HALF * boom.width;
  cockpit.newAltimeter = tuning.radioalt;
  landingLamp.visible = beam.visible = tuning.later > 0 || !defectsOf(conservation).landingLightOut;
  aircraft.update(dt);
  handleAircraftEvents();
  elapsed += dt;
  if (day.number !== weatherDay) applyWeatherDay();
  updateWind(elapsed);
  clouds.update(dt, WIND, camera.position);
  rain.update(dt, day.minutes, day.number, aircraft.position, WIND);
  const wetStep = day.minutes - wetMinute;
  wetMinute = day.minutes;
  wetGround = wetStep < 0 ? 0 : Math.max(wetGround - wetStep / 120, rain.storm);
  PUDDLE_UNIFORMS.uWet.value = wetGround;
  applyDaylight();
  if (spraying && rain.amount > 0.3 && elapsed - rainWarnedAt > 120) {
    rainWarnedAt = elapsed;
    cockpit.say([L('TÁ CHOVENDO AÍ?', 'RAINING OUT THERE?'), L('ESPERA PASSAR, MENINO.', 'WAIT IT OUT, KID.')], 10, 'rosalia', 'preocupado');
  }
  // The morning's weather on the radio, once the wheels leave the ground (day 1 is the test's).
  if (day.number > 1 && bulletinDay !== day.number && !aircraft.reading.onGround) {
    bulletinDay = day.number;
    const mood = weather.special === 'primeira-chuva' ? 'alegre' : weather.kind === 'abafado' || weather.kind === 'ventoso' ? 'preocupado' : 'neutro';
    cockpit.say([...weather.bulletin], 12, 'rosalia', mood);
  }
  FIELD_WIND.uWind.value.set(WIND.x, WIND.z);
  FIELD_WIND.uWindTime.value = elapsed;
  updateBoundary(dt);
  traffic.update(dt);
  updateTutorial(dt);

  // The product does not land where it leaves the nozzles: it carries on with
  // the aircraft's speed, the air brakes it and the wind takes it. One drift
  // model (game/drift.ts) says where; the smoke, the mist and the score use it.
  // The fuel goes down in flight; on a strip, on the wheels, both tanks are filled.
  if (!aircraft.reading.onGround) fuel = Math.max(0, fuel - (dt * tuning.fuel * modelOf(campaign.model).fuel) / 1500);
  // The tank dry (owner, 19/12): the engine stops and the power goes to nothing; the aircraft glides down.
  if (fuel <= 0 && aircraft.engineOn && !testing) {
    aircraft.engineOn = false;
    cockpit.say([L('O MOTOR APAGOU! ACABOU O', 'ENGINE QUIT! OUT OF FUEL.'), L('COMBUSTÍVEL. PLANA, POUSA!', 'GLIDE IT DOWN AND LAND!')], 12, 'rosalia', 'serio');
  }
  updateFill(dt);
  updateMission(dt);
  const dulceUp = dulceToday() === 'voando';
  dulceInAir.update(dt, dulceUp);
  // Her first morning up each day, she says so on the radio (once he is out of the hangar).
  if (dulceUp && dulceSaid !== day.number && !inHangar && !photoNovel.open && !title.open) {
    dulceSaid = day.number;
    cockpit.say([L('TÔ NO AR, BRASA. RODANDO', "I'M UP, BRASA. CIRCLING"), L('EM CIMA DA PISTA. ME DÁ ESPAÇO!', 'OVER THE STRIP. GIVE ME ROOM!')], 10, 'dulce', 'alegre');
  }
  updateDay(dt);
  hangar.update(dt);
  title.update(dt);
  const wasSpraying = boomOpen() && sprayTank > 0;
  sprayEffects.update(dt, wasSpraying, aircraft.position, aircraft.quaternion, aircraft.velocity, camera, look.viewHeight);
  const landing = sprayEffects.landing;
  const swath = sprayEffects.swath;
  // The tank drains as the product leaves; it goes in the air until it lands.
  // What the boom's height lets blow away (drift.ts, swathAt) is drift: it
  // counts against the score as product off the target, and never lands.
  // Spraying too high empties the tank and lays nothing: say so, on the radio
  // and in the toast, every few seconds while it goes on.
  boomWarnLeft = Math.max(0, boomWarnLeft - dt);
  const advice = wasSpraying && !aircraft.reading.onGround ? boomAdvice(sprayEffects.height, swath) : null;
  if (advice && boomWarnLeft === 0) {
    boomWarnLeft = 4;
    if (advice === 'alto') {
      cockpit.say([L('MUITO ALTO! A CALDA', 'TOO HIGH! THE MIX'), L('VOA EMBORA. DESCE!', 'BLOWS AWAY. GET DOWN!')], 4, 'rosalia');
      cockpit.toast(L(`MUITO ALTO: DESÇA A BARRA A ${bandText()} M`, `TOO HIGH: BRING THE BOOM TO ${bandText()} M`), 3);
    } else cockpit.toast(L('MUITO BAIXO: SUBA UM POUCO', 'TOO LOW: CLIMB A LITTLE'), 2.5);
  }
  if (wasSpraying) {
    if (swath.kept < 1) spray.lose(aircraft.reading.speed * dt * SWATH_HALF * 2 * boom.width * (1 - swath.kept));
    sprayTank = Math.max(0, sprayTank - dt / (defectsOf(conservation).tankSeconds * tuning.capacity * modelOf(campaign.model).tank));
    if (sprayTank === 0) cockpit.toast(L('CALDA ACABOU: VOLTE PARA ENCHER', 'MIX IS OUT: GO BACK TO REFILL'), 4);
  }
  const reaches = swath.kept > 0.01;
  if (wasSpraying && reaches) {
    if (airborneCount === AIRBORNE) {
      airborneHead = (airborneHead + 1) % AIRBORNE;
      airborneCount -= 1;
    }
    const slot = ((airborneHead + airborneCount) % AIRBORNE) * AIRBORNE_STRIDE;
    airborne[slot] = landing.x;
    airborne[slot + 1] = landing.z;
    airborne[slot + 2] = elapsed + landing.t;
    airborne[slot + 3] = wasSprayingLast ? 0 : 1;
    airborne[slot + 4] = swath.half;
    airborne[slot + 5] = swath.ramp;
    // In the rain part of it is washed off before it dries (world/rain-data.ts).
    airborne[slot + 6] = swath.peak * washedDose(rain.amount);
    airborneCount += 1;
  }
  wasSprayingLast = wasSpraying && reaches;
  // The swath's dose, laid along the touchdowns as they come due.
  let laid = false;
  while (airborneCount > 0 && airborne[airborneHead * AIRBORNE_STRIDE + 2]! <= elapsed) {
    const slot = airborneHead * AIRBORNE_STRIDE;
    const x = airborne[slot]!;
    const z = airborne[slot + 1]!;
    // A jump (a reset, a crash) or a new run of the boom is not one pass: no stripe between.
    const step = Math.hypot(x - lastSprayPosition.x, z - lastSprayPosition.z);
    if (hasLastLanding && airborne[slot + 3] === 0 && step < 40) {
      laying.half = airborne[slot + 4]!;
      laying.ramp = airborne[slot + 5]!;
      laying.peak = airborne[slot + 6]!;
      spray.paint(lastSprayPosition.x, lastSprayPosition.z, x, z, laying);
      laid = true;
    }
    lastSprayPosition.set(x, 0, z);
    hasLastLanding = true;
    airborneHead = (airborneHead + 1) % AIRBORNE;
    airborneCount -= 1;
  }
  if (laid) spray.upload(renderer);
  // The contract done: a new day starts from here (its autosave).
  // A contract already done (a crash or a save put its coverage back) is not paid again.
  if (!contractDone && spray.coverage >= 0.9) contractDone = !testing && campaign.done.includes(contractIndex);
  if (!contractDone && spray.coverage >= 0.9) {
    contractDone = true;
    const counted = contractPay(spray.contractHectares, spray.coverage, overlapCounted(spray.overlap, campaign.boost), spray.sensitiveCells, serviceNow().rate);
    // Last night's plate of the day (game/meals.ts): a sharp eye, smooth talk.
    // Flying Aero Brasa's plane once he has his own (game/fleet.ts): Dona Dulce keeps 20%.
    // Dona Ingrid (campanha-longa, 3): 30% more done to 95%; under 80%, she calls no more this season.
    const ingrid = contractIndex === SCHULTZ && !testing ? (counted.quality >= 0.95 ? 1.3 : 1) : 1;
    // Seu Takeda: 40% more when nothing fell on the horta and the plots are done to 90%.
    const fine = contractIndex === TAKEDA && !testing && spray.sensitiveCells === 0 && counted.quality >= 0.9;
    const takeda = fine ? 1.4 : 1;
    const pay = { quality: counted.quality, payment: Math.round(paymentWith(counted.payment, campaign.boost) * ingrid * takeda * (1 - rentOf(campaign.fleet))) };
    if (contractIndex === TAKEDA && !testing) {
      cockpit.toast(
        fine
          ? L('SEU TAKEDA: SERVIÇO FINO, A HORTA NEM SENTIU. PAGA 40% A MAIS.', 'SEU TAKEDA: FINE WORK, THE HORTA NEVER FELT IT. 40% MORE.')
          : L('SEU TAKEDA: PAGA O COMBINADO. MAS A HORTA SENTIU O CHEIRO.', 'SEU TAKEDA: PAYS WHAT WAS AGREED. BUT THE HORTA SMELLED IT.'),
        8,
      );
    }
    // The name in town rises with clean work (game/reputation.ts); the hiring test is no order.
    if (!testing && contractIndex !== TEST_CONTRACT && !freeMode) {
      const before = starsOf(campaign.name);
      campaign.name = afterContract(campaign.name, counted.quality);
      if (starsOf(campaign.name) > before) cockpit.toast(L(`NOME NA PRAÇA: ${starRow(campaign.name)}`, `NAME IN TOWN: ${starRow(campaign.name)}`), 8);
    }
    if (contractIndex === SCHULTZ && !testing) {
      if (counted.quality >= 0.95 && !campaign.milestones.includes('ingrid-boa')) campaign.milestones.push('ingrid-boa');
      if (counted.quality < 0.8) {
        campaign.milestones.push(`ingrid-saiu-${seasonOf(day.number).season}`);
        cockpit.say([L('DONA INGRID: FALHA DEMAIS.', 'DONA INGRID: TOO MANY GAPS.'), L('NESTA SAFRA, NÃO CHAMO MAIS.', "I WON'T CALL AGAIN THIS SEASON.")], 10, 'rosalia', 'preocupada');
      }
    }
    if (contractIndex === VIDAL && !testing && !campaign.milestones.includes('vidal-ajudado')) campaign.milestones.push('vidal-ajudado');
    // The test plot pays nothing and is no order of the round: the tutorial says what comes next.
    const testPlot = contractIndex === TEST_CONTRACT;
    // What the toast says came in: Seu Arlindo's part only, the rest in kind (QA 0.3.0).
    let paidLine = L(`CONTRATO CONCLUÍDO: ${reais(pay.payment)} NA COOPERATIVA`, `CONTRACT DONE: ${reais(pay.payment)} AT THE CO-OP`);
    if (testPlot) {
      if (!testing) passTest(campaign);
    } else if (!testing) {
      // Out of the round of orders: the board offers the next one back at the base.
      finishContract(campaign, contractIndex);
      if (contractIndex === BOA_ESPERANCA) {
        // Seu Arlindo pays part of it; the rest in kind, a pig and three sacks of rice (screen 14, back at the base).
        const cash = Math.round(pay.payment * cashShare(contractIndex));
        paidLine = L(`CONTRATO CONCLUÍDO: ${reais(cash)} E O RESTO EM ESPÉCIE`, `CONTRACT DONE: ${reais(cash)} AND THE REST IN KIND`);
        owe(ledger, L(`CONTRATO ${CONTRACTS[contractIndex]!.name.toUpperCase()} (PARTE)`, `CONTRACT ${CONTRACTS[contractIndex]!.name.toUpperCase()} (PART)`), cash);
        if (!campaign.milestones.includes('arlindo-pagou')) campaign.milestones.push('arlindo-pagou');
        // The VHF radio (game/parts.ts): the co-op hears him and pays at once.
        if (tuning.vhf) collect(ledger, day.number);
        cockpit.say([L(`SEU ARLINDO: ${reais(cash)} E O RESTO`, `SEU ARLINDO: ${reais(cash)} AND THE REST`), L('EM PORCO E ARROZ', 'IN PIG AND RICE')], 10, 'rosalia', 'rindo');
      } else {
        owe(ledger, L(`CONTRATO ${CONTRACTS[contractIndex]!.name.toUpperCase()}`, `CONTRACT ${CONTRACTS[contractIndex]!.name.toUpperCase()}`), pay.payment);
        if (tuning.vhf) {
          collect(ledger, day.number);
          cockpit.say([L('COOPERATIVA, NO VHF: PAGAMENTO', 'CO-OP, ON THE VHF: PAYMENT'), L(`DE ${reais(pay.payment)} JÁ NO CAIXA`, `OF ${reais(pay.payment)} IN THE CASH`)], 10, 'rosalia');
        } else cockpit.say([L('COOPERATIVA: PAGAMENTO', 'CO-OP: PAYMENT'), L(`DE ${reais(pay.payment)} LIBERADO`, `OF ${reais(pay.payment)} RELEASED`)], 10, 'rosalia');
      }
    }
    if (!testing && passTest(campaign)) cockpit.say([L('PASSOU! PODE VOLTAR,', 'PASSED! COME ON BACK,'), L('QUE A CARTEIRA É SUA.', 'THE LICENSE IS YOURS.')], 10, 'dulce', 'alegre');
    cockpit.toast(testPlot ? L('ÁREA DE TESTE COBERTA', 'TEST PLOT COVERED') : paidLine, 5);
    if (!testing && !testPlot) {
      // The day's number turns only with the day's receipt (nextDay). From noon
      // there is no time for another contract: back to base, and the day ends there.
      startDay();
      if (workDoneAfterContract(day.minutes)) {
        workDone = true;
        cockpit.say([L('SERVIÇO DO DIA FEITO!', "DAY'S JOB DONE!"), L('POUSA E VEM PRO HANGAR', 'LAND, COME TO THE HANGAR')], 10, 'rosalia');
      }
    }
  }

  // The strobes on the wingtips: a short flash a second.
  const flash = navLights.visible && elapsed % 1.1 < 0.08;
  for (const strobe of strobes) strobe.visible = flash;
  // A screen over the cockpit holds the radio: no line moves on or is spoken under it.
  const radioCovered = inHangar || photoNovel.open || title.open;
  if (radioCovered && !cockpit.radioHeld) audio?.hush();
  cockpit.radioHeld = radioCovered;
  updateCockpit(dt);
  // The hours in the air, for the licence.
  if (!aircraft.reading.onGround && !inHangar) campaign.flightSeconds += dt;
  // The sound: the lever, the air, the boom, the radio, the stall's horn.
  if (audio) {
    // Under a screen the new line waits: it is spoken when the cockpit is back.
    if (cockpit.radioLines !== heardLines && !cockpit.radioHeld) {
      heardLines = cockpit.radioLines;
      if (cockpit.radioOn) {
        audio.beep();
        // The line shows on the next draw: the murmur speaks it then.
        window.setTimeout(() => {
          const said = cockpit.radioSaid;
          if (cockpit.radioOn && !cockpit.radioHeld && said.text) audio?.sayOnRadio(said.who, said.text, plainText(said.text), RADIO_SPEAK_RATE);
        }, 200);
      }
    }
    const reading = aircraft.reading;
    audio.update(dt, {
      throttle: (targetSpeed - speeds.min) / (speeds.max - speeds.min),
      speed: reading.speed,
      spraying: boomOpen() && sprayTank > 0,
      coughing: smoke.coughing,
      rough: 1 - conservation / 3,
      staticLevel: defectsOf(conservation).radioStatic,
      radioOn: cockpit.radioOn,
      stalling: !reading.onGround && reading.speed * 3.6 < stallHornKmh(modelOf(campaign.model)) && reading.height > 3,
      quiet: inHangar || photoNovel.open || title.open,
      engineOn: aircraft.engineOn,
      height: reading.height,
      hour: day.minutes / 60,
      place: placeBelow(aircraft.position.x, aircraft.position.z),
      wind: Math.hypot(WIND.x, WIND.z),
      rain: rain.amount,
      onGround: reading.onGround,
      loudness: tuning.loudness,
      ...soundsNear(aircraft.position.x, aircraft.position.z),
      ...heard(dt),
    });
    updateMusic(dt);
  }
  // The 3D cabin: its panel takes the 2D one's place, and the view the whole window.
  cabin3dShown = cameraMode === 'cockpit' && cabinMode === '3d' && !inHangar;
  if (cockpit.setPanelOff(cabin3dShown)) frameCamera();
  cabin3d.update(dt, cabin3dShown, {
    eye: cabinEye.copy(aircraft.position).addScaledVector(aircraft.forward(cabinForward), 2.4).addScaledVector(aircraft.up(cabinUp), 1.1),
    quaternion: aircraft.quaternion,
    stickRoll: cockpitState.stickRoll,
    stickPitch: cockpitState.stickPitch,
    throttle: (targetSpeed - speeds.min) / (speeds.max - speeds.min),
    canvasWidth: cockpit.panelCanvas.width,
    blockX: cockpit.panelBlockX,
    jolt: shaking,
    engine: aircraft.engineOn,
    radio: settings.music,
  });
  cabin.update(cameraMode === 'cockpit' && cabinOn && !inHangar, {
    yaw: rig.freeLook.yaw,
    pitch: rig.freeLook.pitch,
    stickRoll: cockpitState.stickRoll,
    stickPitch: cockpitState.stickPitch,
    scale: cockpit.scale,
    panelHeight: PANEL_H,
  });
  zone.classList.toggle('locked', held.has('z'));

  // Hitting a building is a crash too: the aircraft goes back to the circuit.
  if (obstacles.length > 0 && aircraft.notice === 0) {
    for (const box of obstacles) {
      if (Math.abs(aircraft.position.x - box.x) > box.halfX + 1.5) continue;
      if (Math.abs(aircraft.position.z - box.z) > box.halfZ + 1.5) continue;
      if (aircraft.position.y - terrainHeightAt(box.x, box.z) > box.top) continue;
      aircraft.crash();
      break;
    }
  }
  // The power line's wires: as hard as a pole.
  if (aircraft.notice === 0 && town.wireHit(aircraft.position.x, aircraft.position.y, aircraft.position.z)) aircraft.crash();
  // The eucalyptus rows: into the crowns is a crash.
  if (aircraft.notice === 0 && windbreaks.hit(aircraft.position.x, aircraft.position.y, aircraft.position.z)) aircraft.crash();
  plane.position.copy(aircraft.position);
  plane.quaternion.copy(aircraft.quaternion);
  sitOnTail(plane, aircraft.reading, dt);
  // The worn airframe shakes: a buzz with the throttle and a jolt now and then.
  // The rain's gusts shake it too.
  const bumpy = shakeWith(aircraft.vibration + (aircraft.reading.onGround ? 0 : 0.9 * rain.amount), campaign.boost);
  shaking = shake(aircraft.shakeTime, bumpy, aircraft.reading.throttle);
  if (bumpy > 0) {
    plane.position.add(shakeOffset.set(shaking.x, shaking.y, shaking.z).applyQuaternion(plane.quaternion));
    plane.rotateZ(-shaking.roll);
    plane.rotateX(-shaking.pitch);
  }
  animateAircraft(plane, posed ?? aircraft.reading, dt, aircraft.engineOn);
  plane.updateMatrixWorld();
  wearFrame(plane);
  smoke.update(dt, plane, WIND);
  cabinSmoke.update(dt, plane, WIND);
  landingCard.update(dt);
  airport.update(aircraft.wind, aircraft.position, elapsed);
  // The arrow over the parking square, bobbing, while there is a taxi to do.
  parking.arrow.visible = taxiToHangar && aircraft.reading.onGround && !inHangar;
  if (parking.arrow.visible) {
    parking.arrow.position.y = terrainHeightAt(PARKING.x, PARKING.z) + 7 + Math.sin(elapsed * 3) * 0.8;
    parking.arrow.rotation.y = elapsed * 1.5;
  }
  dust.update(dt);
  // Under a cloud the sun is weaker: on the plane's shadow and in the cabin.
  const planeLight = 1 - clouds.shadeAt(aircraft.position.x, aircraft.position.y, aircraft.position.z);
  shadow.update(aircraft.position, aircraft.forward(shadowForward), aircraft.reading.bank, sunDirection, planeLight);
  cabin3d.setLight(planeLight * (1 - 0.5 * rain.amount));
  rainGlass.update(dt, rain.amount, aircraft.reading.speed, cockpit.glassBottom);

  rig.update(aircraft, cameraMode, dt);
  // The view takes the shaking too, less of it from the chase seat, and as much as the comfort setting lets it.
  if (bumpy > 0 && cameraShake > 0) {
    const k = cameraShake * (cameraMode === 'cockpit' ? 1 : 0.6);
    camera.position.addScaledVector(camera.up, shaking.y * k);
    camera.rotateZ(shaking.roll * 0.4 * k);
    camera.rotateX(shaking.pitch * k);
  }
  camera.updateMatrixWorld();
  sky.follow(camera);
  // The aim circle and the nose cross, where they fall on the screen. When the
  // circle sits on the cross, the aircraft has arrived where the pilot points.
  placeMarker(reticle, aircraft.aimDirection(aimPoint).multiplyScalar(400).add(aircraft.position));
  // Beside the aim: the boom's height, low or spraying.
  heightRuler.update(
    sprayEffects.height,
    !aircraft.reading.onGround && !inHangar,
    boomOpen(),
    parseFloat(reticle.style.left) || 0,
    parseFloat(reticle.style.top) || 0,
    // Under the clipboard (open, or a glance at the map) the ruler would draw over the paper. Off
    // unless the MENU's GUIAS NA TELA is on: the panel has the radio altimeter and the light bar.
    settings.guides && reticle.style.display !== 'none' && !clipboard.open,
  );
  placeMarker(zone, aimPoint.copy(aircraft.position).addScaledVector(aircraft.forward(), 400));
  if (debugView) {
    camera.position.set(debugView.x, debugView.y, debugView.z);
    camera.up.set(0, 1, 0);
    camera.lookAt(debugView.tx, debugView.ty, debugView.tz);
  }
  camera.updateMatrixWorld();
  projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projection);

  terrain.update(camera, frustum);
  vegetation.update(camera, frustum);
}

const cockpitState = {
  speed: 0, height: 0, bank: 0, pitch: 0, heading: 0, x: 0, z: 0, windX: 0, windZ: 0, windFrom: 0,
  spraying: false, calda: 1, fuel: 1, throttle: 0, stickRoll: 0, stickPitch: 0, targetSpeed: 64, coverage: 0, overlap: 0, driftOff: 0, boomHeight: 0, onGround: true,
  elastic: false, lights: false, engineOn: true, musicOn: false, crashed: false, bearing: 0, distance: 0, landing: null as { sink: number; height: number } | null, clock: '06:00',
};
let elasticShown = false;

/** The pixel HUD and the paper map read the flight; they redraw only what changed. */
function updateCockpit(dt: number): void {
  const p = aircraft.position;
  const reading = aircraft.reading;
  const s = cockpitState;
  s.speed = reading.speed;
  s.height = p.y - terrainHeightAt(p.x, p.z) - 1.2;
  s.bank = reading.bank;
  s.pitch = reading.climb;
  s.heading = Math.atan2(aircraft.forward().x, aircraft.forward().z);
  s.x = p.x;
  s.z = p.z;
  s.windX = WIND.x;
  s.windZ = WIND.z;
  s.windFrom = windFrom;
  s.spraying = boomOpen() && sprayTank > 0;
  s.calda = sprayTank;
  s.fuel = fuel;
  s.throttle = (targetSpeed - speeds.min) / (speeds.max - speeds.min);
  s.targetSpeed = targetSpeed;
  // The stick shows what is being asked of the aircraft, by the instructor, the keys or the elastic.
  s.stickRoll = reading.rollRate / 1.7 + shaking.stickX;
  s.stickPitch = reading.pitchRate / 0.6 + shaking.stickY;
  s.coverage = spray.coverage;
  s.overlap = spray.overlap;
  s.driftOff = spray.driftOff;
  s.boomHeight = sprayEffects.height;
  s.onGround = reading.onGround;
  s.elastic = aircraft.elastic !== null;
  s.lights = navLights.visible;
  s.engineOn = aircraft.engineOn;
  s.musicOn = settings.music;
  s.crashed = aircraft.notice > 0;
  s.clock = clockText();
  // The landing gauge: low, in the air, lined up with a strip (within 120 m of its line, heading
  // along it within 30°, up to 1.2 km before its end) and the boom shut. Near a strip and nothing
  // more had it over the T1 all through the spraying (the owner, 12/12).
  const ahead = aircraft.forward();
  const linedUp = STRIPS.some((strip) => {
    const length = Math.hypot(strip.to.x - strip.from.x, strip.to.z - strip.from.z);
    const ux = (strip.to.x - strip.from.x) / length;
    const uz = (strip.to.z - strip.from.z) / length;
    const rx = p.x - (strip.from.x + strip.to.x) / 2;
    const rz = p.z - (strip.from.z + strip.to.z) / 2;
    const along = rx * ux + rz * uz;
    const across = Math.abs(rx * uz - rz * ux);
    const aligned = Math.abs(ahead.x * ux + ahead.z * uz) / Math.max(1e-6, Math.hypot(ahead.x, ahead.z)) > Math.cos(Math.PI / 6);
    return aligned && across < 120 && Math.abs(along) < length / 2 + 1200;
  });
  s.landing = !reading.onGround && reading.height < 60 && linedUp && !boomOpen() ? { sink: -reading.vertical, height: reading.height } : null;
  // Coming down too fast, near the ground: the radio says so (the card beside the aim is gone; the
  // sink is on the radio altimeter's foot now).
  if (s.landing && s.landing.height < 30 && s.landing.sink > TOUCH.goodSink && elapsed - sinkWarnedAt > 5) {
    sinkWarnedAt = elapsed;
    cockpit.say([L('DESCENDO RÁPIDO, BRASA...', 'SINKING FAST, BRASA...'), L('LEVANTA ESSE NARIZ!', 'GET THAT NOSE UP!')], 3, 'rosalia');
  }
  s.bearing = Math.atan2(TARGET.x - p.x, TARGET.z - p.z);
  s.distance = Math.hypot(TARGET.x - p.x, TARGET.z - p.z);
  // Before chapter 4 the flaggers show the swath; from it, the GPS light bar (owner, 12/12).
  cockpit.gps = chapterOf(storyFacts()).n >= 4;
  cockpit.update(dt, s);
  flaggers.update(dt, cockpit.swathEnds, !inHangar && !cockpit.gps, aircraft.position);
  // ASSISTÊNCIA: the way to fly, from the take-off down the strip on; with the work done or
  // the tank dry, onto the strip's final.
  // On the ground only on a strip (the take-off's line down it) or rolling.
  const assisting = settings.assist && !inHangar && (!reading.onGround || reading.speed > 8 || onStrip(p.x, p.z));
  if (assisting) assistPath.update({ me: { x: p.x, z: p.z, heading: s.heading }, onGround: reading.onGround, height: s.height, swath: cockpit.swathGuide, land: contractDone || sprayTank <= 0.01, strips: STRIPS });
  const floorAt = (x: number, z: number): number => terrainHeightAt(x, z) + cropTopAt(x, z);
  // Through an arch since the last frame: the hand may take its line (the arches as they stood then).
  // Two in a row, inside, of the same line (owner, 15/12: "ele deveria acertar os dois primeiros pq ai garantimos que
  // o avião não está vindo numa diagonal"); one passed beside starts the count again.
  const passed = assisting && !reading.onGround ? assistTrail.through(assistFrom, p) : null;
  if (passed) {
    assistCount = passed.inside ? (passed.line === assistPending ? assistCount + 1 : 1) : 0;
    assistPending = passed.line;
    if (assistCount >= ASSIST_GATES) assistLine = passed.line;
  }
  assistFrom.copy(p);
  assistTrail.update(assisting ? assistPath.points : null, p, terrainHeightAt, floorAt, elapsed);
  // Along the line of the arches (the approach and the swath, or the final), once flown through two of them, while
  // within ASSIST_NEAR m of it and heading its way; before the first arch, or turned away, it is the player's.
  const carrot = assisting && !reading.onGround && !aircraft.autopilot && !aircraft.elastic && !held.has('c') ? assistPath.lineCarrot({ x: p.x, z: p.z, heading: s.heading }, ASSIST_AHEAD, ASSIST_NEAR, SHOWN) : null;
  // PILOTO: the arches show the way, and never take it (owner, 16/12: "no modo piloto os retângulos não assumem o
  // controle, se por acaso o jogador os ligar").
  assistOnLine = settings.difficulty === 'pia' && carrot !== null && lineKey(carrot) === assistLine;
  if (carrot && assistOnLine && !(carrot.kind === 'final' && s.height < 12)) {
    // The aircraft's middle where the ball is: the boom under it at the ball's height.
    const y = markHeight(carrot, p.y, terrainHeightAt, floorAt) + 1.2;
    // Into the wind, as the test pilot does, or the aircraft drifts off the line.
    const yaw = crabbed(Math.atan2(carrot.x - p.x, carrot.z - p.z), aircraft.wind, reading.speed);
    // The height over a shorter reach than the way: it holds the arches' height firmly.
    const pitch = Math.atan2(y - p.y, 70);
    const hand = THREE.MathUtils.clamp((elapsed - mouseAt - ASSIST_WAIT) / 1.2, 0, 1) * Math.min(1, dt * ASSIST_RATE);
    if (hand > 0) aircraft.steer(Math.atan2(Math.sin(yaw - aircraft.aim.yaw), Math.cos(yaw - aircraft.aim.yaw)) * hand, (pitch - aircraft.aim.pitch) * hand);
  }
  paperMap.update(p.x, p.z, s.heading);
  clipboard.update(dt);
  // The elastic let go (a key on the stick, a crash): the prompt comes back.
  if (s.elastic !== elasticShown) {
    elasticShown = s.elastic;
    updatePrompt();
  }
}

/**
 * The radio's balloon (game/radio-bubble.ts): each new line on the radio pops one up a little
 * above the panel, with the whole text; it waits under the clipboard, the pause and any screen.
 */
const radioBubble = new RadioBubble();
let bubbleLines = -1;
function updateBubble(dt: number): void {
  if (!cockpit.radioOn) radioBubble.clear();
  if (cockpit.radioLines !== bubbleLines && !cockpit.radioHeld) {
    // The first line of a session is not news: only lines said after the start pop up.
    const first = bubbleLines < 0;
    bubbleLines = cockpit.radioLines;
    // As the murmur: the line shows on the next draw, a moment later.
    if (!first && cockpit.radioOn) window.setTimeout(() => radioBubble.show(cockpit.radioSaid), 200);
  }
  const hidden = cockpit.radioHeld || clipboard.open || paused || title.open || photoNovel.open || inHangar;
  const anchor = cockpit.radioAnchor;
  radioBubble.update(dt, hidden, anchor.x, anchor.bottom, anchor.scale);
}

function frameStep(): void {
  const now = performance.now();
  const raw = Math.max(0.0001, (now - clock.last) / 1000);
  clock.last = now;
  const dt = Math.min(0.1, raw);

  pauseScreen.available = canPause();
  if (paused && !canPause()) setPaused(false);
  if (!paused && !clipboardHolds()) updateWorld(dt);
  // The world stands still under the clipboard; the clipboard itself (its notes) does not.
  else if (!paused) {
    clipboard.update(dt);
    // The world stands still, so nothing else puts the ruler away.
    heightRuler.hide();
  }
  updateBubble(paused || clipboardHolds() ? 0 : dt);
  updateDark();
  // The title covers the view in black: the world under it is not drawn, and the
  // title's buttons answer the mouse at once (the owner, 19/12: the hover was slow).
  if (!title.open) look.render(scene, camera);

  const ms = raw * 1000;
  average += (ms - average) * 0.1;
  worst = Math.max(worst, ms);
  worstWindow += dt;
  if (worstWindow > 2) {
    worstWindow = 0;
    worst *= 0.5;
  }

  lastHud += dt;
  if (lastHud > 0.2) {
    lastHud = 0;
    hud.update(readState());
    parkedPlanes.set(parkedToday());
  }
}

/**
 * The game's loop. The next frame is asked for first, and a frame that throws is
 * reported, not fatal: one error used to end the loop and leave the game frozen (14/12).
 */
const frameErrors = new Set<string>();
function frame(): void {
  requestAnimationFrame(frame);
  try {
    frameStep();
  } catch (error) {
    const key = String(error);
    // Each kind once in the console, not sixty times a second.
    if (!frameErrors.has(key)) {
      frameErrors.add(key);
      console.error('frame failed; the game goes on', error);
    }
  }
}

function readState(): HudState {
  return {
    fps: 1000 / Math.max(average, 0.001),
    ms: average,
    worstMs: worst,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    vegetation: {
      tiles: vegetation.stats.tiles,
      instances: vegetation.stats.instances,
      triangles: vegetation.stats.triangles,
      byBand: vegetation.stats.byBand,
      queued: vegetation.stats.queued,
      inFlight: vegetation.stats.inFlight,
      buildMs: vegetation.stats.buildMs,
    },
    terrain: {
      tiles: terrain.stats.tiles,
      triangles: terrain.stats.triangles,
      pending: terrain.stats.pending,
      buildMs: terrain.stats.buildMs,
    },
    altitude: aircraft.position.y,
    speed: aircraft.reading.speed,
    targetSpeed,
    tank: sprayTank,
    covered: spray.hectares,
    coverage: spray.coverage,
    contract: CONTRACTS[contractIndex]!.name,
    overlap: spray.overlap,
    windSpeed: Math.hypot(WIND.x, WIND.z),
    windLabel: windLabel(),
    heading: Math.atan2(aircraft.forward().x, aircraft.forward().z),
    bearing: Math.atan2(TARGET.x - aircraft.position.x, TARGET.z - aircraft.position.z),
    distance: Math.hypot(TARGET.x - aircraft.position.x, TARGET.z - aircraft.position.z),
    spraying: boomOpen(),
    autopilot: aircraft.autopilot || aircraft.elastic !== null,
    crashed: aircraft.notice > 0,
    camera: cameraMode,
    conservation: `${conservation} · ${CONSERVATION_NAMES[conservation].toLowerCase()} · sacudida da câmera ${Math.round(cameraShake * 100)}%`,
    seed,
    density,
    bands: [CROP_FAR, TREE_FAR, 0],
  };
}

// The automation's reading of the spike: a testing tool, not in a release unless ?debug=1 (env.ts).
if (DEV_TOOLS) Object.assign(window, {
  __brasas: {
    state: readState,
    vegetationStats: () => ({ ...vegetation.stats }),
    /** The scene, for inspection from the console. */
    scene,
    /** How the world was loaded: baked or from the cache, how long, how big; and the JS heap. */
    world: () => ({
      ...worldReport,
      heapMB: (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
        ? Math.round((performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1e6)
        : null,
    }),
    aircraft,
    setDensity: (value: number) => {
      density = Math.max(0, Math.min(1, value));
      vegetation.setDensity(density);
    },
    setAutopilot: (value: boolean) => {
      aircraft.autopilot = value;
    },
    /** Where this frame's product will land, and the aircraft and camera now (drift checks). */
    sprayProbe: () => ({
      aircraft: aircraft.position.toArray(),
      velocity: aircraft.velocity.toArray(),
      landing: { ...sprayEffects.landing },
      camera: camera.position.toArray(),
      wind: { ...WIND, from: windFrom, kmh: windSpeed * 3.6 },
    }),
    /** The dose laid in the coverage raster at a world point, 1/128ths of a full dose. */
    doseAt: (x: number, z: number) => spray.doses[Math.floor((z + 4096) / 4) * 2048 + Math.floor((x + 4096) / 4)] ?? 0,
    /** A world point on the screen, in CSS pixels. */
    project: (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return [((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight];
    },
    /** The service area: outside it or not, the seconds left, how many times the aircraft was lost. */
    boundary: () => ({ ...boundary, dark: darkNow(), half: FLIGHT_HALF }),
    /** Picks the contract, 0..4, as the keys 1 to 5 do; returns its name. */
    setContract: (index: number) => {
      setContract(index);
      return CONTRACTS[contractIndex]!.name;
    },
    /** The coverage of every talhão, 0..1, by farm/field. */
    talhoes: () =>
      Object.fromEntries(CONTRACT_FIELDS.map((field, at) => [fieldKey(field), spray.tally.coverage([at + 1])])),
    setCamera: (mode: CameraMode) => {
      cameraMode = mode;
    },
    /** Presses or releases a key from a test. */
    setKey: (key: string, down: boolean) => {
      if (down) held.add(key.toLowerCase());
      else held.delete(key.toLowerCase());
    },
    /** Moves the aim as the mouse would: a heading change (radians, positive left) and an elevation change (radians). */
    steer: (heading: number, climb: number) => {
      aircraft.autopilot = false;
      aircraft.steer(heading, climb);
    },
    setThrottle: (value: number) => {
      targetSpeed = Math.max(speeds.min, Math.min(speeds.max, value));
    },
    /** The elastic: engage (true) or let go (false), as P does; returns whether it holds. */
    elastic: (value?: boolean) => {
      if (value === undefined || value !== (aircraft.elastic !== null)) toggleElastic();
      return aircraft.elastic ? { ...aircraft.elastic } : null;
    },
    /** The HUD's cost: the last frame and the average, ms, and the redraws of the last frame. */
    cockpit: () => ({ ...cockpit.stats, averageMs: cockpit.averageMs, scale: cockpit.scale, panelHeight: cockpit.panelHeight }),
    /** The help layer, as F1 does: up (true), down (false) or toggled; returns whether it is up. */
    help: (value?: boolean) => cockpit.toggleHelp(value),
    /**
     * A touchdown flown on purpose: the aircraft at `height` m over a point of
     * `surface` ('strip' on Aero Brasa, or the first 'open' or 'hazard' point
     * found near the Kaminski farm with 250 m of the same ahead), heading
     * `heading` (default west, down Aero Brasa), at `speed`, the aim `pitch`
     * down; the wind held at `wind`. Runs until it stops, flies off or the day
     * is put back, and says what happened.
     */
    touchTest: async (options: { crab?: boolean; kind?: number; surface?: Surface; height?: number; speed?: number; pitch?: number; wind?: { x: number; z: number }; lever?: number; seconds?: number; load?: number }) => {
      const surface = options.surface ?? 'strip';
      const heading = -Math.PI / 2;
      let x = 380;
      let z = -1400;
      if (surface !== 'strip') {
        let found = false;
        const far = surface === 'hazard' ? 3000 : 1400;
        for (let r = 0; r < far && !found; r += 40) {
          for (let a = 0; a < Math.PI * 2 && !found; a += 0.3) {
            const cx = (surface === 'hazard' ? 0 : -900) + Math.cos(a) * r;
            const cz = (surface === 'hazard' ? 0 : -1100) + Math.sin(a) * r;
            let ok = true;
            for (let d = surface === 'hazard' ? 100 : -120; d <= (surface === 'hazard' ? 200 : 250) && ok; d += 10) {
              ok = surfaceAt(cx - d, cz) === surface;
              const ix = Math.floor((cx - d + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
              const iz = Math.floor((cz + FIELD_MAP_HALF) / ((2 * FIELD_MAP_HALF) / fieldMap.size));
              const kind = fieldMap.kinds[iz * fieldMap.size + ix] ?? 0;
              if (ok && options.kind !== undefined) ok = kind === options.kind;
              if (ok) ok = !obstacles.some((box) => Math.hypot(box.x - (cx - d), box.z - cz) < 60);
            }
            if (ok) {
              x = cx + 120;
              z = cz;
              found = true;
            }
          }
        }
        if (!found) return { error: `no ${surface} ground found` };
      }
      if (clipboard.open) toggleClipboard(false);
      windHold = options.wind ?? { x: 0, z: 0 };
      updateWind(elapsed);
      sprayTank = options.load ?? 0.2;
      const speed = options.speed ?? 50;
      aircraft.placeAt(x, terrainHeightAt(x, z) + SPRAYER_INSTRUCTOR.gearHeight + (options.height ?? 4), z, heading, false, speed);
      aircraft.aim.pitch = options.pitch ?? -0.04;
      aircraft.aim.yaw = heading;
      aircraft.damage = [];
      targetSpeed = speeds.min + (options.lever ?? 0) * (speeds.max - speeds.min);
      const startDamage = aircraft.damage.length;
      const events: string[] = [];
      let sink = 0;
      let touchAt: number[] | null = null;
      const keep = aircraft.events;
      const dt = 1 / 60;
      const limit = (options.seconds ?? 40) / dt;
      let reset = false;
      for (let frame = 0; frame < limit; frame += 1) {
        // Read the events before the game answers them.
        const before = aircraft.events.length;
        aircraft.lever = (targetSpeed - speeds.min) / (speeds.max - speeds.min);
        // A pilot who crabs into the wind down the centreline, and kicks it straight on the wheels.
        if (options.crab) aircraft.aim.yaw = aircraft.reading.onGround ? heading : crabbed(heading + Math.atan2(aircraft.position.z - z, 300) * -1, WIND, aircraft.reading.speed);
        const was = aircraft.reading.vertical;
        updateWorld(dt);
        void before;
        if (aircraft.reading.onGround && touchAt === null) {
          touchAt = [Math.round(aircraft.position.x), Math.round(aircraft.position.z)];
          sink = -was;
        }
        if (lastEvents.length > 0) events.push(...lastEvents);
        if (events.some((event) => event.startsWith('crash'))) {
          reset = true;
          break;
        }
        if (aircraft.reading.stopped) break;
        if (frame % 120 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      }
      void keep;
      windHold = null;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const p = aircraft.position;
      const truck = TRUCKS[0]!;
      return {
        surface,
        start: [Math.round(x), Math.round(z)],
        events,
        sink: Math.round(sink * 100) / 100,
        touchAt,
        offAxis: touchAt ? Math.round(Math.abs(p.z - -1400) * 10) / 10 : null,
        stopped: aircraft.reading.stopped,
        offField: aircraft.reading.offField,
        damage: aircraft.damage.slice(startDamage),
        tow: photoNovel.open,
        dayReset: reset && Math.hypot(p.x - truck.stand.x, p.z - truck.stand.z) < 2,
        at: [Math.round(p.x), Math.round(p.z)],
      };
    },
    /** The tow played through, as clicking the photo-novel does. */
    finishTow: () => {
      for (let i = 0; i < 5 && photoNovel.open; i += 1) photoNovel.next();
      const p = aircraft.position;
      const truck = TRUCKS[0]!;
      return { open: photoNovel.open, atBase: Math.hypot(p.x - truck.stand.x, p.z - truck.stand.z) < 2, minutes: Math.round(day.minutes) };
    },
    /** A take-off run from the truck: full lever, the aim `pitch` up; the run's length to the wheels leaving. */
    takeoffTest: async (options: { load?: number; conservation?: number; wind?: { x: number; z: number } }) => {
      if (options.conservation !== undefined) setConservation(options.conservation);
      windHold = options.wind ?? { x: 0, z: 0 };
      updateWind(elapsed);
      parkAtBase();
      aircraft.damage = [];
      sprayTank = options.load ?? 1;
      const start = aircraft.position.clone();
      targetSpeed = speeds.max;
      aircraft.aim.pitch = 0.1;
      const dt = 1 / 60;
      let run = -1;
      let side = 0;
      for (let frame = 0; frame < 60 / dt; frame += 1) {
        updateWorld(dt);
        side = Math.max(side, Math.abs(aircraft.position.z - start.z));
        if (lastEvents.some((event) => event.startsWith('crash'))) break;
        if (!aircraft.reading.onGround) {
          run = Math.hypot(aircraft.position.x - start.x, aircraft.position.z - start.z);
          break;
        }
      }
      windHold = null;
      return { run: Math.round(run), speed: Math.round(aircraft.reading.speed * 10) / 10, rotation: Math.round((aircraft.flying.minSpeed + 4) * 10) / 10, side: Math.round(side * 10) / 10 };
    },
    /** Stopped by the truck: fill, as F does, and run until it is full. */
    fillTest: async () => {
      parkAtBase();
      sprayTank = 0;
      fuel = 0.4;
      toggleFill();
      const dt = 1 / 60;
      let time = 0;
      while (filling && time < 30) {
        updateWorld(dt);
        time += dt;
      }
      return { seconds: Math.round(time * 10) / 10, calda: sprayTank, fuel };
    },
    /** The hangar: what is open, and a place used as a click does (game/hangar.ts). */
    hangar: (place?: HangarPlace) => {
      if (place) hangar.use(place);
      return { inHangar, open: hangar.open, scene: hangar.scene, sheet: hangar.sheetName, clipboard: clipboard.open, tab: clipboard.tab, clock: clockText(), day: day.number, calda: sprayTank, onGround: aircraft.reading.onGround };
    },
    /** The place's screen up (game/place-sheets.ts); with a label, presses that button. */
    sheet: (label?: string | null) => (label ? hangar.pressSheetButton(label) : hangar.sheetName),
    /** The clock set to `minutes` since midnight (the tests). */
    clock: (minutes: number) => {
      day.minutes = minutes;
      return clockText();
    },
    /** The cockpit camera with the head turned `yaw`/`pitch` degrees (the tests' captures of the cabin). */
    cabinLook: (yaw: number, pitch = 0) => {
      cameraMode = 'cockpit';
      rig.freeLook.yaw = THREE.MathUtils.clamp((yaw * Math.PI) / 180, -CABIN_YAW, CABIN_YAW);
      rig.freeLook.pitch = THREE.MathUtils.clamp((pitch * Math.PI) / 180, -CABIN_PITCH, CABIN_PITCH);
      held.add('c');
      return { yaw: rig.freeLook.yaw, pitch: rig.freeLook.pitch };
    },
    /**
     * Puts the aircraft in the air at the start of a talhão's middle pass, heading
     * along it, `boomHeight` m over the crop, at working speed: a player's pass,
     * for the tests that then press the real keys.
     */
    placeOverField: (key = 'kaminski/T1', boomHeight = 5) => {
      const at = CONTRACT_FIELDS.findIndex((item) => fieldKey(item) === key);
      if (at < 0) return null;
      const plan = planPasses(CONTRACT_FIELDS[at]!.points, 2 * SWATH_HALF);
      const offset = plan.lines[Math.floor(plan.lines.length / 2)]!;
      const x = plan.origin.x + plan.across.x * offset - plan.along.x * 60;
      const z = plan.origin.z + plan.across.z * offset - plan.along.z * 60;
      const heading = Math.atan2(plan.along.x, plan.along.z);
      const y = terrainHeightAt(x, z) + boomHeight + 1 + 1.1;
      aircraft.placeAt(x, y, z, heading, false, 55);
      aircraft.autopilot = false;
      rig.update(aircraft, cameraMode, 1);
      return { x, y, z, heading, along: plan.along };
    },
    /** The approach lamps per end (09, 27), outermost first: 'w' white, 'r' red, '-' off. */
    papi: (x?: number, y?: number, z?: number) => {
      if (x !== undefined && y !== undefined && z !== undefined) airport.update(WIND, new THREE.Vector3(x, y, z), elapsed);
      return airport.lamps.map((set) => set.join(''));
    },
    /** Where the aircraft is, its heading and speed, on the wheels or not (the taxi tests). */
    where: () => {
      const f = aircraft.forward();
      return { x: aircraft.position.x, z: aircraft.position.z, heading: Math.atan2(f.x, f.z), aim: aircraft.aim.yaw, offField: aircraft.reading.offField, surface: surfaceAt(aircraft.position.x, aircraft.position.z), speed: aircraft.reading.speed, stopped: aircraft.reading.stopped, onGround: aircraft.reading.onGround, inHangar, taxi: taxiToHangar, parking: inParking() };
    },
    /** The touchdown's stamp, shown as a landing would (the captures). */
    stamp: (touch: 'macio' | 'firme' | 'duro' | 'quicou') => landingCard.show(touch, '1,0 M/S'),
    /** The pause: set it (true/false) or read it. */
    pause: (value?: boolean) => {
      if (value !== undefined) setPaused(value);
      return paused;
    },
    /** The title screen: open, or a button pressed ('continuar', 'novo', 'comecar'). */
    title: (button?: 'continuar' | 'novo' | 'comecar') => {
      // A button pressed from the notice: the notice put away first.
      if (button && photoNovel.open && !title.open) photoNovel.finish();
      if (button) title.choose(button);
      return title.open;
    },
    /** The quality setting, live (game/settings.ts): 'baixa', 'media' or 'alta'. */
    quality: (quality: 'baixa' | 'media' | 'alta') => {
      settings.quality = quality;
      applyQuality();
      return { pixel: look.scale, shadow: shadow.mesh.visible, tilt: look.tilt };
    },
    /** The MENU's EFEITO MAQUETE (tilt-shift), on or off; returns the blur in use (0 off the high quality). */
    diorama: (value?: boolean) => {
      if (value !== undefined) settings.diorama = value;
      applyQuality();
      return look.tilt;
    },
    /** Opens or closes the clipboard on its MAPA tab. */
    map: (value?: boolean) => {
      toggleClipboard(value ?? !clipboard.open, 'mapa');
      return paperMap.open;
    },
    /** The clipboard: open on a tab ('os', 'mapa', 'menu', 'salvar') or closed (false); returns the tab open, or null. */
    clipboard: (tab?: ClipboardTab | false) => {
      if (tab === false) toggleClipboard(false);
      else if (tab) toggleClipboard(true, tab);
      return clipboard.open ? clipboard.tab : null;
    },
    /** The save slots: save to one, load one, or list them (savedAt, contract). */
    saveGame: (slot: number) => saveGame(slot),
    loadGame: (slot: number) => loadGame(slot),
    slots: () => readSlots(storage).map((slot) => (slot ? { savedAt: slot.savedAt, contract: slot.contract, conservation: slot.conservation, onGround: slot.aircraft.onGround } : null)),
    lights: () => {
      toggleLights();
      return navLights.visible;
    },
    /** The aircraft's state of conservation, 0 (rusted) to 3 (new): sets it, if given, and returns it. */
    conservacao: (value?: number) => (value === undefined ? conservation : setConservation(value)),
    /** The day's showers and the rain at the plane; `minutes` sets the clock first. */
    chuva: (minutes?: number) => {
      if (minutes !== undefined) day.minutes = minutes;
      return { amount: rain.amount, storm: rain.storm, showers: rain.showers, at: rain.showers.map((s) => clouds.centre(s.cloud, aircraft.position).toArray()) };
    },
    /** The day's weather (world/weather.ts); `dayNumber` jumps the calendar there first (a test: the books are not touched). */
    tempo: (dayNumber?: number) => {
      if (dayNumber !== undefined) day.number = dayNumber;
      if (day.number !== weatherDay) applyWeatherDay();
      return { day: day.number, date: calendarDate(day.number), ...weather, clouds: clouds.clouds.length, plane: aircraft.position.toArray().map(Math.round), season: FIELD_SEASON.uSeason.value.map((v) => v.toArray().map((n) => Math.round(n * 100) / 100)) };
    },
    /**
     * The days without flying (game/off-days.ts). With no argument: the season's mornings
     * that would bring one, played in order from day 1 as the rules allow (nothing changes).
     * With `play`: that event's frames now (Seu Ozias's fix applies), as on a morning.
     */
    /** The flaggers (world/flaggers.ts): where Tião and Neném stand, and whether they are out. */
    bandeirinhas: () => ({ gps: cockpit.gps, ends: cockpit.swathEnds, spots: flaggers.spots }),
    /**
     * The soundtrack (game/music.ts): the mood asked for, what plays, the tracks loaded.
     * `silence` (seconds) fills the missing tracks with silence, to watch the rules with no files.
     */
    musica: (silence?: number) => {
      if (silence && audio) audio.silentMusic(silence);
      return { want: musicWant, playing: audio?.musicPlaying ?? null, tracks: audio?.musicTracks ?? [] };
    },
    semana: (play?: OffDay) => {
      if (play) {
        photoNovel.play(offDayMorning(play, day.number), () => undefined);
        return { played: play, damage: [...aircraft.damage] };
      }
      const had: string[] = [];
      const plan: { day: number; date: string; event: OffDay; special: string | null }[] = [];
      for (let n = 1; n <= 40; n += 1) {
        const w = seasonWeather(n, gameDate).at(-1)!;
        const d = gameDate(n);
        const event = offDayFor({ day: n, year: d.year, month: d.month, date: d.day, kind: w.kind, special: w.special, licence: true, damages: 1 }, had);
        if (event) {
          had.push(offDayKey(event, seasonYear(d.year, d.month), n));
          plan.push({ day: n, date: calendarDate(n), event, special: w.special });
        }
      }
      return plan;
    },
    /** How much of the shaking the camera takes, 1, 0.5 or 0: sets it, if given, and returns it. */
    sacudida: (value?: number) => (value === undefined ? cameraShake : setCameraShake(value)),
    /** The tanks, 0..1. */
    /** The tanks; `setFuel` sets the fuel (0..1), to try the dry tank. */
    tanks: (setFuel?: number) => {
      if (setFuel !== undefined) fuel = Math.max(0, Math.min(1, setFuel));
      return { fuel, calda: sprayTank, boom: boomOpen(), engine: aircraft.engineOn };
    },
    /** The photo-novel now: the panel, the face, whether it types (null when closed). */
    novel: (panels?: Panel[]) => {
      if (panels) photoNovel.play(panels, () => undefined);
      return photoNovel.open ? photoNovel.state : null;
    },
    /** The aircraft put `metres` over the ground where it is, level (the radio altimeter's captures). */
    altura: (metres: number, heading = Math.PI / 2) => {
      const p = aircraft.position;
      aircraft.placeAt(p.x, terrainHeightAt(p.x, p.z) + metres, p.z, heading, false, 45);
      return true;
    },
    /** A crash now, as a hit would (the dark screen's test). */
    bater: () => {
      aircraft.crash();
      return true;
    },
    /** Where the keyring on the ignition key hangs, in the panel's frame (game/cabin3d.ts). */
    chaveiro: () => cabin3d.keyringHang,
    /** Who is on the radio now: 'dulce' or 'rosalia'; with `lines`, has her say them first (the balloon's captures). */
    radio: (lines?: [string, string], who: 'dulce' | 'rosalia' = 'rosalia') => {
      if (lines) cockpit.say(lines, 12, who);
      return { voice: cockpit.radioVoice, said: cockpit.radioSaid.text, bubble: radioBubble.open };
    },
    /** ASSISTÊNCIA (game/assist-path.ts): on or off (set it with `on`), the next swath and the way drawn in the air; `lineUp` puts the aircraft before the swath. */
    assist: (on?: boolean, lineUp: boolean | { before: number; side: number; height: number; turn: number } = false) => {
      if (on !== undefined) settings.assist = on;
      // `lineUp`: the aircraft put 30 m before the next swath, along it, at the boom's height (the captures); or
      // `before` m before it, `side` m to its side, `height` m up, its nose `turn` rad off (a player nearly there).
      const guide = cockpit.swathGuide;
      if (lineUp && guide) {
        const [a, b] = guide.ends;
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const ux = (b.x - a.x) / length;
        const uz = (b.z - a.z) / length;
        const near = lineUp === true ? { before: 30, side: 0, height: 5, turn: 0 } : lineUp;
        const x = a.x - ux * near.before + uz * near.side;
        const z = a.z - uz * near.before - ux * near.side;
        const heading = Math.atan2(ux, uz) + near.turn;
        aircraft.placeAt(x, terrainHeightAt(x, z) + cropTopAt(x, z) + near.height + 1.2, z, heading, false, 52);
        aircraft.aim.yaw = heading;
        aircraft.aim.pitch = 0;
        rig.update(aircraft, cameraMode, 1);
      }
      return { on: settings.assist, onLine: assistOnLine, line: assistLine, gates: assistCount, height: aircraft.position.y - terrainHeightAt(aircraft.position.x, aircraft.position.z), events: aircraft.events.slice(-3), swath: cockpit.swathGuide, plans: assistPath.plans, shown: assistTrail.mesh.count, points: assistPath.points.map((q) => ({ x: Math.round(q.x), z: Math.round(q.z), kind: q.kind })) };
    },
    /** The guided test flight: its step and the panel item it points at. */
    tutorial: () => ({ step: tutorial.step?.id ?? null, focus: cockpit.focus, contract: CONTRACTS[contractIndex]!.name }),
    /** The campaign (game/campaign.ts), a copy; `begin` starts a new one (the guided test flight), `pass` passes the hiring test, `base` then goes into the hangar (the licence's photo-novel). */
    campaign: (options?: { begin?: boolean; pass?: boolean; base?: boolean; hours?: number; stage?: number }) => {
      if (options?.begin) beginCampaign();
      if (options?.stage !== undefined) setConservation(options.stage);
      if (options?.hours !== undefined) campaign.flightSeconds = options.hours * 3600;
      if (options?.pass) passTest(campaign);
      if (options?.base) enterHangar();
      return { ...campaign, conservation, photoNovel: photoNovel.open };
    },
    /** The vehicles on the highway (world/traffic.ts); with a kind, one more of it now (`at` m along); `hold` stops them all. */
    traffic: (kind?: VehicleKind, way?: 1 | -1, at?: number, hold?: boolean) => {
      if (kind) traffic.spawn(kind, way, at);
      if (hold !== undefined) traffic.hold = hold;
      return traffic.list();
    },
    /** The sound (game/audio.ts): on after the first gesture, and its context's state. */
    sound: () => audio?.state ?? 'off',
    /** The recordings loaded (16 when all are there). */
    recordings: () => audio?.recordings ?? 0,
    /** The boxer engine (game/engine-voice.ts): loaded, and its rpm now. */
    engine: (voice?: 'boxer' | 'antigo' | 'gravado') => {
      if (voice) {
        settings.engine = voice;
        if (audio) audio.voice = voice;
      }
      return { boxer: audio?.boxerReady ?? false, rpm: audio?.engineRpm ?? 0, voice: audio?.voice ?? 'off', taped: audio?.tapedLevel ?? 0 };
    },
    /** The aircraft's voices that sound from a recording; none with `?som=proc`. */
    recordedVoices: () => audio?.recordedVoices ?? [],
    /** The money (game/economy.ts): a copy of the ledger; with `set`, its cash, debt, tab, a payment owed or the damage first. */
    /** The parts (game/parts.ts): with `give`, a new one on the aircraft; `open`, screen 10 seen (the shop and the yard); then the state and today's tuning. */
    /** The model flying (game/fleet.ts): with `id`, that one (its envelope, its boom, its 3D). */
    modelo: (id?: ModelId) => {
      if (id && MODEL_IDS.includes(id)) campaign.model = id;
      const spec = modelOf(campaign.model);
      return { id: spec.id, name: spec.name, envelope: spec.envelope, tank: spec.tank, swath: spec.swath, fuel: spec.fuel };
    },
    /** The name in town (game/reputation.ts): set its points; the farms it opens phone next morning. */
    nome: (points?: number) => {
      if (typeof points === 'number' && Number.isFinite(points)) campaign.name = Math.max(0, Math.min(100, points));
      return { points: campaign.name, stars: starRow(campaign.name), called: campaign.milestones.filter((key) => key.endsWith('-ligou')) };
    },
    parts: (set?: { give?: PartId; open?: boolean }) => {
      if (set?.open) markSeen(campaign, [10]);
      if (set?.give) buyNew(campaign.parts, set.give, day.number);
      return { ...campaign.parts, tuning: tuningOf(campaign.parts, day.number) };
    },
    money: (set?: { cash?: number; debt?: number; tab?: number; owe?: number; damage?: Damage[] }) => {
      if (set?.damage) aircraft.damage = [...set.damage];
      if (set?.cash !== undefined) ledger.cash = set.cash;
      if (set?.debt !== undefined) ledger.debt = set.debt;
      if (set?.tab !== undefined) ledger.tab = set.tab;
      if (set?.owe) owe(ledger, L('CONTRATO DE TESTE', 'TEST CONTRACT'), set.owe);
      return JSON.parse(JSON.stringify(ledger)) as Ledger;
    },
    view: (x: number, y: number, z: number, tx: number, ty: number, tz: number) => {
      debugView = { x, y, z, tx, ty, tz };
    },
    clearView: () => {
      debugView = null;
    },
    /**
     * Forces the rates the surfaces animate from (rad/s; roll positive right
     * wing down, pitch nose up, yaw nose right) and the throttle (0..1), runs
     * `frames` animation steps of 1/60 s and returns `probe()`. Flight goes on.
     */
    pose: (roll: number, pitch: number, yaw: number, throttle = 0.6, frames = 60) => {
      posed = { ...aircraft.reading, rollRate: roll, pitchRate: pitch, yawRate: yaw, throttle };
      for (let index = 0; index < frames; index += 1) animateAircraft(plane, posed, 1 / 60);
      return probeAircraft(plane);
    },
    clearPose: () => {
      posed = null;
    },
    /** Moves the mouse by these counts, as the locked pointer would: it steers, or looks around while C is held. */
    mouse: (movementX: number, movementY: number) => mouseMoved(movementX, movementY),
    /** The free-look offset, radians, and the camera's position. */
    look: () => ({ ...rig.freeLook, camera: camera.position.toArray() }),
    /** Trailing edges of the control surfaces in the aircraft's frame, and the propeller angle. */
    probe: () => probeAircraft(plane),
    /**
     * Turns the aim by `degrees` (positive right) and raises it by `climb` radians, then
     * reports once a second what the aircraft did: a sanity check, not a feel test.
     */
    flyTest: (degrees: number, climb = 0, seconds = 20) => {
      const scratch = new Aircraft();
      scratch.steer((-degrees * Math.PI) / 180, climb);
      const samples: unknown[] = [];
      for (let index = 0; index < seconds * 60; index += 1) {
        scratch.update(1 / 60);
        if (index % 60 === 0) {
          samples.push({
            t: index / 60,
            heading: Math.round((scratch.reading.heading * 180) / Math.PI),
            bank: Math.round((scratch.reading.bank * 180) / Math.PI),
            alt: Math.round(scratch.position.y),
            spd: Math.round(scratch.reading.speed),
          });
        }
      }
      return samples;
    },
    /**
     * Flies the contract's talhão in passes as a player would (game/pass-pilot.ts):
     * from the strip, the aim and the boom only, real turns, until the coverage
     * reaches `goal` or `maxMinutes` of flight. `height` is the boom's over the
     * crop on the line; `spacing` the guide's, m (the ideal swath by default).
     * The tank is topped up between passes (a test of the swath, not of the load):
     * `tankSeconds` says how long the boom was open, against the 240 s a load lasts.
     */
    sprayRun: async (options: { height?: number; spacing?: number; goal?: number; maxMinutes?: number; field?: string; refly?: boolean; refill?: boolean } = {}) => {
      const boomHeight = options.height ?? 5;
      const spacing = options.spacing ?? 2 * SWATH_HALF;
      const goal = options.goal ?? 0.9;
      const key = options.field ?? 'kaminski/T1';
      const at = CONTRACT_FIELDS.findIndex((item) => fieldKey(item) === key);
      if (at < 0) return { error: `no field ${key}` };
      const contractAt = CONTRACTS.findIndex((item) => item.fields.includes(key));
      setContract(Math.max(0, contractAt));
      spray.contract = [at + 1];
      if (cardOpen) closeResult();
      spray.reset();
      sprayEffects.clear();
      hasLastLanding = false;
      airborneCount = 0;
      aircraft.reset();
      aircraft.autopilot = false;
      aircraft.notice = 0;
      spraying = false;
      const plan = planPasses(CONTRACT_FIELDS[at]!.points, spacing);
      // The boom hangs BOOM_DROP under the aircraft's reference point, and the crop is CROP_ABOVE high.
      const pilot = new PassPilot(plan, { height: boomHeight + 1 + 1.1 });
      // What the pilot keeps clear of: the ground, and over a yard the tops of its buildings
      // (a player pulls up over the water tank), in 10 m cells worked out once.
      const tops = new Map<number, number>();
      const clearAt = (x: number, z: number): number => {
        const cx = Math.floor(x / 10);
        const cz = Math.floor(z / 10);
        const key = cx * 100000 + cz;
        let top = tops.get(key);
        if (top === undefined) {
          top = -Infinity;
          const mx = cx * 10 + 5;
          const mz = cz * 10 + 5;
          for (const box of obstacles) {
            if (Math.abs(mx - box.x) > box.halfX + 12 || Math.abs(mz - box.z) > box.halfZ + 12) continue;
            top = Math.max(top, terrainHeightAt(box.x, box.z) + box.top + 2);
          }
          // And the power lines' wires and the eucalyptus rows at the plots' ends: it flew into them (QA 0.3.0, D2).
          top = Math.max(top, town.wireTop(mx, mz, 20) + 4, windbreaks.topNear(mx, mz, 20) + 2);
          tops.set(key, top);
        }
        return Math.max(terrainHeightAt(x, z), top);
      };
      const dt = 1 / 60;
      let time = 0;
      let firstSpray = -1;
      let doneAt = -1;
      let sprayTime = 0;
      let heightSum = 0;
      let heightMin = Infinity;
      let heightMax = -Infinity;
      let crashes = 0;
      const crashLog: unknown[] = [];
      const trace: unknown[] = [];
      let home: StripPilot | null = null;
      let lastHomePhase = '';
      const refills: { leftAt: number; coverage: number; backAt?: number; phases: string[] }[] = [];
      testing = true;
      sprayTank = 1;
      fuel = 1;
      targetSpeed = 64;
      let reflown = 0;
      const limit = (options.maxMinutes ?? 20) * 60;
      const bandCoverage = (line: number): number => {
        const offset = plan.lines[line]!;
        let hit = 0;
        let total = 0;
        for (let along = plan.a0 + 8; along < plan.a1 - 8; along += 4) {
          for (const side of [-0.3, 0, 0.3]) {
            const across = offset + side * plan.spacing;
            const x = plan.origin.x + plan.along.x * along + plan.across.x * across;
            const z = plan.origin.z + plan.along.z * along + plan.across.z * across;
            const index = Math.floor((z + 4096) / 4) * 2048 + Math.floor((x + 4096) / 4);
            if (fieldMap.talhoes[index] !== at + 1) continue;
            total += 1;
            if ((spray.doses[index] ?? 0) >= 64) hit += 1;
          }
        }
        return total > 0 ? hit / total : 1;
      };
      while (time < limit) {
        const p = aircraft.position;
        const out = pilot.step({
          x: p.x,
          y: p.y,
          z: p.z,
          heading: aircraft.reading.heading,
          onGround: aircraft.reading.onGround,
          landing: sprayEffects.landing,
          groundAt: clearAt,
          wind: WIND,
          speed: aircraft.reading.speed,
        });
        // On the run the pilot keeps it straight down the strip; it turns once it flies.
        // The hopper empty (or not filled at all, with refill off): home to the truck and back.
        if (!home && options.refill !== false && sprayTank <= 0.001 && !aircraft.reading.onGround) {
          home = new StripPilot(STRIPS[0]!, TRUCKS[0]!.stand);
          refills.push({ leftAt: Math.round(time), coverage: Math.round(spray.coverage * 1000) / 1000, phases: [] });
        }
        if (home) {
          const back = home.step({
            x: p.x,
            z: p.z,
            height: aircraft.reading.height,
            heading: aircraft.reading.heading,
            speed: aircraft.reading.speed,
            onGround: aircraft.reading.onGround,
            stopped: aircraft.reading.stopped,
            calda: sprayTank,
            wind: WIND,
          });
          aircraft.aim.yaw = back.yaw;
          aircraft.aim.pitch = back.pitch;
          targetSpeed = speeds.min + back.lever * (speeds.max - speeds.min);
          spraying = false;
          if (back.fill && !filling && sprayTank < 0.999) toggleFill();
          if (back.phase !== lastHomePhase) {
            lastHomePhase = back.phase;
            refills[refills.length - 1]!.phases.push(`${back.phase}@${Math.round(time)}:${Math.round(p.x)},${Math.round(p.z)},${Math.round(aircraft.reading.speed)}`);
          }
          if (home.done) {
            refills[refills.length - 1]!.backAt = Math.round(time);
            home = null;
            lastHomePhase = '';
            pilot.resume();
            targetSpeed = 64;
          }
        } else {
          // On the run the pilot keeps it straight down the strip; it turns once it flies.
          aircraft.aim.yaw = aircraft.reading.onGround ? aircraft.reading.heading : out.yaw;
          aircraft.aim.pitch = out.pitch;
          spraying = out.boom;
          if (options.refill === false && out.boom) sprayTank = 1;
        }
        const noticeBefore = aircraft.notice;
        const before = { x: Math.round(p.x), y: Math.round(p.y - terrainHeightAt(p.x, p.z)), z: Math.round(p.z), phase: out.phase, line: out.line, bank: Math.round((aircraft.reading.bank * 180) / Math.PI) };
        updateWorld(dt);
        if (aircraft.notice > noticeBefore) {
          crashes += 1;
          const crash = aircraft.events.find((event) => event.kind === 'crash');
          crashLog.push({ ...before, t: Math.round(time), reason: crash && crash.kind === 'crash' ? crash.reason || 'obstáculo' : '?' });
        }
        time += dt;
        if (Math.round(time / dt) % 300 === 0) trace.push({ t: Math.round(time), phase: out.phase, line: out.line, boom: out.boom, x: Math.round(p.x), z: Math.round(p.z), h: Math.round(aircraft.reading.height), hd: Math.round((aircraft.reading.heading * 180) / Math.PI) });
        if (out.boom) {
          if (firstSpray < 0) firstSpray = time;
          sprayTime += dt;
          const h = sprayEffects.height;
          heightSum += h * dt;
          heightMin = Math.min(heightMin, h);
          heightMax = Math.max(heightMax, h);
        }
        if (spray.coverage >= goal) {
          doneAt = time;
          break;
        }
        if (pilot.done) {
          // Let the last product land, then look at the sketch for thin bands.
          for (let index = 0; index < 120; index += 1) updateWorld(dt);
          time += 2;
          if (spray.coverage >= goal) {
            doneAt = time;
            break;
          }
          const thin = plan.lines.map((_, line) => line).filter((line) => bandCoverage(line) < 0.85);
          if (options.refly === false || thin.length === 0 || reflown > 3) break;
          reflown += 1;
          pilot.refly(thin);
        }
        if (Math.round(time / dt) % 120 === 0) {
          look.render(scene, camera);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      spraying = false;
      testing = false;
      return {
        field: key,
        height: boomHeight,
        spacing,
        lines: plan.lines.length,
        passes: pilot.runs,
        reflights: reflown,
        coverage: spray.coverage,
        overlap: spray.overlap,
        drift: spray.driftOff,
        reachedGoal: doneAt >= 0,
        minutesTotal: (doneAt >= 0 ? doneAt : time) / 60,
        minutesFromFirstPass: ((doneAt >= 0 ? doneAt : time) - firstSpray) / 60,
        tankSeconds: sprayTime,
        boomHeightAvg: sprayTime > 0 ? heightSum / sprayTime : 0,
        boomHeightMin: heightMin,
        boomHeightMax: heightMax,
        crashes,
        crashLog,
        trace,
        refills,
        size: { along: plan.a1 - plan.a0, across: plan.lines.length * spacing },
      };
    },
    /** Runs frames while yielding, so the workers can answer and the ring fills. */
    pump: async (frames = 240) => {
      for (let index = 0; index < frames; index += 1) {
        // As the frame does: the pause and the clipboard hold the world.
        if (!paused && !clipboardHolds()) updateWorld(1 / 60);
        look.render(scene, camera);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return {
        vegetation: { ...vegetation.stats },
        terrain: { ...terrain.stats },
        queued: vegetation.stats.queued,
      };
    },
    /** A synchronous benchmark: rAF is throttled in a hidden tab, this is not. */
    /** Shows or hides a named object of the scene (the measures of what a layer costs); returns whether it exists. */
    layer: (name: string, visible: boolean) => {
      let found = false;
      scene.traverse((child) => {
        if (child.name === name) {
          child.visible = visible;
          found = true;
        }
      });
      return found;
    },
    bench: (frames = 120) => {
      const gl = renderer.getContext();
      look.render(scene, camera);
      gl.finish();
      const started = performance.now();
      let worst = 0;
      for (let index = 0; index < frames; index += 1) {
        const before = performance.now();
        updateWorld(1 / 60);
        look.render(scene, camera);
        gl.finish();
        worst = Math.max(worst, performance.now() - before);
      }
      const total = performance.now() - started;
      return {
        frames,
        msPerFrame: total / frames,
        worstMs: worst,
        calls: renderer.info.render.calls,
        drawnTriangles: renderer.info.render.triangles,
        vegetation: { ...vegetation.stats },
      };
    },
    /**
     * Continuous flight: the autopilot flies the circuit (spraying, if asked)
     * while the workers answer between frames, and every frame's main-thread
     * cost is timed with the GPU finished. This is the number that feels like
     * a hitch; `bench` holds the world still.
     */
    fly: async (frames = 1800, spray = true) => {
      const gl = renderer.getContext();
      aircraft.autopilot = true;
      spraying = spray;
      const times: number[] = [];
      const slow: { frame: number; update: number; render: number; terrain: number; decode: number; refill: number }[] = [];
      for (let index = 0; index < frames; index += 1) {
        const before = performance.now();
        updateWorld(1 / 60);
        const updated = performance.now();
        look.render(scene, camera);
        gl.finish();
        const total = performance.now() - before;
        times.push(total);
        if (total > 12) {
          slow.push({
            frame: index,
            update: updated - before,
            render: total - (updated - before),
            terrain: terrain.stats.buildMs,
            decode: vegetation.stats.buildMs,
            refill: vegetation.stats.refillMs,
          });
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      spraying = false;
      const sorted = [...times].sort((a, b) => a - b);
      return {
        frames,
        msPerFrame: times.reduce((sum, value) => sum + value, 0) / frames,
        p99: sorted[Math.floor(frames * 0.99)] ?? 0,
        worstMs: sorted[frames - 1] ?? 0,
        over12: times.filter((value) => value > 12).length,
        slowest: slow.sort((x, y) => y.update + y.render - x.update - x.render).slice(0, 6),
        calls: renderer.info.render.calls,
        drawnTriangles: renderer.info.render.triangles,
        vegetation: { ...vegetation.stats },
      };
    },
  },
});

hud.update(readState());
requestAnimationFrame(frame);
