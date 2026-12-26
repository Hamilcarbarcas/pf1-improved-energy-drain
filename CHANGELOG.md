# Changelog

<!--
  Release process: before tagging v<x.y.z>, rename the "Unreleased" heading
  below to "## [<x.y.z>] - <YYYY-MM-DD>". The release workflow extracts the
  section whose heading matches the pushed tag and uses it as the GitHub
  release body. If no matching section exists, the release fails.
-->

## Unreleased

- **Death from negative levels asks first** (2026-12-25, untested). The card has an **Apply Dead** button for the GM, once per crossing. Before, taking Dead off a creature put it straight back on the next change.
- **Alternate rules: a rest in astora-mod's Rest Manager now offers the save** (2026-12-21, untested). A long or bed rest gives each drained character one save, as a rest from the sheet does. A short rest gives none.
- **Alternate rules: every full rest from the sheet offers the save** (2026-12-21, untested), including one that changed nothing on the sheet, which offered none before.
- **Static negative levels from gear stop while the gear is in a container, and implants confer them while implanted** (2026-12-21, untested). An implant never counted before.
- **Saves to remove negative levels count as against energy drain**, so a bonus against energy drain applies to them (with PF1 Roll Requests and a module that provides save categories, such as astora-mod).
- **`@EnergyDrain`'s `dc` option takes a formula**, evaluated against the source actor when the button is clicked, the same as the amount. A monster's energy drain can now carry its own DC, e.g. `@EnergyDrain[2;dc=10 + floor(@attributes.hd.total / 2) + @abilities.cha.mod]{Energy Drain}`.
- The item-sheet **Negative Levels** control is now a collapsible section. Click the header to expand or collapse it — the skull icon is the control, full strength when open and dimmed when closed. It starts collapsed on items with nothing configured, expanded on items that confer static levels, and shows the level count as a badge on the header while collapsed.

### Fixed
- **Race items no longer show the Negative Levels section in the middle of their Details tab.**
  It is hidden on races unless one already has static levels configured.
- **Adding or changing an entry in a sheet section no longer jumps the sheet back to the top of
  the tab.** Sections from the shared sheet kit now restore the scroll position once they have
  drawn.
- **Opening an item's Details tab no longer writes empty Negative Levels settings to it.** The
  control's fields were part of the item sheet's form, so any save of the item (including closing
  the sheet) stored "off, 0" on items that never used it. They now save only when changed.

## [0.9.0] - 2026-07-11

Initial release.
