import { CELL_PHASES, clampProgress, getPhaseAt } from "./phases.js";
import { GRAPH_PAD, renderCellCycle, renderDnaGraph } from "./renderer.js";

function byId                       (id        )    {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required element #${id}`);
  }
  return el     ;
}

const canvas = byId                   ("cycle-canvas");
const ctx = canvas.getContext("2d");
if (!ctx) {
  throw new Error("2D canvas context is not available");
}

const graphCanvas = byId                   ("dna-graph-canvas");
const graphCtx = graphCanvas.getContext("2d");
if (!graphCtx) {
  throw new Error("2D canvas context for DNA graph is not available");
}

const phaseCategoryEl = byId             ("phase-category");
const phaseTitleEl = byId             ("phase-title");
const dnaBadgeEl = byId             ("dna-badge");
const chromoBadgeEl = byId             ("chromo-badge");
const phaseSummaryEl = byId             ("phase-summary");
const phasePointsEl = byId                  ("phase-points");
const phasePillsEl = byId             ("phase-pills");
const timelineSlider = byId                  ("timeline-slider");
const btnPrev = byId                   ("btn-prev");
const btnStepBack = byId                   ("btn-step-back");
const btnPlay = byId                   ("btn-play");
const btnStepFwd = byId                   ("btn-step-fwd");
const btnNext = byId                   ("btn-next");
const btnReset = byId                   ("btn-reset");
const btnLoop = byId                   ("btn-loop");
const speedSelect = byId                   ("speed-select");

let progress = 0;
let isPlaying = false;
let isLooping = true;
let speedMultiplier = 1;
let lastTimestamp                = null;
let lastRenderedPhaseId = "";

const CYCLE_DURATION_MS = 18000;

// フェーズジャンプボタン生成
const pillButtons = new Map                           ();
for (const phase of CELL_PHASES) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "phase-pill";
  btn.textContent = phase.shortName;
  btn.addEventListener("click", () => {
    progress = phase.start + 0.005;
    updateUI();
    draw();
  });
  phasePillsEl.appendChild(btn);
  pillButtons.set(phase.id, btn);
}

function resizeCanvas()       {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement?.getBoundingClientRect();
  if (rect) {
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx .setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  const gRect = graphCanvas.getBoundingClientRect();
  if (gRect.width > 0 && gRect.height > 0) {
    const gw = Math.max(280, Math.floor(gRect.width));
    const gh = Math.max(80, Math.floor(gRect.height));
    if (graphCanvas.width !== gw * dpr || graphCanvas.height !== gh * dpr) {
      graphCanvas.width = gw * dpr;
      graphCanvas.height = gh * dpr;
      graphCtx .setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
}

function draw()       {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  renderCellCycle(ctx , { progress, width: w, height: h });

  const gw = graphCanvas.width / dpr;
  const gh = graphCanvas.height / dpr;
  renderDnaGraph(graphCtx , { progress, width: gw, height: gh });
}

function updateUI()       {
  timelineSlider.value = String(Math.round(progress * 1000));
  const phase = getPhaseAt(progress);

  if (phase.id !== lastRenderedPhaseId) {
    lastRenderedPhaseId = phase.id;
    phaseCategoryEl.textContent = phase.category;
    phaseCategoryEl.dataset.category = phase.category === "間期" ? "interphase" : "mitosis";
    phaseTitleEl.textContent = phase.name;
    dnaBadgeEl.textContent = `DNA量（相対値）: ${phase.dnaAmount}`;
    chromoBadgeEl.textContent = `染色体: ${phase.chromosomeState}`;
    phaseSummaryEl.textContent = phase.summary;

    phasePointsEl.innerHTML = "";
    for (const pt of phase.points) {
      const li = document.createElement("li");
      li.textContent = pt;
      phasePointsEl.appendChild(li);
    }

    for (const [id, btn] of pillButtons) {
      btn.classList.toggle("active", id === phase.id);
    }
  }

  btnPlay.textContent = isPlaying ? "⏸ 一時停止" : "▶ 再生";
  btnPlay.setAttribute("aria-pressed", String(isPlaying));
  btnLoop.classList.toggle("active", isLooping);
  btnLoop.setAttribute("aria-pressed", String(isLooping));
}

function stepPhase(direction        )       {
  const current = getPhaseAt(progress);
  const idx = CELL_PHASES.findIndex((p) => p.id === current.id);
  const nextIdx = Math.max(0, Math.min(CELL_PHASES.length - 1, idx + direction));
  const target = CELL_PHASES[nextIdx] ;
  progress = target.start + 0.005;
  updateUI();
  draw();
}

function tick(timestamp        )       {
  if (lastTimestamp !== null && isPlaying) {
    const dt = timestamp - lastTimestamp;
    const delta = (dt / CYCLE_DURATION_MS) * speedMultiplier;
    progress += delta;
    if (progress >= 1) {
      if (isLooping) {
        progress = progress % 1;
      } else {
        progress = 1;
        isPlaying = false;
      }
    }
    updateUI();
    draw();
  }
  lastTimestamp = timestamp;
  requestAnimationFrame(tick);
}

btnPlay.addEventListener("click", () => {
  if (!isPlaying && progress >= 0.999) {
    progress = 0;
  }
  isPlaying = !isPlaying;
  updateUI();
});

btnPrev.addEventListener("click", () => stepPhase(-1));
btnStepBack.addEventListener("click", () => {
  progress = clampProgress(progress - 0.03);
  updateUI();
  draw();
});
btnStepFwd.addEventListener("click", () => {
  progress = clampProgress(progress + 0.03);
  updateUI();
  draw();
});
btnNext.addEventListener("click", () => stepPhase(1));

// DNAグラフ上のクリック・ドラッグで時間を移動
let isDraggingGraph = false;
function seekFromGraphEvent(e              )       {
  const rect = graphCanvas.getBoundingClientRect();
  const plotW = Math.max(40, rect.width - GRAPH_PAD.left - GRAPH_PAD.right);
  const relX = e.clientX - rect.left - GRAPH_PAD.left;
  progress = clampProgress(relX / plotW);
  updateUI();
  draw();
}

graphCanvas.addEventListener("pointerdown", (e) => {
  isDraggingGraph = true;
  graphCanvas.setPointerCapture(e.pointerId);
  seekFromGraphEvent(e);
});
graphCanvas.addEventListener("pointermove", (e) => {
  if (!isDraggingGraph) return;
  seekFromGraphEvent(e);
});
graphCanvas.addEventListener("pointerup", () => {
  isDraggingGraph = false;
});
graphCanvas.addEventListener("pointercancel", () => {
  isDraggingGraph = false;
});

btnReset.addEventListener("click", () => {
  isPlaying = false;
  progress = 0;
  updateUI();
  draw();
});

btnLoop.addEventListener("click", () => {
  isLooping = !isLooping;
  updateUI();
});

speedSelect.addEventListener("change", () => {
  const val = Number(speedSelect.value);
  if (Number.isFinite(val) && val > 0) {
    speedMultiplier = val;
  }
});

timelineSlider.addEventListener("input", () => {
  progress = clampProgress(Number(timelineSlider.value) / 1000);
  updateUI();
  draw();
});

window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    btnPlay.click();
  } else if (e.code === "ArrowLeft") {
    e.preventDefault();
    stepPhase(-1);
  } else if (e.code === "ArrowRight") {
    e.preventDefault();
    stepPhase(1);
  }
});

window.addEventListener("resize", () => {
  resizeCanvas();
  draw();
});

resizeCanvas();
updateUI();
draw();
requestAnimationFrame(tick);
