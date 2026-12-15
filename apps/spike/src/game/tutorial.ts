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
    lines: ['TESTE RÁPIDO, JUVENAL:', 'DECOLA, PULVERIZA E POUSA.'],
    spot: 'RÁDIO',
    done: (_, time) => time >= 6,
  },
  {
    id: 'checagem',
    who: 'rosalia',
    lines: ['ANTES DE DECOLAR, SEGURA {k:look}', 'E OLHA O AVIÃO EM VOLTA.'],
    spot: null,
    done: (s, time) => s.looked !== false || time > 25,
  },
  {
    id: 'motor',
    who: 'rosalia',
    lines: ['LIGA O MOTOR NA CHAVE: {k:ignition}.', 'AS LUZES SÃO NO {k:lights}.'],
    spot: 'MOTOR',
    done: (s) => s.engineOn !== false,
  },
  {
    id: 'potencia',
    who: 'rosalia',
    lines: ['RODA DO MOUSE PRA FRENTE:', 'POTÊNCIA TODA.'],
    spot: 'POTÊNCIA',
    done: (s) => s.lever >= 0.85 || !s.onGround,
  },
  {
    id: 'decolar',
    who: 'rosalia',
    lines: ['NA CORRIDA, MIRA UM POUCO', 'ACIMA DO HORIZONTE.'],
    spot: 'VELOCÍMETRO',
    done: (s) => !s.onGround && s.height > 10,
  },
  {
    id: 'subir',
    who: 'rosalia',
    lines: ['ASA NIVELADA NO HORIZONTE.', 'SOBE UNS 50 METROS.'],
    spot: 'HORIZONTE',
    done: (s, time) => !s.onGround && (s.height > 35 || time > 20),
  },
  {
    id: 'rumo',
    who: 'rosalia',
    lines: ['A ÁREA DE TESTE É A SOJA', 'AO SUL DA PISTA. VAI LÁ.'],
    spot: 'BÚSSOLA',
    done: (s) => s.toPlot < 450,
  },
  {
    // The arches (owner, 15/12: "o rádio precisa ensinar isso na primeira partida").
    id: 'arcos',
    who: 'rosalia',
    lines: ['PASSA DENTRO DE DOIS ARCOS', 'E SOLTA O MOUSE, BRASA.'],
    spot: null,
    assist: true,
    done: (s, time) => s.onArches === true || time > 45,
  },
  {
    id: 'descer',
    who: 'rosalia',
    lines: ['DESCE ATÉ O PONTEIRO DO', 'RADIOALTÍMETRO NO VERDE.'],
    spot: 'RADIOALTÍMETRO',
    done: (s) => !s.onGround && s.height > 2 && s.height < 9 && s.toPlot < 450,
  },
  {
    id: 'barra',
    who: 'rosalia',
    lines: ['EM CIMA DA SOJA, SEGURA', '{k:spray}: ABRE OS BICOS.'],
    spot: 'BARRA',
    done: (s) => s.coverage >= 0.04,
  },
  {
    id: 'faixas',
    who: 'rosalia',
    lines: ['ISSO! VAI E VOLTA EM', 'FAIXAS COLADAS, NO VERDE.'],
    spot: 'ALTURA DA BARRA',
    done: (s) => s.coverage >= 0.5 || s.passed,
  },
  {
    id: 'calda',
    who: 'rosalia',
    lines: ['METADE! SE A CALDA ACABAR,', 'O CAMINHÃO ENCHE NA PISTA.'],
    spot: 'CALDA',
    done: (s) => s.passed,
  },
  {
    id: 'pousar',
    who: 'dulce',
    expression: 'alegre',
    lines: ['PASSOU! AGORA POUSA NA', 'PISTA, DEVAGAR E ALINHADO.'],
    spot: 'RADIOALTÍMETRO',
    done: (s) => s.onGround && s.speed < 8,
  },
  {
    id: 'hangar',
    who: 'rosalia',
    lines: ['BEM POUSADO! TAXIA ATÉ O', 'HANGAR: A DULCE TE ESPERA.'],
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
