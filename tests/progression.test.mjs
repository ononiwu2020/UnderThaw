import test from "node:test";
import assert from "node:assert/strict";
import { GameEngine } from "../src/engine.js";

globalThis.window = { matchMedia: () => ({ matches: false }), __freeRide: false };
function game(layer = 2) {
  const g = Object.create(GameEngine.prototype);
  Object.assign(g, {
    mode: "PLAYING", endless: false, layerIndex: layer, layerElapsed: 100,
    score: 100000, layerStartScore: 0, bossStarted: false, bossDefeated: false,
    w: 1280, h: 720, sound: { playLayerClear() {} },
    grantCurrency() {}, grantXp() {}, emitConfetti() {}, showBanner() {},
    spawnWyrm() { this.wyrm = { hp: 5 }; },
    getEndStats: () => ({ victory: true }),
    cb: { onEnd() {}, onUpgrade() {} }
  });
  return g;
}
test("final layer requires the Wyrm after score and time goals", () => {
  const g = game();
  g.checkLayerProgress();
  assert.equal(g.mode, "PLAYING");
  assert.equal(g.bossStarted, true);
  assert.equal(g.wyrm.hp, 5);
  g.checkLayerProgress();
  assert.equal(g.mode, "PLAYING");
  g.bossDefeated = true;
  g.checkLayerProgress();
  assert.equal(g.mode, "PLAYING");
  assert.equal(g.layerReady, true);
  g.continueLayer();
  assert.equal(g.mode, "VICTORY");
});
test("early score cannot skip the layer time goal", () => {
  const g = game(0);
  g.layerElapsed = 1;
  g.checkLayerProgress();
  assert.equal(g.mode, "PLAYING");
  g.layerElapsed = 50;
  g.pickUpgradeChoices = () => [];
  g.checkLayerProgress();
  assert.equal(g.mode, "PLAYING");
  assert.equal(g.layerReady, true);
  g.continueLayer();
  assert.equal(g.mode, "UPGRADE");
});
test("small touch screens get fewer surprises", () => {
  const g = game(0);
  window.matchMedia = () => ({ matches: true });
  g.w = 640; g.h = 360;
  const cfg = g.getLayerConfig(0);
  assert.ok(cfg.minLayerCount < 22);
  assert.ok(cfg.quota >= 7500);
  window.matchMedia = () => ({ matches: false });
});

test("tutorial cannot advance the layer", () => {
  const g = game(0);
  g.tutorialActive = true;
  g.checkLayerProgress();
  g.continueLayer();
  assert.equal(g.mode, "PLAYING");
  assert.ok(!g.layerReady);
});

test("players may continue exploring after completing a goal", () => {
  const g = game(0);
  g.checkLayerProgress();
  for (let i = 0; i < 10; i++) g.checkLayerProgress();
  assert.equal(g.mode, "PLAYING");
  assert.equal(g.layerReady, true);
});
