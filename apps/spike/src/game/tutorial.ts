/**
 * The hiring test as a guided flight (owner, 12/12): instead of the whole T1,
 * a short flight from Aero Brasa that teaches the panel. Dona Dulce sets it,
 * Dona Rosália talks him through it on the radio, one step at a time, and the
 * panel item each step is about gets its balloon (the F1 help's, alone):
 * power, take-off, the horizon, the compass to the test plot south of the
 * strip, the radio altimeter down to the green, the boom, the passes, the
 * landing. It pays nothing, it can be skipped (PILOTO tab), and the T1 is the
 * first real job after it.
 *
 * Pure: no Three, no DOM. It runs in the tests.
 */
import { L } from './lang.ts';
export interface TutorialState {
  onGround: boolean;
  /** m/s. */
  speed: number;
  /** Over the ground, m. */
  height: number;
  /** The lever, 0..1. */
  lever: number;
  /** The test plot's coverage, 0..1. */
  coverage: number;
  /** To the middle of the test plot, m. */
  toPlot: number;
  /** The test passed (the plot at 90%). */
  passed: boolean;
  /** Looked round the aircraft with C (the walk-round). Left out: done. */
  looked?: boolean;
  /** The ignition key on. Left out: on. */
  engineOn?: boolean;
  /** The MENU's ASSISTÊNCIA on, and the aircraft flown through an arch onto its line (the hand took it). Left out: off. */
  assist?: boolean;
  onArches?: boolean;
}

export interface TutorialStep {
  id: string;
  who: 'dulce' | 'rosalia';
  expression?: 'neutro' | 'alegre';
  lines: [string, string];
  /** The panel item to point at: a name of the help layer's (cockpit.helpSpots). */
  spot: string | null;
  /** Done: the next step comes. `time` is the seconds in this step. */
  done: (state: TutorialState, time: number) => boolean;
  /** Only with the ASSISTÊNCIA on: skipped without it. */
  assist?: true;
}

/** In order. Each line at most 26 letters, as the radio shows them. */
export const TUTORIAL: readonly TutorialStep[] = [
  {
    id: 'inicio',
    who: 'dulce',
    lines: [L('TESTE RÁPIDO, JUVENAL:', 'QUICK TEST, JUVENAL:'), L('DECOLA, PULVERIZA E POUSA.', 'TAKE OFF, SPRAY AND LAND.')],
    spot: L('RÁDIO', 'RADIO'),
    done: (_, time) => time >= 6,
  },
  {
    id: 'checagem',
    who: 'rosalia',
    lines: [L('ANTES DE DECOLAR, SEGURA {k:look}', 'BEFORE TAKEOFF, HOLD {k:look}'), L('E OLHA O AVIÃO EM VOLTA.', 'AND LOOK THE PLANE OVER.')],
    spot: null,
    done: (s, time) => s.looked !== false || time > 25,
  },
  {
    id: 'motor',
    who: 'rosalia',
    lines: [L('LIGA O MOTOR NA CHAVE: {k:ignition}.', 'KEY THE ENGINE ON: {k:ignition}.'), L('AS LUZES SÃO NO {k:lights}.', 'LIGHTS ARE ON {k:lights}.')],
    spot: L('MOTOR', 'ENGINE'),
    done: (s) => s.engineOn !== false,
  },
  {
    id: 'potencia',
    who: 'rosalia',
    lines: [L('RODA DO MOUSE PRA FRENTE:', 'MOUSE WHEEL FORWARD:'), L('POTÊNCIA TOTAL.', 'FULL THROTTLE.')],
    spot: L('POTÊNCIA', 'THROTTLE'),
    done: (s) => s.lever >= 0.85 || !s.onGround,
  },
  {
    id: 'decolar',
    who: 'rosalia',
    lines: [L('DURANTE A CORRIDA, MIRA UM', 'ON THE ROLL, AIM A LITTLE'), L('POUCO ACIMA DO HORIZONTE.', 'ABOVE THE HORIZON.')],
    spot: L('VELOCÍMETRO', 'AIRSPEED'),
    done: (s) => !s.onGround && s.height > 10,
  },
  {
    id: 'subir',
    who: 'rosalia',
    lines: [L('ASA NIVELADA NO HORIZONTE.', 'WINGS LEVEL WITH HORIZON.'), L('SOBE UNS 50 METROS.', 'CLIMB ABOUT 50 METERS.')],
    spot: L('HORIZONTE', 'HORIZON'),
    done: (s, time) => !s.onGround && (s.height > 35 || time > 20),
  },
  {
    id: 'rumo',
    who: 'rosalia',
    lines: [L('A ÁREA DE TESTE É A SOJA', 'THE TEST PLOT IS THE SOY'), L('AO SUL DA PISTA. VAI LÁ.', 'SOUTH OF THE STRIP. GO.')],
    spot: L('BÚSSOLA', 'COMPASS'),
    done: (s) => s.toPlot < 450,
  },
  {
    // The arches (owner, 15/12: "o rádio precisa ensinar isso na primeira partida").
    id: 'arcos',
    who: 'rosalia',
    lines: [L('PASSA DENTRO DE DOIS ARCOS', 'FLY THROUGH TWO ARCHES'), L('E SOLTA O MOUSE, BRASA.', 'THEN LET GO OF THE MOUSE.')],
    spot: null,
    assist: true,
    done: (s, time) => s.onArches === true || time > 45,
  },
  {
    id: 'descer',
    who: 'rosalia',
    lines: [L('DESCE ATÉ O PONTEIRO DO', 'GO DOWN TILL THE RADIO'), L('RADIOALTÍMETRO NO VERDE.', 'ALTIMETER NEEDLE IS GREEN.')],
    spot: L('RADIOALTÍMETRO', 'RADIO ALT.'),
    done: (s) => !s.onGround && s.height > 2 && s.height < 9 && s.toPlot < 450,
  },
  {
    id: 'barra',
    who: 'rosalia',
    lines: [L('EM CIMA DA SOJA, SEGURA', 'OVER THE SOY, HOLD'), L('{k:spray}: ABRE OS BICOS.', '{k:spray}: OPENS THE NOZZLES.')],
    spot: L('BARRA', 'BOOM'),
    done: (s) => s.coverage >= 0.04,
  },
  {
    id: 'faixas',
    who: 'rosalia',
    lines: [L('ISSO! VAI E VOLTA EM', "THAT'S IT! BACK AND FORTH,"), L('FAIXAS COLADAS, NO VERDE.', 'TIGHT SWATHS, ALL GREEN.')],
    spot: L('ALTURA DA BARRA', 'BOOM HEIGHT'),
    done: (s) => s.coverage >= 0.5 || s.passed,
  },
  {
    id: 'calda',
    who: 'rosalia',
    lines: [L('METADE! SE A CALDA ACABAR,', 'HALFWAY! IF THE MIX ENDS,'), L('O CAMINHÃO ENCHE NA PISTA.', 'THE TRUCK REFILLS AT BASE.')],
    spot: L('CALDA', 'MIX'),
    done: (s) => s.passed,
  },
  {
    id: 'pousar',
    who: 'dulce',
    expression: 'alegre',
    lines: [L('PASSOU! AGORA POUSA NA', 'PASSED! NOW LAND ON THE'), L('PISTA, DEVAGAR E ALINHADO.', 'STRIP, SLOW AND LINED UP.')],
    spot: L('RADIOALTÍMETRO', 'RADIO ALT.'),
    done: (s) => s.onGround && s.speed < 8,
  },
  {
    id: 'hangar',
    who: 'rosalia',
    lines: [L('BEM POUSADO! TAXIA ATÉ O', 'NICE LANDING! TAXI TO THE'), L('HANGAR: A DULCE TE ESPERA.', "HANGAR: DULCE'S WAITING.")],
    spot: null,
    done: () => false,
  },
];

/** Steps the plot's passing skips straight past (the passes, the half): to the landing. */
const LANDING = TUTORIAL.findIndex((step) => step.id === 'pousar');

export class Tutorial {
  private index = -1;
  private time = 0;

  /** Back to before the first step (a new game). */
  reset(): void {
    this.index = -1;
    this.time = 0;
  }

  /** Past the last step: nothing more is said (the test skipped). */
  end(): void {
    this.index = TUTORIAL.length;
  }

  /** The step now, or null before the first and after the last. */
  get step(): TutorialStep | null {
    return TUTORIAL[this.index] ?? null;
  }

  /** The panel item to point at now. */
  get spot(): string | null {
    return this.step?.spot ?? null;
  }

  /**
   * One frame: the step's time goes on, and when it is done the next comes.
   * Returns the step when it is new (the radio says it), null otherwise.
   */
  update(dt: number, state: TutorialState): TutorialStep | null {
    if (this.index < 0) return this.go(0);
    const step = this.step;
    if (!step) return null;
    this.time += dt;
    // The plot passed before its steps were through: straight to the landing.
    if (state.passed && this.index < LANDING) return this.go(LANDING);
    if (!step.done(state, this.time)) return null;
    let next = this.index + 1;
    // Without the ASSISTÊNCIA its steps are not said.
    while (TUTORIAL[next]?.assist && !state.assist) next += 1;
    return this.go(next);
  }

  private go(index: number): TutorialStep | null {
    this.index = index;
    this.time = 0;
    return this.step;
  }
}
