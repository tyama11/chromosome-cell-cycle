export interface CellPhase {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly category: "間期" | "分裂期 (M期)";
  readonly start: number;
  readonly end: number;
  readonly dnaAmount: string;
  readonly chromosomeState: string;
  readonly summary: string;
  readonly points: readonly string[];
}

export const CELL_PHASES: readonly CellPhase[] = [
  {
    id: "g1",
    name: "G1期（成長期）",
    shortName: "G1期",
    category: "間期",
    start: 0.0,
    end: 0.14,
    dnaAmount: "2C",
    chromosomeState: "4本（各1本鎖）",
    summary: "細胞が成長し、次のDNA複製に向けた準備をする時期です。",
    points: [
      "核の中には、元々の染色体（赤）が1本ずつの状態で存在しています。",
      "この時点では、まだ染色体の複製（コピー）は始まっていません。",
    ],
  },
  {
    id: "s",
    name: "S期（DNA複製期）",
    shortName: "S期",
    category: "間期",
    start: 0.14,
    end: 0.34,
    dnaAmount: "2C → 4C",
    chromosomeState: "複製中（赤＋青）",
    summary: "元々の染色体（赤）を鋳型にして、新しい染色体（青）が合成されます。",
    points: [
      "赤い染色体のすぐ隣に、同じ遺伝情報をもつ青い染色体が合成されます。",
      "複製が完了すると、DNA量は2倍（2C → 4C）になります。",
    ],
  },
  {
    id: "g2",
    name: "G2期（分裂準備期）",
    shortName: "G2期",
    category: "間期",
    start: 0.34,
    end: 0.44,
    dnaAmount: "4C",
    chromosomeState: "4本（各2本の染色分体）",
    summary: "DNAの複製が完了し、細胞分裂（M期）に入るための最終準備をします。",
    points: [
      "すべての染色体が「元々の赤＋新しくできた青」の2本1組（姉妹染色分体）になっています。",
      "中心体が2つに分かれ、分裂の準備が整います。",
    ],
  },
  {
    id: "prophase",
    name: "M期・前期",
    shortName: "前期",
    category: "分裂期 (M期)",
    start: 0.44,
    end: 0.56,
    dnaAmount: "4C",
    chromosomeState: "凝縮（X字型ペア）",
    summary: "染色体が太く短く凝縮し、核膜が消えていきます。",
    points: [
      "赤と青の染色分体が動原体でつながったまま、太く短い棒状（X字型）に凝縮します。",
      "核膜が消失し、両極へ移動した中心体から紡錘糸が伸び始めます。",
    ],
  },
  {
    id: "metaphase",
    name: "M期・中期",
    shortName: "中期",
    category: "分裂期 (M期)",
    start: 0.56,
    end: 0.68,
    dnaAmount: "4C",
    chromosomeState: "赤道面に整列",
    summary: "複製された染色体が細胞の中央（赤道面）に一列に並びます。",
    points: [
      "赤と青のペアになった染色体が、細胞の中央（赤道面）にきれいに整列します。",
      "両極から伸びた紡錘糸が、それぞれの動原体に結合します。",
    ],
  },
  {
    id: "anaphase",
    name: "M期・後期",
    shortName: "後期",
    category: "分裂期 (M期)",
    start: 0.68,
    end: 0.84,
    dnaAmount: "4C",
    chromosomeState: "両極へ均等分配",
    summary: "動原体が分かれ、赤と青の染色分体が反対側の極へ引かれていきます。",
    points: [
      "姉妹染色分体（赤と青）が離れ、紡錘糸に引かれて両極へ移動します。",
      "元々の染色体（赤）と新しい染色体（青）が、左右に1本ずつ均等に分けられます。",
    ],
  },
  {
    id: "telophase",
    name: "M期・終期",
    shortName: "終期",
    category: "分裂期 (M期)",
    start: 0.84,
    end: 0.94,
    dnaAmount: "4C → 2C",
    chromosomeState: "2つの核を形成",
    summary: "両極に集まった染色体の周りに核膜が再び形成されます。",
    points: [
      "両極に均等に分かれた染色体の周りに、新しい核膜がつくられます。",
      "凝縮していた染色体が少しずつほぐれ始めます。",
    ],
  },
  {
    id: "cytokinesis",
    name: "細胞質分裂",
    shortName: "細胞質分裂",
    category: "分裂期 (M期)",
    start: 0.94,
    end: 1.0,
    dnaAmount: "2C（各細胞）",
    chromosomeState: "2つの娘細胞に分離",
    summary: "細胞の中央がくびれて、同じ遺伝情報をもつ2つの娘細胞に分かれます。",
    points: [
      "細胞膜が中央からくびれ、完全に2つの細胞に分かれます。",
      "それぞれの娘細胞には、元の細胞と同じ数の染色体（4本）が受け継がれます。",
    ],
  },
];

export function getPhaseAt(progress: number): CellPhase {
  const clamped = Math.max(0, Math.min(1, progress));
  for (const phase of CELL_PHASES) {
    if (clamped >= phase.start && clamped < phase.end) {
      return phase;
    }
  }
  return CELL_PHASES[CELL_PHASES.length - 1]!;
}

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * 細胞周期の進行度 (0..1) に応じた 1細胞あたりのDNA量 (2..4) を返す
 */
export function getDnaAmountAt(progress: number): number {
  const p = clampProgress(progress);
  if (p < 0.14) return 2;
  if (p < 0.34) {
    // S期: 2C -> 4C
    return 2 + ((p - 0.14) / (0.34 - 0.14)) * 2;
  }
  if (p < 0.94) return 4;
  // 細胞質分裂: 4C -> 2C
  return 4 - ((p - 0.94) / (1.0 - 0.94)) * 2;
}
