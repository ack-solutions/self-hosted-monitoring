# Design system

The theme, tokens, shared components and charts live in `libs/frontend/ui`. Pages must use them instead of hard-coded colours, sizes or one-off charts, so every screen looks and behaves the same.

## Direction

The interface follows the clean B2B admin style of the reference designs supplied for this project (education, fintech and SaaS admin panels on Dribbble): a light, cool-grey canvas with white rounded cards, KPI strips with icon chips, segmented time-range controls, a gauge for a single health figure, icon tabs, profile-style summary headers and vertical timelines for events. The references were used for patterns only; no layouts, assets or branding were copied.

Plus Jakarta Sans was chosen because it is clear and readable in data-heavy B2B dashboards. Charts never rely on colour alone. A dark glass-style look and a green brand colour were considered and rejected, because green must mean "up" and the product needs a calm, readable light theme first.

Principles:

- Status first: every page shows what is up, down, pending or paused before anything else.
- Colour is never the only signal: status uses colour, an icon and a word; every chart has a text summary.
- One pattern per job: KPI strip for figures, section card for content, timeline for events, table for records.
- Honest data: gaps and missing checks are shown as gaps, never as 0% or 100%.

## Tokens

Defined in `src/theme/tokens.ts`, exposed as MUI CSS variables by `createAppTheme`.

| Token                                             | Light                 | Dark                  |
| ------------------------------------------------- | --------------------- | --------------------- |
| Primary                                           | `#3656D8`             | `#8EA2FF`             |
| Primary surface (icon chips, selected navigation) | `#ECF0FF`             | primary at 14%        |
| Canvas                                            | `#F4F6FA`             | `#0B0F17`             |
| Card                                              | `#FFFFFF`             | `#121826`             |
| Subtle surface (table headers, facts row, inputs) | `#F8F9FC`             | `#182030`             |
| Border                                            | `#E5E8EF`             | `#242D3D`             |
| Text primary / secondary                          | `#121826` / `#5A6478` | `#E8ECF3` / `#9AA4B5` |

Radii: cards 14 px, controls 10 px, chips 8 px. Cards use a 1 px border and a very light shadow in the light theme only.

### Status colours

| Status  | Icon         | Light text / surface / chart      | Dark text |
| ------- | ------------ | --------------------------------- | --------- |
| Up      | check circle | `#16703F` / `#E5F3EB` / `#22A05B` | `#5DD891` |
| Down    | error circle | `#B42318` / `#FCEAE8` / `#E5483B` | `#FF8A80` |
| Pending | hourglass    | `#8F4F00` / `#FFF2DB` / `#E39B1B` | `#F7C15C` |
| Paused  | pause circle | `#4A5260` / `#ECEEF2` / `#8E96A4` | `#A9B1BE` |

Statuses are always listed in the order Up, Down, Pending, Paused (`STATUS_DISPLAY_ORDER`).

### Contrast

Calculated with the WCAG formula: every text token is at least 5.3:1 on the surfaces it is used on, in both themes (lowest: primary on its chip surface, 5.31:1; secondary text on the canvas, 5.50:1).

## Typography

- Plus Jakarta Sans Variable for all interface text and figures, with tabular numbers enabled globally. JetBrains Mono Variable only for URLs and HTTP methods. Both are self-hosted through Fontsource.
- Page title 24 px bold; card title 16 px bold; body 15 px; secondary 14 px; captions 12 px. KPI values 28 px (24 px on phones).

## Layout

- Sidebar 256 px with grouped sections (Overview, Monitoring, Account), a count pill for ongoing incidents and a user card with sign out. Below 900 px it becomes a drawer.
- Top bar with monitor search, theme menu and account menu.
- Content up to 1,480 px wide. Grids use `minmax(0, 1fr)` columns so long content never widens the page.
- Below 900 px tables become stacked lists and touch targets grow to at least 44 px.

## Components

| Component                                                 | Use                                                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `PageHeader`                                              | Title, description, breadcrumbs and actions                                                      |
| `SectionCard`                                             | Card with icon chip, title, description, optional action; `flush` for tables                     |
| `KpiStrip`                                                | Row of key figures in one card, each with an icon chip, label, value and caption; optional links |
| `IconChip`                                                | Tinted square icon in the accent or a status tone                                                |
| `SegmentedControl`                                        | Time range and other short exclusive choices                                                     |
| `StatusBadge`                                             | Status with icon and label                                                                       |
| `ActivityTimeline`                                        | Vertical list of events with tone icons and times                                                |
| `UptimeBar`                                               | One bar per time bucket with a legend and spoken summary                                         |
| `EmptyState`, `ErrorState`, `LoadingRows`, `LoadingBlock` | Consistent empty, error and loading states                                                       |
| `ConfirmDialog`                                           | Confirmation for destructive actions                                                             |
| `Mono`                                                    | Monospaced inline text                                                                           |

## Charts

All charts use MUI X Charts through wrappers in `src/charts`, styled by the theme (dashed grid lines, secondary-colour axis labels):

| Chart               | Use                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `ResponseTimeChart` | Line with light area; gaps where there were no successful checks; isolated points get a marker |
| `ChecksBarChart`    | Stacked bars of successful and failed checks per hour                                          |
| `UptimeGauge`       | Single uptime figure with the 99.9% target stated in words                                     |
| `StatusDonut`       | Current status distribution with a counted legend                                              |

Every chart is wrapped in a `figure` whose accessible name states the key numbers.

## Page patterns

| Page                | Pattern                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign in             | Brand panel with three product points beside the form card (form only on phones)                                                                     |
| Dashboard           | Overall status banner, KPI strip, response time with uptime gauge, checks per hour with status donut, active incidents with recent activity timeline |
| Monitors            | Status tabs with counts, search and sort toolbar, table with icon chips and View action                                                              |
| Monitor details     | Summary header with facts row, status banner, icon tabs: Overview, Check history, Incidents (timeline), Configuration                                |
| Incidents           | KPI strip, tabs with counts, table with tone icons                                                                                                   |
| Settings            | Section menu (Profile, Password, Appearance, Monitor defaults) beside the selected section; tabs on phones                                           |
| Add or edit monitor | Form sections with a live check summary beside them                                                                                                  |

## Themes and accessibility

- Light, dark and system modes via CSS variables; `public/theme-init.js` applies the saved mode before the first paint.
- Visible focus, skip link, landmarks, `aria-current` on navigation, labelled icon buttons, inline form errors with focus on the first invalid field.
- Motion is minimal and disabled when `prefers-reduced-motion` is set.
