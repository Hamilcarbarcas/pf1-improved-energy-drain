/**
 * PF1 Improved Energy Drain — lifecycle engine.
 *
 * Drives the time-based transitions, on the active GM only:
 *   - Temporary instances are pruned once world time passes their `expires`.
 *   - Bestowed instances trigger their Fortitude save once world time passes
 *     `saveDue` (see save-card.mjs); success removes them, failure converts
 *     them to permanent.
 *
 * The checks are `now >= threshold`, so a large time jump (the GM advancing
 * days at once) resolves everything due in a single pass. Runs on every
 * `updateWorldTime` and once at `ready` to catch up on time elapsed while the
 * world was closed.
 */

import { isActiveGM } from "./common.mjs";
import { mutate, notifyRest, onRest, useAlternateRules } from "./energy-drain.mjs";
import { readInstances } from "./instances.mjs";
import { promptBestowedSave, promptHouseRuleSave } from "./save-card.mjs";

/**
 * Every actor that might carry instances: world actors plus any token actors
 * on the canvas (covers unlinked NPCs on the active scene).
 *
 * @returns {Set<Actor>}
 */
function collectActors() {
  const actors = new Set(game.actors);
  for (const token of canvas?.tokens?.placeables ?? []) {
    if (token.actor) actors.add(token.actor);
  }
  return actors;
}

/**
 * @param {Actor} actor
 * @param {number} at - Current world time (seconds).
 */
function processActor(actor, at, rawMode) {
  const list = readInstances(actor);
  if (!list.length) return;

  // Temporary levels always expire, regardless of recovery mode.
  if (list.some((i) => i.kind === "temporary" && at >= i.expires)) {
    mutate(actor, "pruneExpired", { at });
  }

  // Standard rules only: prompt the per-level save once a bestowal is due.
  // (The alternate rules recover on rest instead — see the rest hooks below.)
  if (!rawMode) return;
  for (const inst of list) {
    if (inst.kind === "bestowed" && inst.dc != null && at >= inst.saveDue) {
      promptBestowedSave(actor, inst);
    }
  }
}

function processAll() {
  if (!isActiveGM()) return;
  const at = game.time.worldTime;
  const rawMode = !useAlternateRules();
  for (const actor of collectActors()) processActor(actor, at, rawMode);
}

Hooks.on("updateWorldTime", processAll);
Hooks.once("ready", processAll);

/**
 * House-rule recovery: on a full rest (once per day), roll one Fortitude save to
 * shed a negative level.
 *
 * Two ways to rest:
 *   - PF1's own rest (the sheet button, `actor.performRest`). Its hook fires
 *     only on the resting client, which tells the active GM (notifyRest): the
 *     GM creates the roll request even when a player rested, since
 *     `createRequest` is GM-only. A rest that restores no daily uses is a short
 *     one and owes nothing. PF1 v11 leaves `restoreDailyUses` out of the hook's
 *     options when the caller did, and then it defaults to true.
 *   - astora-mod's Rest Manager, which does not go through PF1's rest. Its hook
 *     fires on every client, so only the active GM acts, once per rester.
 */
onRest((actor) => {
  if (useAlternateRules()) promptHouseRuleSave(actor);
});

Hooks.on("pf1ActorRest", (actor, options) => {
  if (!useAlternateRules() || options?.restoreDailyUses === false) return;
  notifyRest(actor);
});

Hooks.on("astoraRestEnded", (rest) => {
  if (!isActiveGM() || !useAlternateRules()) return;
  if (!rest?.resolved || rest.type === "short") return;
  for (const actor of rest.actors ?? []) promptHouseRuleSave(actor);
});
