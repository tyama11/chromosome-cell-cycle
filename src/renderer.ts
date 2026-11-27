import { CELL_PHASES, DNA_DROP_AT, getDnaAmountAt } from "./phases.js";

export interface RenderOptions {
  readonly progress: number;
  readonly width: number;
  readonly height: number;
}

const RED_CHROMOSOME = "#E11D48"; // 元々の染色体（赤）
const RED_DARK = "#9F1239";
const BLUE_CHROMOSOME = "#2563EB"; // 合成されてできた染色体（青）
const BLUE_DARK = "#1E40AF";
const CENTROMERE_COLOR = "#F59E0B"; // 動原体（アンバー）

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function phaseProgress(p: number, start: number, end: number): number {
  if (p <= start) return 0;
  if (p >= end) return 1;
  return (p - start) / (end - start);
}

/**
 * 細胞周期の現在の進行度 (0..1) に応じて Canvas に細胞と染色体を描画する
 */
export function renderCellCycle(
  ctx: CanvasRenderingContext2D,
  { progress, width, height }: RenderOptions
): void {
  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  const baseRadius = Math.min(width, height) * 0.34;

  // 細胞質分裂のくびれ・分離進行度（終期 0.88..0.98 で完了）
  const cytoT = easeInOut(phaseProgress(progress, 0.88, DNA_DROP_AT));
  const elongateT = easeInOut(phaseProgress(progress, 0.74, 0.92));

  // 1. 細胞膜・細胞質の描画
  drawCellMembrane(ctx, cx, cy, baseRadius, elongateT, cytoT);

  // 2. 中心体と紡錘糸の描画
  drawSpindleAndCentrosomes(ctx, cx, cy, baseRadius, progress, elongateT, cytoT);

  // 3. 核膜の描画
  drawNuclearEnvelope(ctx, cx, cy, baseRadius, progress, cytoT);

  // 4. 染色体の描画（4本：大きいペア2本、小さいペア2本）
  drawChromosomes(ctx, cx, cy, baseRadius, progress, cytoT);
}

function drawCellMembrane(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  elongateT: number,
  cytoT: number
): void {
  ctx.save();

  const separation = lerp(0, r * 0.82, cytoT);
  const rx = lerp(r * 1.15, r * 1.38, elongateT);
  const ry = lerp(r * 0.96, r * 0.9, elongateT);

  // 細胞質のグラデーション
  const grad = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, rx * 1.2);
  grad.addColorStop(0, "#F0FDFA");
  grad.addColorStop(1, "#CCFBF1");

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#0F766E";
  ctx.lineWidth = 3.5;

  if (cytoT < 0.05) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cytoT >= 0.95) {
    // 完全に2つの娘細胞に分離
    const daughterR = r * 0.78;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dir * separation, cy, daughterR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // くびれ途中のピーナッツ型
    const lobeR = lerp(ry, r * 0.78, cytoT);
    const pinchY = lerp(ry, r * 0.12, cytoT);
    const leftX = cx - separation;
    const rightX = cx + separation;

    ctx.beginPath();
    ctx.moveTo(cx, cy - pinchY);
    ctx.bezierCurveTo(
      cx + separation * 0.45,
      cy - pinchY,
      rightX - lobeR * 0.3,
      cy - lobeR,
      rightX,
      cy - lobeR
    );
    ctx.arc(rightX, cy, lobeR, -Math.PI / 2, Math.PI / 2, false);
    ctx.bezierCurveTo(
      rightX - lobeR * 0.3,
      cy + lobeR,
      cx + separation * 0.45,
      cy + pinchY,
      cx,
      cy + pinchY
    );
    ctx.bezierCurveTo(
      cx - separation * 0.45,
      cy + pinchY,
      leftX + lobeR * 0.3,
      cy + lobeR,
      leftX,
      cy + lobeR
    );
    ctx.arc(leftX, cy, lobeR, Math.PI / 2, -Math.PI / 2, false);
    ctx.bezierCurveTo(
      leftX + lobeR * 0.3,
      cy - lobeR,
      cx - separation * 0.45,
      cy - pinchY,
      cx,
      cy - pinchY
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawNuclearEnvelope(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  progress: number,
  cytoT: number
): void {
  // 間期 (0..0.50) は表示、前期 (0.50..0.60) で消失、終期 (0.88..0.96) で再形成
  let alpha = 0;
  if (progress < 0.5) {
    alpha = 1;
  } else if (progress < 0.6) {
    alpha = 1 - phaseProgress(progress, 0.5, 0.6);
  } else if (progress >= 0.88) {
    alpha = easeInOut(phaseProgress(progress, 0.88, 0.96));
  }

  if (alpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#0D9488";
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);

  if (progress < 0.6) {
    // 1つの核
    const nucR = r * 0.56;
    ctx.beginPath();
    ctx.arc(cx, cy, nucR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // 両極の2つの核
    const separation = lerp(r * 0.65, r * 0.82, cytoT);
    const nucR = r * 0.42;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dir * separation, cy, nucR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSpindleAndCentrosomes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  progress: number,
  elongateT: number,
  cytoT: number
): void {
  // G2期〜終期まで中心体と紡錘糸を描画
  if (progress < 0.38 || progress > 0.97) return;

  const moveT = easeInOut(phaseProgress(progress, 0.42, 0.58));
  const poleDist = lerp(r * 0.25, r * 1.02, moveT) + lerp(0, r * 0.15, elongateT);
  const leftPoleX = cx - poleDist;
  const rightPoleX = cx + poleDist;

  // 紡錘糸の透明度
  let spindleAlpha = 0;
  if (progress >= 0.5 && progress < 0.62) {
    spindleAlpha = phaseProgress(progress, 0.5, 0.62);
  } else if (progress >= 0.62 && progress < 0.88) {
    spindleAlpha = 1;
  } else if (progress >= 0.88) {
    spindleAlpha = 1 - phaseProgress(progress, 0.88, 0.96);
  }

  ctx.save();

  if (spindleAlpha > 0.02) {
    ctx.globalAlpha = spindleAlpha * 0.45;
    ctx.strokeStyle = "#64748B";
    ctx.lineWidth = 1.5;
    const offsets = [-0.32, 0.32];
    for (const oy of offsets) {
      ctx.beginPath();
      ctx.moveTo(leftPoleX, cy);
      ctx.quadraticCurveTo(cx, cy + oy * r * 1.18, rightPoleX, cy);
      ctx.stroke();
    }

    // 中央の紡錘糸は後期に動原体に結合したまま短くなる
    const anaphaseT = easeInOut(phaseProgress(progress, 0.74, 0.88));
    const targetPoleDist = lerp(r * 0.65, r * 0.82, cytoT);
    const splitOffset = lerp(0, targetPoleDist, anaphaseT);

    ctx.globalAlpha = spindleAlpha * 0.7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftPoleX, cy);
    ctx.lineTo(cx - splitOffset, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(rightPoleX, cy);
    ctx.lineTo(cx + splitOffset, cy);
    ctx.stroke();
  }

  // 中心体（星状体）
  ctx.globalAlpha = 1 - cytoT * 0.5;
  for (const px of [leftPoleX, rightPoleX]) {
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(px, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#B45309";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

interface ChromosomeSpec {
  readonly id: number;
  readonly length: number;
  readonly thickness: number;
  readonly interphaseOffset: { readonly x: number; readonly y: number; readonly angle: number };
  readonly metaphaseY: number;
}

const CHROMOSOMES: readonly ChromosomeSpec[] = [
  {
    id: 0,
    length: 0.62,
    thickness: 16,
    interphaseOffset: { x: 0, y: 0, angle: -0.2 },
    metaphaseY: 0,
  },
];

function drawChromosomes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  progress: number,
  cytoT: number
): void {
  // S期の複製進行度 (0 -> 1)
  const replicationT = phaseProgress(progress, 0.16, 0.38);
  // 前期〜中期の凝縮度 (0 -> 1)
  const condenseT = easeInOut(phaseProgress(progress, 0.5, 0.62));
  // 中期整列度 (0 -> 1)
  const alignT = easeInOut(phaseProgress(progress, 0.54, 0.68));
  // 後期の分離度 (0 -> 1)
  const anaphaseT = easeInOut(phaseProgress(progress, 0.74, 0.88));
  // 終期でのほぐれ
  const decondenseT = easeInOut(phaseProgress(progress, 0.88, 0.98));

  const effectiveCondense = condenseT * (1 - decondenseT * 0.5);

  for (const ch of CHROMOSOMES) {
    const len = ch.length * r * lerp(1.0, 0.82, effectiveCondense);
    const thick = ch.thickness * lerp(0.7, 1.25, effectiveCondense);

    // 位置計算
    const startX = cx + ch.interphaseOffset.x * r;
    const startY = cy + ch.interphaseOffset.y * r;
    const metaX = cx;
    const metaY = cy + ch.metaphaseY * r;

    const baseX = lerp(startX, metaX, alignT);
    const baseY = lerp(startY, metaY, alignT);
    const angle = lerp(ch.interphaseOffset.angle, 0, alignT);

    // 後期で左右の極へ移動
    const targetPoleDist = lerp(r * 0.65, r * 0.82, cytoT);
    const splitOffset = lerp(0, targetPoleDist, anaphaseT);

    if (anaphaseT <= 0.01) {
      // 分離前：G1期は [赤|赤] の1本、S期以降は半保存的複製で [赤|青] と [青|赤] の2本1組
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(angle);

      const openT = easeInOut(replicationT);
      const sisterGap = lerp(0, lerp(thick * 1.15, thick * 0.85, condenseT), openT);
      const xBend = lerp(0, 0.14, openT) + condenseT * 0.24;

      if (replicationT <= 0.01) {
        // G1期: 元々の二本鎖 [赤 | 赤]
        drawDuplexChromatid(
          ctx,
          0,
          0,
          len,
          thick,
          RED_CHROMOSOME,
          RED_DARK,
          RED_CHROMOSOME,
          RED_DARK,
          1,
          1,
          0
        );
      } else {
        // S期〜中期: 左の染色分体 [赤 | 青]、右の染色分体 [青 | 赤]
        drawDuplexChromatid(
          ctx,
          -sisterGap * 0.5,
          0,
          len,
          thick,
          RED_CHROMOSOME,
          RED_DARK,
          BLUE_CHROMOSOME,
          BLUE_DARK,
          1,
          replicationT,
          -xBend
        );
        drawDuplexChromatid(
          ctx,
          sisterGap * 0.5,
          0,
          len,
          thick,
          BLUE_CHROMOSOME,
          BLUE_DARK,
          RED_CHROMOSOME,
          RED_DARK,
          replicationT,
          1,
          xBend
        );
      }

      // 動原体（セントロメア）
      ctx.fillStyle = CENTROMERE_COLOR;
      ctx.beginPath();
      ctx.arc(0, 0, thick * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else {
      // 後期以降：X字型から「くの字」に反転して紡錘糸に引かれながら両極へ移動
      const pullIn = easeInOut(phaseProgress(progress, 0.74, 0.79));
      const pullOut = easeInOut(phaseProgress(progress, 0.86, 0.93));
      const pullBend = 0.56 * (1 - pullOut);
      const leftBend = lerp(-0.38, pullBend, pullIn);
      const rightBend = lerp(0.38, -pullBend, pullIn);

      // 左極へ移動する染色分体 [赤 | 青]（くの字 <）
      ctx.save();
      ctx.translate(baseX - splitOffset, baseY);
      drawDuplexChromatid(
        ctx,
        0,
        0,
        len,
        thick,
        RED_CHROMOSOME,
        RED_DARK,
        BLUE_CHROMOSOME,
        BLUE_DARK,
        1,
        1,
        leftBend
      );
      ctx.fillStyle = CENTROMERE_COLOR;
      ctx.beginPath();
      ctx.arc(0, 0, thick * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 右極へ移動する染色分体 [青 | 赤]（くの字 >）
      ctx.save();
      ctx.translate(baseX + splitOffset, baseY);
      drawDuplexChromatid(
        ctx,
        0,
        0,
        len,
        thick,
        BLUE_CHROMOSOME,
        BLUE_DARK,
        RED_CHROMOSOME,
        RED_DARK,
        1,
        1,
        rightBend
      );
      ctx.fillStyle = CENTROMERE_COLOR;
      ctx.beginPath();
      ctx.arc(0, 0, thick * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawStrand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  width: number,
  color: string,
  strokeColor: string,
  growth: number,
  bendAngle = 0
): void {
  const halfLen = (length / 2) * Math.max(0.05, Math.min(1, growth));
  const dx = Math.sin(bendAngle) * halfLen;
  const dy = Math.cos(bendAngle) * halfLen;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawPath = () => {
    ctx.beginPath();
    ctx.moveTo(x + dx, y - dy);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx, y + dy);
  };

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = width + 2.4;
  drawPath();
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  drawPath();
  ctx.stroke();
  ctx.restore();
}

function drawDuplexChromatid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  thickness: number,
  leftColor: string,
  leftStroke: string,
  rightColor: string,
  rightStroke: string,
  leftGrowth: number,
  rightGrowth: number,
  bendAngle = 0
): void {
  const strandW = thickness * 0.44;
  const strandOffset = thickness * 0.28;
  drawStrand(ctx, x - strandOffset, y, length, strandW, leftColor, leftStroke, leftGrowth, bendAngle);
  drawStrand(ctx, x + strandOffset, y, length, strandW, rightColor, rightStroke, rightGrowth, bendAngle);
}

export const GRAPH_PAD = {
  left: 48,
  right: 16,
  top: 22,
  bottom: 24,
} as const;

/**
 * 1細胞あたりのDNA量グラフを描画する（progress に応じて左から線が伸びる）
 */
export function renderDnaGraph(
  ctx: CanvasRenderingContext2D,
  { progress, width, height }: RenderOptions
): void {
  ctx.clearRect(0, 0, width, height);

  const plotX = GRAPH_PAD.left;
  const plotW = Math.max(40, width - GRAPH_PAD.left - GRAPH_PAD.right);
  const plotY = GRAPH_PAD.top;
  const plotH = Math.max(30, height - GRAPH_PAD.top - GRAPH_PAD.bottom);

  const xAt = (p: number) => plotX + p * plotW;
  const yAt = (dna: number) => plotY + plotH - ((dna - 0.5) / 2.0) * plotH; // 0.5..2.5 を表示範囲に

  ctx.save();

  // 1. 各フェーズの背景帯とラベル
  ctx.font = "600 11px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";

  for (const phase of CELL_PHASES) {
    const x1 = xAt(phase.start);
    const x2 = xAt(phase.end);
    const isMitosis = phase.category !== "間期";
    ctx.fillStyle = isMitosis ? "rgba(124, 58, 237, 0.06)" : "rgba(13, 148, 136, 0.05)";
    ctx.fillRect(x1, plotY, x2 - x1, plotH);

    // 区切り線
    if (phase.start > 0) {
      ctx.strokeStyle = "rgba(100, 116, 139, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, plotY);
      ctx.lineTo(x1, plotY + plotH);
      ctx.stroke();
    }

    // 上部ラベル
    ctx.fillStyle = "#475569";
    ctx.fillText(phase.shortName, (x1 + x2) / 2, plotY - 4);
  }

  // 2. 横軸・縦軸グリッド（相対値: 1, 2）
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const level of [1, 2]) {
    const y = yAt(level);
    ctx.strokeStyle = "rgba(100, 116, 139, 0.25)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(plotX, y);
    ctx.lineTo(plotX + plotW, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#334155";
    ctx.font = "700 11px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(String(level), plotX - 8, y);
  }

  // 枠線
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 1;
  ctx.strokeRect(plotX, plotY, plotW, plotH);

  // 3. 進行度に応じたDNA量ライン（0 -> progress、DNA_DROP_AT で真下に垂直落下）
  const pClamped = Math.max(0, Math.min(1, progress));
  const points: Array<{ x: number; y: number }> = [];

  const addPoint = (t: number, dna: number) => {
    points.push({ x: xAt(t), y: yAt(dna) });
  };

  addPoint(0, 1);
  if (pClamped > 0.16) {
    addPoint(0.16, 1);
  }
  if (pClamped > 0.38) {
    addPoint(0.38, 2);
  } else if (pClamped > 0.16) {
    addPoint(pClamped, getDnaAmountAt(pClamped));
  }
  if (pClamped >= DNA_DROP_AT) {
    // 終期の終わりで真下に垂直に落ちる
    addPoint(DNA_DROP_AT, 2);
    addPoint(DNA_DROP_AT, 1);
    if (pClamped > DNA_DROP_AT) {
      addPoint(pClamped, 1);
    }
  } else if (pClamped > 0.38) {
    addPoint(pClamped, 2);
  } else if (pClamped <= 0.16) {
    addPoint(pClamped, 1);
  }

  // 塗りつぶしエリア
  ctx.beginPath();
  ctx.moveTo(points[0]!.x, plotY + plotH);
  for (const pt of points) {
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.lineTo(points[points.length - 1]!.x, plotY + plotH);
  ctx.closePath();
  ctx.fillStyle = "rgba(0, 107, 95, 0.14)";
  ctx.fill();

  // 実線
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const pt = points[i]!;
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.strokeStyle = "#006B5F";
  ctx.lineWidth = 3;
  ctx.lineJoin = "miter";
  ctx.stroke();

  // 4. 現在位置マーカー
  const curX = xAt(pClamped);
  const curY = yAt(getDnaAmountAt(pClamped));

  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(curX, plotY);
  ctx.lineTo(curX, plotY + plotH);
  ctx.stroke();

  ctx.fillStyle = "#F59E0B";
  ctx.beginPath();
  ctx.arc(curX, curY, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 下部タイトル
  ctx.fillStyle = "#475569";
  ctx.font = "600 11px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("時間（細胞周期の進行）", plotX + plotW / 2, plotY + plotH + 6);

  ctx.restore();
}
