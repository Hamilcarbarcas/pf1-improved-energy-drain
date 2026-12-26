/**
 * PF1 Improved Energy Drain — death check.
 *
 * A creature whose negative levels equal or exceed its Hit Dice dies. On the
 * active GM, whenever an actor's total might have changed, post a card (once,
 * on crossing the threshold) whose button applies the `dead` condition. Removing
 * the levels does not auto-revive — that is left to the GM.
 */

import { MODULE_ID, isActiveGM } from "./common.mjs";
import { deriveTotal } from "./instances.mjs";

/** Actor flag: this crossing has had its card. Cleared once the total is below the Hit Dice. */
const FLAG_NOTICED = "deathNoticed";

/** Actors whose flag is being written, since several hooks can fire for one change. */
const noticing = new Set();

async function checkDeath(actor) {
  if (!isActiveGM()) return;
  const hd = actor?.system?.attributes?.hd?.total;
  if (!hd) return; // no Hit Dice recorded → skip

  const noticed = !!actor.getFlag(MODULE_ID, FLAG_NOTICED);
  const total = deriveTotal(actor);
  if (total < hd) {
    if (noticed) await actor.unsetFlag(MODULE_ID, FLAG_NOTICED);
    return;
  }
  if (noticed || noticing.has(actor.uuid) || actor.statuses?.has?.("dead")) return;

  noticing.add(actor.uuid);
  try {
    await actor.setFlag(MODULE_ID, FLAG_NOTICED, true);
  } finally {
    noticing.delete(actor.uuid);
  }

  const message = game.i18n.format("IED.Death.Message", {
    actor: `<strong>${foundry.utils.escapeHTML(actor.name)}</strong>`,
    total,
    hd,
  });
  ChatMessage.create({
    content: `<div class="pf1-ied-card pf1-ied-fail">
      <p><i class="fa-solid fa-skull-crossbones"></i> ${message}</p>
      <button type="button" class="pf1-ied-dead" data-actor-uuid="${actor.uuid}"><i class="fa-solid fa-skull"></i> ${game.i18n.localize("IED.Death.Button")}</button>
    </div>`,
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}

Hooks.on("renderChatMessageHTML", (_message, html) => {
  const button = html.querySelector("button.pf1-ied-dead");
  if (!button) return;
  if (!game.user.isGM) return button.remove();
  const actor = () => fromUuidSync(button.dataset.actorUuid);
  button.disabled = !actor() || actor().statuses.has("dead");
  button.addEventListener("click", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    button.disabled = true;
    try {
      await actor()?.setCondition("dead", true);
    } catch (err) {
      button.disabled = false;
      console.error(`${MODULE_ID} | failed to apply dead condition`, err);
    }
  });
});

Hooks.on("updateActor", (actor) => checkDeath(actor));
Hooks.on("createItem", (item) => item.actor && checkDeath(item.actor));
Hooks.on("updateItem", (item) => item.actor && checkDeath(item.actor));
Hooks.on("deleteItem", (item) => item.actor && checkDeath(item.actor));
