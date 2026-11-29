# UI/UX requirements

The interface must be clear, consistent and easy to use, at the level expected from a professional product.

## Design approach

The design takes inspiration from tools such as Better Stack, Uptime Kuma, Grafana and Linear, and from other well-made admin dashboards. These are references for good patterns, not templates: the interface is original, and no proprietary assets or branding are copied.

## Theme

The MUI theme defines tokens for colours, status colours, typography, spacing, corner radius, shadows, breakpoints and interaction states. The app supports light and dark themes with accessible contrast and full keyboard navigation.

## Look and feel

- The dashboard is compact and readable, suited to DevOps work.
- Charts are meaningful and easy to read.
- The design avoids decorative gradients, oversized cards and unnecessary animation.

## Shared components

The app uses shared components for the shell and sidebar, page headers, breadcrumbs, tables, filters, date ranges, status indicators, form controls, loading, empty and error states, and confirmation dialogs.

## Responsive design

On small screens the sidebar becomes a drawer, grids and charts adapt to the width, tables stay usable and touch targets are large enough. Every screen must be checked in a real browser at 360, 390, 768, 1024, 1440 and 1920 px, and the findings must be recorded in [ui-review.md](ui-review.md).

All MVP screens follow the same design, behave well on every screen size and show clear loading, empty and error states.
