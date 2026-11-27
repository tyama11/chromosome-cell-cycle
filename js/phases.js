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
        chromosomeState: "ほぐれたDNA（赤＋赤）",
        summary: "細胞が成長し、DNAは染色体として凝縮せず「ほぐれた二重らせん」の状態にあります。",
        points: [
            "核の中には、元々のDNAの二重らせん（赤＋赤）が1分子ほぐれて存在しています。",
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
        chromosomeState: "DNA半保存的複製中",
        summary: "DNAの二重らせんがほどけ（複製フォーク）、それぞれの赤い鎖を鋳型に新しい青い鎖が合成されます。",
        points: [
            "半保存的複製により、「元の鎖（赤）＋新しい鎖（青）」のハイブリッドDNAが2本できます。",
            "複製が進むにつれて、1細胞あたりのDNA量（相対値）は 1 から 2 へ増加します。",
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
        chromosomeState: "複製済みDNA 2本（接着）",
        summary: "DNAの複製が完了し、2本の「赤＋青」のDNAがコヒーシン（接着リング）で束ねられています。",
        points: [
            "複製された2本のDNAはまだほぐれた状態ですが、コヒーシンによって離れないように接着されています。",
            "中心体が2つに分かれ、分裂期（M期）に入る準備が整います。",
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
        chromosomeState: "凝縮 → 紫のX字型染色体",
        summary: "2本の「赤＋青」DNAがそれぞれ太く短く凝縮し、紫色のX字型染色体になります。",
        points: [
            "元の鎖（赤）と新しい鎖（青）がぎゅっと折り畳まれるため、凝縮した姉妹染色分体は紫色になります。",
            "腕の接着が外れてセントロメア（中央）だけでつながったX字型になり、核膜が消えて紡錘糸が伸び始めます。",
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
        chromosomeState: "赤道面に整列（X字型）",
        summary: "紫色のX字型染色体が赤道面に整列し、両側のキネトコア（動原体）に紡錘糸が結合します。",
        points: [
            "左右の極から伸びた紡錘糸が、それぞれの姉妹染色分体のキネトコア（動原体）に結合します。",
            "セントロメアのコヒーシンが、両極からの張力に耐えて2本の姉妹染色分体を繋ぎ止めています。",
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
        chromosomeState: "縦裂・くの字で両極へ",
        summary: "酵素（セパラーゼ）がコヒーシンを切断し、姉妹染色分体が縦に裂けて（縦裂）両極へ移動します。",
        points: [
            "コヒーシンが切れた瞬間、X字型が縦方向に2つに裂け、それぞれが独立した娘染色体になります。",
            "紡錘糸が動原体（キネトコア）を引くため、紫色の娘染色体は「くの字」に折れ曲がりながら両極へ移動します。",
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
        chromosomeState: "脱凝縮（赤＋青DNA）＆分裂",
        summary: "両極で紫色の染色体がほどけて再び「赤＋青のDNA」に戻り、核膜再形成と細胞質分裂が起こります。",
        points: [
            "凝縮していた紫色の染色体が脱凝縮し、両方の娘細胞に「元の鎖（赤）＋新しい鎖（青）」のDNAが1本ずつ受け継がれます。",
            "終期の終わりに細胞質分裂が完了すると、1細胞あたりのDNA量（相対値）は一気に 2 から 1 へ半減します。",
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
