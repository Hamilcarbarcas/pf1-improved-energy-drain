/**
 * PF1 Improved Energy Drain — static-level item control.
 *
 * Adds an "enable + amount" control at the end of the item sheet's Details tab,
 * on gear, features, buffs and classes (race items are skipped unless already
 * configured). The item then confers that many *static* negative levels while it
 * is active: equipped for gear, implanted for implants, enabled/active for
 * features and buffs (see `sourceActive` in instances.mjs).
 *
 * The section is collapsible so it costs one header row on the vast majority of
 * items that never confer negative levels. Its skull icon doubles as the
 * disclosure control — full strength when open, dimmed when closed — matching
 * the section headers astora-mod and pf1-defense-manager inject nearby. It
 * opens by default only when the item is actually configured; a per-sheet memo
 * keeps the user's choice across the re-render each flag write triggers.
 *
 * The inputs carry no `name`: a named field inside the sheet's form is swept
 * into every submit, writing default flags to any item whose Details tab was
 * opened. bindFields persists them instead. The actor re-derives its total
 * whenever an embedded item updates. The kit's injector puts the section back
 * each time the Details part is redrawn.
 */

import { FLAG_STATIC, FLAG_STATIC_ENABLED, MODULE_ID } from "./common.mjs";
import { makeCollapsible } from "../common/sheet/collapse.mjs";
import { bindFields } from "../common/sheet/field-bind.mjs";
import { registerSheetSection } from "../common/sheet/inject.mjs";

const MARK = "ied-static-control";

/** Item types that can confer static levels: gear, features, buffs, classes, races. */
const TYPES = new Set(["feat", "buff", "class", "race"]);

const isConfigured = (item) =>
  !!item.getFlag(MODULE_ID, FLAG_STATIC_ENABLED) || Number(item.getFlag(MODULE_ID, FLAG_STATIC) ?? 0) > 0;

/**
 * Shown at the end of the Details part. Races keep their creature type in the
 * middle of Details and almost never curse anyone, so the section shows there
 * only when one already has static levels, to keep that value editable.
 */
function shown(app) {
  const item = app.document;
  if (!item.isPhysical && !TYPES.has(item.type)) return false;
  return item.type !== "race" || isConfigured(item);
}

function render(app) {
  const item = app.document;
  const enabled = !!item.getFlag(MODULE_ID, FLAG_STATIC_ENABLED);
  const amount = Number(item.getFlag(MODULE_ID, FLAG_STATIC) ?? 0);
  const configured = enabled || amount > 0;

  const label = game.i18n.localize("PF1.NegativeLevels");
  // Collapsed rows still need to advertise a configured value, or the section
  // reads as empty on exactly the items where it matters.
  const badge = `<span class="${MARK}-badge"${configured ? "" : ` style="display: none"`}>${amount}</span>`;

  return `
    <div class="${MARK} ${MARK}-section">
      <h3 class="form-header ${MARK}-header" title="${game.i18n.localize("IED.Item.ToggleSection")}">
        <i class="fa-solid fa-skull"></i>
        <span>${label}</span>
        ${badge}
      </h3>
      <div class="${MARK}-body">
        <div class="form-group">
          <label>${label}</label>
          <div class="form-fields">
            <label class="checkbox">
              <input type="checkbox" data-field="${FLAG_STATIC_ENABLED}">
            </label>
            <input type="number" data-field="${FLAG_STATIC}"
              min="0" step="1" placeholder="0" style="flex: 0 0 4em;">
          </div>
          <p class="notes">${game.i18n.localize("IED.Item.StaticNote")}</p>
        </div>
      </div>
    </div>`;
}

/**
 * Expanded state is the shared kit's, remembered per open sheet and forgotten on
 * close; reopening falls back to the configured-or-not default.
 */
function activate(app, section) {
  const item = app.document;
  const values = {
    [FLAG_STATIC_ENABLED]: !!item.getFlag(MODULE_ID, FLAG_STATIC_ENABLED),
    [FLAG_STATIC]: Number(item.getFlag(MODULE_ID, FLAG_STATIC) ?? 0),
  };
  const refreshBadge = () => {
    const el = section.querySelector(`.${MARK}-badge`);
    el.textContent = String(values[FLAG_STATIC]);
    el.style.display = values[FLAG_STATIC_ENABLED] || values[FLAG_STATIC] > 0 ? "" : "none";
  };

  bindFields(section, {
    doc: item,
    base: `flags.${MODULE_ID}`,
    values,
    fields: {
      [FLAG_STATIC_ENABLED]: { type: "checkbox", onChange: (v) => ((values[FLAG_STATIC_ENABLED] = v), refreshBadge()) },
      [FLAG_STATIC]: {
        type: "number",
        onChange: (v) => ((values[FLAG_STATIC] = Math.max(0, Math.trunc(v))), refreshBadge()),
      },
    },
  });

  makeCollapsible(app, section, {
    key: "static",
    marker: MARK,
    configured: isConfigured(item),
    // The badge is rendered above with this module's own class and colour, so the
    // kit must not add a second one.
    badge: null,
    title: game.i18n.localize("IED.Item.ToggleSection"),
  });
}

registerSheetSection({
  id: `${MODULE_ID}.static`,
  host: "item",
  part: "details",
  when: shown,
  render,
  activate,
});
