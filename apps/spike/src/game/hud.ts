/** The measurement panel. Numbers first: this is what the spike exists to read. */

export interface HudState {
  fps: number;
  ms: number;
  worstMs: number;
  calls: number;
  triangles: number;
  vegetation: {
    tiles: number;
    instances: number;
    triangles: number;
    byBand: readonly [number, number, number];
    queued: number;
    inFlight: number;
    buildMs: number;
  };
  terrain: { tiles: number; triangles: number; pending: number; buildMs: number };
  altitude: number;
  speed: number;
  targetSpeed: number;
  tank: number;
  covered: number;
  coverage: number;
  /** The contract being flown: its name. */
  contract: string;
  overlap: number;
  windSpeed: number;
  windLabel: string;
  heading: number;
  bearing: number;
  distance: number;
  spraying: boolean;
  autopilot: boolean;
  crashed: boolean;
  camera: string;
  /** The aircraft's state of conservation, as shown: "0 · muito velho". */
  conservation: string;
  seed: number;
  density: number;
  bands: readonly [number, number, number];
}

const TRIANGLE_LIMIT = 2_500_000;
const CALL_LIMIT = 400;
const FPS_TARGET = 58;

const number = (value: number): string => Math.round(value).toLocaleString('pt-BR');
const millions = (value: number): string => `${(value / 1_000_000).toFixed(2)} M`;
const mark = (ok: boolean): string => (ok ? 'ok' : 'over');

export class Hud {
  constructor(
    private readonly root: HTMLElement,
    private readonly keys: HTMLElement,
  ) {
    this.keys.innerHTML =
      '<b>1–5</b> contrato &nbsp; <b>V</b> câmera &nbsp; <b>P</b> elástico &nbsp; <b>H</b> debug &nbsp; <b>R</b> recomeçar &nbsp; <b>Enter</b> nota &nbsp; <b>M</b> mapa &nbsp; <b>L</b> luzes<br />' +
      '<b>Espaço</b> barra &nbsp; <b>scroll</b> ou <b>+</b>/<b>−</b> manete &nbsp; <b>T</b> troca a fala do rádio &nbsp; <b>N</b> rádio mudo &nbsp; <b>K</b> conservação do avião &nbsp; <b>J</b> sacudida da câmera<br />' +
      '<b>clique</b> trava o mouse &nbsp; mouse: mira &nbsp; <b>Z</b> nivelar &nbsp; <b>W</b>/<b>S</b> nariz &nbsp; <b>A</b>/<b>D</b> rolar &nbsp; <b>Q</b>/<b>E</b> leme &nbsp; <b>C</b> olhar em volta &nbsp; <b>I</b>/<b>O</b> inverter eixos';
  }

  update(state: HudState): void {
    const veg = state.vegetation;
    const lines = [
      `<span class="title">BRASAS · SPIKE DE TERRENO</span>`,
      `<span class="dim">seed ${state.seed} · densidade ${state.density.toFixed(2)} · bandas ${state.bands.join(' / ')} m</span>`,
      state.crashed ? `<span class="over">BATEU — de volta ao circuito</span>` : '',
      '',
      `fps          ${state.fps.toFixed(1).padStart(5)}  <span class="${mark(state.fps >= FPS_TARGET)}">${state.ms.toFixed(1)} ms</span> <span class="dim">pior ${state.worstMs.toFixed(1)}</span>`,
      `draw calls   ${String(state.calls).padStart(5)}  <span class="${mark(state.calls <= CALL_LIMIT)}">/ ${CALL_LIMIT}</span>`,
      `triângulos   ${millions(state.triangles).padStart(7)}  <span class="${mark(state.triangles <= TRIANGLE_LIMIT)}">/ 2,50 M</span>`,
      '',
      `<span class="dim">vegetação</span>  ${number(veg.instances)} inst · ${veg.tiles} tiles`,
      `  perto        ${number(veg.byBand[0]).padStart(7)}`,
      `  médio        ${number(veg.byBand[1]).padStart(7)}`,
      `  longe        ${number(veg.byBand[2]).padStart(7)}`,
      `  fila ${veg.queued} · em voo ${veg.inFlight} · worker ${veg.buildMs.toFixed(1)} ms`,
      '',
      `<span class="dim">terreno</span>    ${state.terrain.tiles} tiles + mar`,
      `  fila ${state.terrain.pending} · worker ${state.terrain.buildMs.toFixed(1)} ms`,
      '',
      `altitude     ${number(state.altitude).padStart(5)} m`,
      `calda        ${String(Math.round(state.tank * 100)).padStart(5)} %  <span class="dim">${state.spraying ? 'barra aberta' : 'barra fechada'}</span>`,
      `coberto      ${state.covered.toFixed(1).padStart(5)} ha`,
      `contrato     ${state.contract}`,
      `talhão       ${(state.coverage * 100).toFixed(1).padStart(5)} %  <span class="${mark(state.overlap < 0.2)}">sobreposição ${(state.overlap * 100).toFixed(0)} %</span>`,
      `vento        ${(state.windSpeed * 3.6).toFixed(1).padStart(5)} km/h de ${state.windLabel}  <span class="dim">${state.windSpeed.toFixed(1)} m/s · deriva a 5 m ≈ ${(state.windSpeed * 0.58).toFixed(1)} m</span>`,
      `velocidade   ${number(state.speed).padStart(5)} m/s  <span class="dim">alvo ${number(state.targetSpeed)}</span>`,
      `conservação  ${state.conservation}  <span class="dim">K troca · J sacudida</span>`,
      `<span class="dim">${state.autopilot ? 'elástico segurando o manche' : 'manual · o cursor é a direção desejada'} · câmera ${state.camera}</span>`,
    ];
    this.root.innerHTML = lines.join('\n');
  }
}
