# UI review

The redesigned interface was reviewed in Chromium against the running development stack on 29 November 2026, at 360, 390, 768 and 1,440 px, in light and dark themes. The Playwright mobile test (Pixel 7) checks every main page for horizontal overflow.

| Width | Theme | Screens reviewed                                                                               |
| ----- | ----- | ---------------------------------------------------------------------------------------------- |
| 1,440 | Light | Sign in, dashboard (all sections), monitors, monitor details, incidents, settings, add monitor |
| 390   | Dark  | Dashboard, monitor details, settings                                                           |
| 360   | Dark  | Incidents, monitor details                                                                     |

## Problems found and fixed during the redesign

| Problem                                                                                                  | Fix                                                                      |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Response-time area painted solid because the fill style targeted class names from an older chart version | Uses the MUI X Charts 9 class names; the area is a light tint            |
| A five-item KPI strip left a grey empty cell in a two-column grid                                        | Dividers are drawn on each cell, so a leftover cell blends into the card |
| "Ongoing incidents" label cut off on phones                                                              | KPI labels wrap                                                          |
| Monitor details wider than the screen on phones (long URL)                                               | Page grids use `minmax(0, 1fr)`; URLs break anywhere                     |
| Monitor names truncated in the incidents table                                                           | Monitor column has a fixed share of the width                            |
| Status order differed between the donut and the monitor tabs                                             | One shared order: Up, Down, Pending, Paused                              |
| Last axis label clipped in the checks chart                                                              | Extra right margin                                                       |
| Incident KPI strip used three full-height rows on phones                                                 | Three columns on every width                                             |

## Earlier fixes still in place

Isolated chart points get a marker; filter selects show their empty option; word values use the text style; "Last updated" was removed because it changes on every check; fonts are never inlined, so the production CSP stays strict.

## Checks passed

- No horizontal scrolling at 360 or 390 px.
- Drawer opens, closes with Escape and returns focus.
- Form labels shrink correctly when values are pre-filled.
- Every chart and the KPI strip have text alternatives (covered by unit tests).
- Light and dark themes keep status colours readable.

## Not verified

Safari, Firefox and screen readers (VoiceOver, NVDA) were not tested.
