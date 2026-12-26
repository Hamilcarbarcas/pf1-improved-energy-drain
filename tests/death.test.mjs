// Negative levels reaching the Hit Dice post one card per crossing and never apply Dead themselves.
// Run from the module root:  node tests/death.test.mjs
import assert from "node:assert/strict";

const on = {};
globalThis.Hooks = { on: (n, f) => (on[n] ??= []).push(f), once() {} };
globalThis.foundry = { utils: { escapeHTML: (s) => s, deepClone: structuredClone, randomID: () => "id", getProperty: () => undefined } };
globalThis.Actor = class {};
const cards = [];
globalThis.ChatMessage = { create: (d) => cards.push(d), getSpeaker: () => ({}) };
globalThis.game = {
  users: { activeGM: { isSelf: true } }, user: { isGM: true }, settings: { get: () => undefined },
  i18n: { format: (k) => k, localize: (k) => k },
  time: { worldTime: 0 },
};
const { deriveTotal } = await import("../src/scripts/instances.mjs");
await import("../src/scripts/death.mjs");

const flags = { instances: [] };
const actor = Object.assign(new Actor(), {
  uuid: "Actor.a", name: "Vigo", items: [], statuses: new Set(), flags: { "pf1-improved-energy-drain": flags },
  system: { attributes: { hd: { total: 2 } } },
  getFlag: (_s, k) => flags[k],
  setFlag: async (_s, k, v) => { flags[k] = v; await update(); },
  unsetFlag: async (_s, k) => { delete flags[k]; await update(); },
  setCondition: async () => assert.fail("Dead was applied without a click"),
});
const update = () => Promise.all(on.updateActor.map((f) => f(actor)));
const levels = (n) => { flags.instances = Array.from({ length: n }, (_, i) => ({ id: `${i}`, kind: "permanent", amount: 1, active: true })); };

levels(1);
await update();
assert.equal(cards.length, 0);

levels(2);
assert.equal(deriveTotal(actor), 2);
await Promise.all([update(), update()]);
await update();
assert.equal(cards.length, 1);
assert.match(cards[0].content, /pf1-ied-dead/);

levels(1);
await update();
levels(2);
await update();
assert.equal(cards.length, 2);
console.log("3 passed");
