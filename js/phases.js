export const DNA_DROP_AT = 0.98;
export const CELL_PHASES = [
    {
        id: "g1",
        name: "G1期（成長期）",
        shortName: "G1期",
        category: "間期",
        start: 0.0,
        end: 0.16,
        dnaAmount: "1",
        chromosomeState: "1本（二本鎖：赤＋赤）",
        summary: "細胞が成長し、次のDNA複製に向けた準備をする時期です。",
        points: [
            "1本の染色体は、元々のDNAの二本鎖（赤＋赤）からなっています。",
            "この時点では、1細胞あたりのDNA量（相対値）は 1 です。",
        ],
    },
    {
        id: "s",
        name: "S期（DNA複製期）",
        shortName: "S期",
        category: "間期",
        start: 0.16,
        end: 0.38,
        dnaAmount: "1 → 2",
        chromosomeState: "半保存的複製中（赤＋青）",
        summary: "元々の二本鎖（赤＋赤）がほどけ、それぞれを鋳型にして新しい鎖（青）が合成されます（半保存的複製）。",
        points: [
            "複製後の2本の染色分体は、どちらも「元の鎖（赤）＋新しい鎖（青）」のペアになります。",
            "DNA量（相対値）は 1 から 2 へ増加します。",
        ],
    },
    {
        id: "g2",
        name: "G2期（分裂準備期）",
        shortName: "G2期",
        category: "間期",
        start: 0.38,
        end: 0.5,
        dnaAmount: "2",
        chromosomeState: "1本（2本の染色分体：赤＋青）",
        summary: "DNAの複製が完了し、細胞分裂（M期）に入るための最終準備をします。",
        points: [
            "複製された染色体が、「元の鎖（赤）＋新しい鎖（青）」からなる2本1組の姉妹染色分体になっています。",
            "中心体が2つに分かれ、分裂の準備が整います。",
        ],
    },
    {
        id: "prophase",
        name: "M期・前期",
        shortName: "前期",
        category: "分裂期 (M期)",
        start: 0.5,
        end: 0.62,
        dnaAmount: "2",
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
        start: 0.62,
        end: 0.74,
        dnaAmount: "2",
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
        start: 0.74,
        end: 0.88,
        dnaAmount: "2",
        chromosomeState: "両極へ均等分配",
        summary: "動原体が分かれ、赤と青の染色分体が反対側の極へ引かれていきます。",
        points: [
            "動原体が分かれ、紡錘糸に動原体を引かれるため「くの字」に折れ曲がりながら両極へ移動します。",
            "どちらの極にも、元のDNA鎖（赤）と新しいDNA鎖（青）のペアが受け継がれます。",
        ],
    },
    {
        id: "telophase",
        name: "M期・終期",
        shortName: "終期",
        category: "分裂期 (M期)",
        start: 0.88,
        end: 1.0,
        dnaAmount: "2 → 1",
        chromosomeState: "各娘細胞に1本ずつ（赤＋青）",
        summary: "両極に核膜が再形成され、最後に細胞質分裂によって2つの娘細胞に分かれます。",
        points: [
            "両極の娘細胞には、すべての染色体が「元の鎖（赤）＋新しい鎖（青）」の状態で受け継がれます。",
            "終期の終わりに細胞が2つに分かれると、1細胞あたりのDNA量（相対値）は一気に 2 から 1 へ半減します。",
        ],
    },
];
export function getPhaseAt(progress) {
    const clamped = clampProgress(progress);
    for (const phase of CELL_PHASES) {
        if (clamped >= phase.start && clamped < phase.end) {
            return phase;
        }
    }
    return CELL_PHASES[CELL_PHASES.length - 1];
}
export function clampProgress(value) {
    if (!Number.isFinite(value))
        return 0;
    return Math.max(0, Math.min(1, value));
}
/**
 * 細胞周期の進行度 (0..1) に応じた 1細胞あたりのDNA量（相対値: 1..2）を返す
 * 終期の終わり（細胞質分裂完了時点 DNA_DROP_AT）で垂直に 2 -> 1 へ落ちる
 */
export function getDnaAmountAt(progress) {
    const p = clampProgress(progress);
    if (p < 0.16)
        return 1;
    if (p < 0.38) {
        return 1 + ((p - 0.16) / (0.38 - 0.16)) * 1;
    }
    if (p < DNA_DROP_AT)
        return 2;
    return 1;
}
