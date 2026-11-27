import { CELL_PHASES, DNA_DROP_AT, getDnaAmountAt } from "./phases.js";
const RED_STRAND = "#E11D48"; // 元々のDNA鎖（赤）
const BLUE_STRAND = "#2563EB"; // 新しく合成されたDNA鎖（青）
const PURPLE_CHROMOSOME = "#7C3AED"; // 凝縮した染色体（赤＋青＝紫）
const PURPLE_DARK = "#4C1D95";
const KINETOCHORE_COLOR = "#F59E0B"; // キネトコア（動原体）
const COHESIN_COLOR = "#10B981"; // コヒーシン（接着リング）
function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
}
function easeInOut(t) {
    const c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}
function phaseProgress(p, start, end) {
    if (p <= start)
        return 0;
    if (p >= end)
        return 1;
    return (p - start) / (end - start);
}
/**
 * 細胞周期の現在の進行度 (0..1) に応じて Canvas に細胞とDNA/染色体を描画する
 */
export function renderCellCycle(ctx, { progress, width, height }) {
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) * 0.35;
    // 細胞質分裂のくびれ・分離進行度（終期 0.88..0.98 で完了）
    const cytoT = easeInOut(phaseProgress(progress, 0.88, DNA_DROP_AT));
    const elongateT = easeInOut(phaseProgress(progress, 0.74, 0.92));
    // 1. 細胞膜・細胞質の描画
    drawCellMembrane(ctx, cx, cy, baseRadius, elongateT, cytoT);
    // 2. 中心体と紡錘糸の描画
    drawSpindleAndCentrosomes(ctx, cx, cy, baseRadius, progress, elongateT, cytoT);
    // 3. 核膜の描画
    drawNuclearEnvelope(ctx, cx, cy, baseRadius, progress, cytoT);
    // 4. DNA（間期・終期）および凝縮した紫色染色体（M期）の描画
    drawGeneticMaterial(ctx, cx, cy, baseRadius, progress, cytoT);
}
function drawCellMembrane(ctx, cx, cy, r, elongateT, cytoT) {
    ctx.save();
    const separation = lerp(0, r * 0.82, cytoT);
    const rx = lerp(r * 1.15, r * 1.38, elongateT);
    const ry = lerp(r * 0.96, r * 0.9, elongateT);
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
    }
    else if (cytoT >= 0.95) {
        const daughterR = r * 0.78;
        for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(cx + dir * separation, cy, daughterR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }
    else {
        const lobeR = lerp(ry, r * 0.78, cytoT);
        const pinchY = lerp(ry, r * 0.12, cytoT);
        const leftX = cx - separation;
        const rightX = cx + separation;
        ctx.beginPath();
        ctx.moveTo(cx, cy - pinchY);
        ctx.bezierCurveTo(cx + separation * 0.45, cy - pinchY, rightX - lobeR * 0.3, cy - lobeR, rightX, cy - lobeR);
        ctx.arc(rightX, cy, lobeR, -Math.PI / 2, Math.PI / 2, false);
        ctx.bezierCurveTo(rightX - lobeR * 0.3, cy + lobeR, cx + separation * 0.45, cy + pinchY, cx, cy + pinchY);
        ctx.bezierCurveTo(cx - separation * 0.45, cy + pinchY, leftX + lobeR * 0.3, cy + lobeR, leftX, cy + lobeR);
        ctx.arc(leftX, cy, lobeR, Math.PI / 2, -Math.PI / 2, false);
        ctx.bezierCurveTo(leftX + lobeR * 0.3, cy - lobeR, cx - separation * 0.45, cy - pinchY, cx, cy - pinchY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
}
function drawNuclearEnvelope(ctx, cx, cy, r, progress, cytoT) {
    let alpha = 0;
    if (progress < 0.5) {
        alpha = 1;
    }
    else if (progress < 0.6) {
        alpha = 1 - phaseProgress(progress, 0.5, 0.6);
    }
    else if (progress >= 0.88) {
        alpha = easeInOut(phaseProgress(progress, 0.88, 0.96));
    }
    if (alpha <= 0.02)
        return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#0D9488";
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    if (progress < 0.65) {
        const nucR = r * 0.62;
        ctx.beginPath();
        ctx.arc(cx, cy, nucR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    else {
        const separation = lerp(r * 0.65, r * 0.82, cytoT);
        const nucR = r * 0.46;
        for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(cx + dir * separation, cy, nucR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }
    ctx.restore();
}
function drawSpindleAndCentrosomes(ctx, cx, cy, r, progress, elongateT, cytoT) {
    if (progress < 0.38 || progress > 0.97)
        return;
    const moveT = easeInOut(phaseProgress(progress, 0.42, 0.58));
    const poleDist = lerp(r * 0.28, r * 1.04, moveT) + lerp(0, r * 0.14, elongateT);
    const leftPoleX = cx - poleDist;
    const rightPoleX = cx + poleDist;
    let spindleAlpha = 0;
    if (progress >= 0.5 && progress < 0.62) {
        spindleAlpha = phaseProgress(progress, 0.5, 0.62);
    }
    else if (progress >= 0.62 && progress < 0.88) {
        spindleAlpha = 1;
    }
    else if (progress >= 0.88) {
        spindleAlpha = 1 - phaseProgress(progress, 0.88, 0.96);
    }
    ctx.save();
    if (spindleAlpha > 0.02) {
        ctx.globalAlpha = spindleAlpha * 0.42;
        ctx.strokeStyle = "#64748B";
        ctx.lineWidth = 1.5;
        for (const oy of [-0.34, 0.34]) {
            ctx.beginPath();
            ctx.moveTo(leftPoleX, cy);
            ctx.quadraticCurveTo(cx, cy + oy * r * 1.18, rightPoleX, cy);
            ctx.stroke();
        }
        // キネトコア微小管（左右のキネトコアに結合し、後期に短くなる）
        const anaphaseT = easeInOut(phaseProgress(progress, 0.74, 0.88));
        const targetPoleDist = lerp(r * 0.65, r * 0.82, cytoT);
        const kinetochoreBaseOffset = 10;
        const splitOffset = lerp(kinetochoreBaseOffset, targetPoleDist, anaphaseT);
        ctx.globalAlpha = spindleAlpha * 0.78;
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(leftPoleX, cy);
        ctx.lineTo(cx - splitOffset, cy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rightPoleX, cy);
        ctx.lineTo(cx + splitOffset, cy);
        ctx.stroke();
    }
    // 中心体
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
/**
 * 縦方向のDNA二重らせんを描画する
 */
function drawDnaHelixSegment(ctx, centerX, yTop, yBottom, amplitude, wavelength, colorA, colorB, phaseOffset, alpha) {
    if (yBottom <= yTop + 1 || alpha <= 0.01)
        return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const step = 3;
    // 塩基対の横棒（ラング）
    ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
    ctx.lineWidth = 1.6;
    for (let y = yTop + 5; y < yBottom - 3; y += 9) {
        const theta = (y / wavelength) * Math.PI * 2 + phaseOffset;
        const x1 = centerX + Math.sin(theta) * amplitude;
        const x2 = centerX - Math.sin(theta) * amplitude;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
    }
    // 鎖A
    ctx.strokeStyle = colorA;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let y = yTop; y <= yBottom; y += step) {
        const theta = (y / wavelength) * Math.PI * 2 + phaseOffset;
        const x = centerX + Math.sin(theta) * amplitude;
        if (y === yTop)
            ctx.moveTo(x, y);
        else
            ctx.lineTo(x, y);
    }
    ctx.stroke();
    // 鎖B（位相πずれ）
    ctx.strokeStyle = colorB;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let y = yTop; y <= yBottom; y += step) {
        const theta = (y / wavelength) * Math.PI * 2 + phaseOffset;
        const x = centerX - Math.sin(theta) * amplitude;
        if (y === yTop)
            ctx.moveTo(x, y);
        else
            ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
}
/**
 * 1本の凝縮した紫色染色分体を描画する（bendAngle により X字型・くの字を表現）
 */
function drawPurpleChromatid(ctx, x, y, length, width, bendAngle, alpha) {
    if (alpha <= 0.01)
        return;
    const halfLen = length / 2;
    const dx = Math.sin(bendAngle) * halfLen;
    const dy = Math.cos(bendAngle) * halfLen;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const drawPath = () => {
        ctx.beginPath();
        ctx.moveTo(x + dx, y - dy);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx, y + dy);
    };
    // 外枠
    ctx.strokeStyle = PURPLE_DARK;
    ctx.lineWidth = width + 3;
    drawPath();
    ctx.stroke();
    // 本体（赤＋青が凝縮した紫）
    ctx.strokeStyle = PURPLE_CHROMOSOME;
    ctx.lineWidth = width;
    drawPath();
    ctx.stroke();
    // ハイライト（立体感）
    ctx.strokeStyle = "rgba(233, 213, 255, 0.35)";
    ctx.lineWidth = width * 0.28;
    drawPath();
    ctx.stroke();
    ctx.restore();
}
function drawKinetochore(ctx, x, y, radius, alpha) {
    if (alpha <= 0.01)
        return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = KINETOCHORE_COLOR;
    ctx.strokeStyle = "#B45309";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}
function drawGeneticMaterial(ctx, cx, cy, r, progress, cytoT) {
    const replicationT = phaseProgress(progress, 0.16, 0.38);
    const condenseT = easeInOut(phaseProgress(progress, 0.5, 0.62));
    const anaphaseT = easeInOut(phaseProgress(progress, 0.74, 0.88));
    const decondenseT = easeInOut(phaseProgress(progress, 0.89, 0.97));
    // === A. 間期（G1・S・G2）〜前期前半：ほぐれたDNA二重らせんと半保存的複製 ===
    if (progress < 0.62) {
        const dnaAlpha = 1 - condenseT;
        const dnaLen = lerp(r * 0.94, r * 0.66, condenseT);
        const yTop = cy - dnaLen / 2;
        const yBottom = cy + dnaLen / 2;
        const amp = lerp(11, 6, condenseT);
        const wl = 34;
        if (replicationT <= 0.01) {
            // G1期：元のDNA二重らせん（赤＋赤）
            drawDnaHelixSegment(ctx, cx, yTop, yBottom, amp, wl, RED_STRAND, RED_STRAND, 0, dnaAlpha);
        }
        else if (replicationT < 0.99) {
            // S期：複製フォークが下から上へ進行し、2本の「赤＋青」ハイブリッド二重らせんが形成される
            const forkY = lerp(yBottom, yTop, replicationT);
            const branchSep = lerp(16, 26, replicationT) * (1 - condenseT * 0.4);
            // 未複製の上部（赤＋赤）
            drawDnaHelixSegment(ctx, cx, yTop, forkY, amp, wl, RED_STRAND, RED_STRAND, 0, dnaAlpha);
            // 複製フォークのY字分岐線
            ctx.save();
            ctx.globalAlpha = dnaAlpha;
            ctx.strokeStyle = RED_STRAND;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, forkY);
            ctx.lineTo(cx - branchSep, Math.min(yBottom, forkY + 14));
            ctx.moveTo(cx, forkY);
            ctx.lineTo(cx + branchSep, Math.min(yBottom, forkY + 14));
            ctx.stroke();
            // 複製フォークの酵素マーカー（ヘリカーゼ／DNAポリメラーゼのイメージ）
            ctx.fillStyle = "#F59E0B";
            ctx.beginPath();
            ctx.arc(cx, forkY, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            // 複製済みの下部2本（左：赤＋青、右：青＋赤）
            const startY = Math.min(yBottom, forkY + 10);
            drawDnaHelixSegment(ctx, cx - branchSep, startY, yBottom, amp * 0.85, wl, RED_STRAND, BLUE_STRAND, 0.5, dnaAlpha);
            drawDnaHelixSegment(ctx, cx + branchSep, startY, yBottom, amp * 0.85, wl, BLUE_STRAND, RED_STRAND, 0.5, dnaAlpha);
        }
        else {
            // G2期〜前期前半：2本の「赤＋青」DNA二重らせんがコヒーシンで束ねられている
            const branchSep = lerp(26, 10, condenseT);
            drawDnaHelixSegment(ctx, cx - branchSep, yTop, yBottom, amp * 0.85, wl, RED_STRAND, BLUE_STRAND, 0.5, dnaAlpha);
            drawDnaHelixSegment(ctx, cx + branchSep, yTop, yBottom, amp * 0.85, wl, BLUE_STRAND, RED_STRAND, 0.5, dnaAlpha);
            // コヒーシンリング（2本のDNAを接着）
            ctx.save();
            ctx.globalAlpha = dnaAlpha * 0.85;
            ctx.strokeStyle = COHESIN_COLOR;
            ctx.lineWidth = 2.5;
            for (const offsetY of [-dnaLen * 0.22, 0, dnaLen * 0.22]) {
                ctx.beginPath();
                ctx.ellipse(cx, cy + offsetY, branchSep + amp + 4, 5, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }
    // === B. 前期〜後期〜終期前半：凝縮した紫色の染色体（X字型 → 縦裂 → くの字） ===
    if (progress >= 0.5) {
        const chromoAlpha = condenseT * (1 - decondenseT);
        const chromoLen = r * 0.56;
        const chromoWidth = 15;
        if (anaphaseT <= 0.01) {
            // 前期〜中期：紫色の X字型染色体（左：>、右：< がセントロメアで接着）
            const xBend = 0.36;
            const centerGap = 11;
            drawPurpleChromatid(ctx, cx - centerGap * 0.5, cy, chromoLen, chromoWidth, -xBend, chromoAlpha);
            drawPurpleChromatid(ctx, cx + centerGap * 0.5, cy, chromoLen, chromoWidth, xBend, chromoAlpha);
            // セントロメアのコヒーシンリング（後期開始まで2本を強く接着）
            ctx.save();
            ctx.globalAlpha = chromoAlpha;
            ctx.strokeStyle = COHESIN_COLOR;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, centerGap + 6, 7, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            // 左右それぞれの姉妹染色分体の外側に形成されたキネトコア（動原体）
            drawKinetochore(ctx, cx - centerGap * 0.5 - 5, cy, 5.5, chromoAlpha);
            drawKinetochore(ctx, cx + centerGap * 0.5 + 5, cy, 5.5, chromoAlpha);
        }
        else {
            // 後期〜終期：セパラーゼによりコヒーシンが切断 → 縦裂 → くの字（< / >）で両極へ移動
            const targetPoleDist = lerp(r * 0.65, r * 0.82, cytoT);
            const splitOffset = lerp(6, targetPoleDist, anaphaseT);
            const pullIn = easeInOut(phaseProgress(progress, 0.74, 0.79));
            const pullOut = easeInOut(phaseProgress(progress, 0.86, 0.92));
            const pullBend = 0.58 * (1 - pullOut);
            const leftBend = lerp(-0.36, pullBend, pullIn);
            const rightBend = lerp(0.36, -pullBend, pullIn);
            // コヒーシン切断の瞬間エフェクト（0.74..0.77）
            if (progress < 0.77) {
                const snapT = phaseProgress(progress, 0.74, 0.77);
                ctx.save();
                ctx.globalAlpha = (1 - snapT) * 0.9;
                ctx.strokeStyle = COHESIN_COLOR;
                ctx.lineWidth = 2.5;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.ellipse(cx, cy, 18 + snapT * 14, 9 + snapT * 6, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
            // 左極へ移動する娘染色体（紫・くの字 <）
            drawPurpleChromatid(ctx, cx - splitOffset, cy, chromoLen, chromoWidth, leftBend, chromoAlpha);
            drawKinetochore(ctx, cx - splitOffset - 4, cy, 5, chromoAlpha);
            // 右極へ移動する娘染色体（紫・くの字 >）
            drawPurpleChromatid(ctx, cx + splitOffset, cy, chromoLen, chromoWidth, rightBend, chromoAlpha);
            drawKinetochore(ctx, cx + splitOffset + 4, cy, 5, chromoAlpha);
        }
    }
    // === C. 終期後半：脱凝縮して再び「赤＋青のDNA二重らせん」へ戻る ===
    if (decondenseT > 0.01) {
        const separation = lerp(r * 0.65, r * 0.82, cytoT);
        const dnaLen = lerp(r * 0.52, r * 0.68, decondenseT);
        const yTop = cy - dnaLen / 2;
        const yBottom = cy + dnaLen / 2;
        // 左の娘細胞（赤＋青のハイブリッドDNA二重らせん）
        drawDnaHelixSegment(ctx, cx - separation, yTop, yBottom, 9, 30, RED_STRAND, BLUE_STRAND, 0.4, decondenseT);
        // 右の娘細胞（青＋赤のハイブリッドDNA二重らせん）
        drawDnaHelixSegment(ctx, cx + separation, yTop, yBottom, 9, 30, BLUE_STRAND, RED_STRAND, 0.4, decondenseT);
    }
}
export const GRAPH_PAD = {
    left: 48,
    right: 16,
    top: 22,
    bottom: 24,
};
/**
 * 1細胞あたりのDNA量グラフを描画する（progress に応じて左から線が伸びる）
 */
export function renderDnaGraph(ctx, { progress, width, height }) {
    ctx.clearRect(0, 0, width, height);
    const plotX = GRAPH_PAD.left;
    const plotW = Math.max(40, width - GRAPH_PAD.left - GRAPH_PAD.right);
    const plotY = GRAPH_PAD.top;
    const plotH = Math.max(30, height - GRAPH_PAD.top - GRAPH_PAD.bottom);
    const xAt = (p) => plotX + p * plotW;
    const yAt = (dna) => plotY + plotH - ((dna - 0.5) / 2.0) * plotH;
    ctx.save();
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    for (const phase of CELL_PHASES) {
        const x1 = xAt(phase.start);
        const x2 = xAt(phase.end);
        const isMitosis = phase.category !== "間期";
        ctx.fillStyle = isMitosis ? "rgba(124, 58, 237, 0.06)" : "rgba(13, 148, 136, 0.05)";
        ctx.fillRect(x1, plotY, x2 - x1, plotH);
        if (phase.start > 0) {
            ctx.strokeStyle = "rgba(100, 116, 139, 0.22)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x1, plotY);
            ctx.lineTo(x1, plotY + plotH);
            ctx.stroke();
        }
        ctx.fillStyle = "#475569";
        ctx.fillText(phase.shortName, (x1 + x2) / 2, plotY - 4);
    }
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
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 1;
    ctx.strokeRect(plotX, plotY, plotW, plotH);
    const pClamped = Math.max(0, Math.min(1, progress));
    const points = [];
    const addPoint = (t, dna) => {
        points.push({ x: xAt(t), y: yAt(dna) });
    };
    addPoint(0, 1);
    if (pClamped > 0.16) {
        addPoint(0.16, 1);
    }
    if (pClamped > 0.38) {
        addPoint(0.38, 2);
    }
    else if (pClamped > 0.16) {
        addPoint(pClamped, getDnaAmountAt(pClamped));
    }
    if (pClamped >= DNA_DROP_AT) {
        addPoint(DNA_DROP_AT, 2);
        addPoint(DNA_DROP_AT, 1);
        if (pClamped > DNA_DROP_AT) {
            addPoint(pClamped, 1);
        }
    }
    else if (pClamped > 0.38) {
        addPoint(pClamped, 2);
    }
    else if (pClamped <= 0.16) {
        addPoint(pClamped, 1);
    }
    ctx.beginPath();
    ctx.moveTo(points[0].x, plotY + plotH);
    for (const pt of points) {
        ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(points[points.length - 1].x, plotY + plotH);
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 107, 95, 0.14)";
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        if (i === 0)
            ctx.moveTo(pt.x, pt.y);
        else
            ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = "#006B5F";
    ctx.lineWidth = 3;
    ctx.lineJoin = "miter";
    ctx.stroke();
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
    ctx.fillStyle = "#475569";
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("時間（細胞周期の進行）", plotX + plotW / 2, plotY + plotH + 6);
    ctx.restore();
}
