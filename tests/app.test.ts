import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CELL_PHASES, clampProgress, getDnaAmountAt, getPhaseAt } from "../src/phases.ts";

test("CELL_PHASES covers 0 to 1 continuously without gaps", () => {
  assert.equal(CELL_PHASES.length, 7);
  assert.equal(CELL_PHASES[0]?.start, 0);
  assert.equal(CELL_PHASES[CELL_PHASES.length - 1]?.end, 1);

  for (let i = 0; i < CELL_PHASES.length - 1; i++) {
    const curr = CELL_PHASES[i]!;
    const next = CELL_PHASES[i + 1]!;
    assert.equal(curr.end, next.start, `${curr.id}.end should equal ${next.id}.start`);
    assert.ok(curr.points.length >= 2, `${curr.id} should have at least 2 points`);
  }
});

test("getPhaseAt returns expected phase across boundaries", () => {
  assert.equal(getPhaseAt(-0.5).id, "g1");
  assert.equal(getPhaseAt(0).id, "g1");
  assert.equal(getPhaseAt(0.2).id, "s");
  assert.equal(getPhaseAt(0.65).id, "metaphase");
  assert.equal(getPhaseAt(0.8).id, "anaphase");
  assert.equal(getPhaseAt(1.0).id, "telophase");
  assert.equal(getPhaseAt(1.5).id, "telophase");
});

test("clampProgress clamps and handles non-finite values", () => {
  assert.equal(clampProgress(-1), 0);
  assert.equal(clampProgress(0.42), 0.42);
  assert.equal(clampProgress(2), 1);
  assert.equal(clampProgress(Number.NaN), 0);
});

test("getDnaAmountAt models 1 -> 2 -> 1 across cell cycle", () => {
  assert.equal(getDnaAmountAt(0), 1);
  assert.equal(getDnaAmountAt(0.15), 1);
  assert.ok(Math.abs(getDnaAmountAt(0.27) - 1.5) < 1e-9);
  assert.equal(getDnaAmountAt(0.5), 2);
  assert.equal(getDnaAmountAt(0.97), 2);
  assert.equal(getDnaAmountAt(0.98), 1);
  assert.equal(getDnaAmountAt(1), 1);
});

test("index.html contains all DOM IDs referenced by src/app.ts and matching asset versions", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const appTs = readFileSync(new URL("../src/app.ts", import.meta.url), "utf8");

  const idMatches = [...appTs.matchAll(/byId<[^>]+>\("([^"]+)"\)/g)];
  assert.ok(idMatches.length > 0, "Expected byId calls in src/app.ts");

  for (const m of idMatches) {
    const id = m[1]!;
    assert.ok(
      html.includes(`id="${id}"`),
      `index.html is missing element with id="${id}"`
    );
  }

  const cssVer = html.match(/style\.css\?v=([^"]+)/)?.[1];
  const jsVer = html.match(/js\/app\.js\?v=([^"]+)/)?.[1];
  assert.ok(cssVer && jsVer, "Expected ?v= cache-busting params on CSS and JS");
  assert.equal(cssVer, jsVer, "CSS and JS cache-busting versions should match");
});
