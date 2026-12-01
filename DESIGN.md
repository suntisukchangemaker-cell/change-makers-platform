# DESIGN.md — Change-Makers Platform (CivicHub)

Extracted from Stitch project `8606317726464923843` (CivicHub design system).

## Brand & Style

Modern, trustworthy, energizing civic engagement platform for grassroots action, municipal transparency, and public discourse in Thailand. Rooted in Material Design 3 with deliberate civic refinement.

- **Democratic Clarity:** Purposeful whitespace, clear content prioritization, distraction-free transactional flows.
- **Civic Tactility:** Soft tonal layering, discrete ambient shadows, pill-shaped interactive anchors.
- **Empathetic Utility:** Inclusive, high-contrast visual cues for diverse demographics.

## Colors

- **Primary (Civic Blue):** `#1565C0` — government initiatives, primary actions, navigation highlights
- **Secondary (Teal):** `#0D9488` — community impact, sustainability, active badges
- **Tertiary (Amber):** `#D97706` — civic deadlines, petition thresholds, critical status

### Light Mode Surfaces
- Canvas: `#F8FAFC` (Slate 50)
- Surface Layer 1 (Cards, Modals): `#FFFFFF`
- Surface Layer 2 (Raised panels, dropdowns): `#F1F5F9` (Slate 100)
- Outlines: `#E2E8F0` (Slate 200)
- Text Primary: `#0F172A` (Slate 900)
- Text Secondary: `#475569` (Slate 600)

### Dark Mode Surfaces
- Canvas: `#0F172A` (Slate 900)
- Surface Layer 1: `#1E293B` (Slate 800)
- Surface Layer 2: `#334155` (Slate 700)
- Outlines: `#334155` (Slate 700)
- Text Primary: `#F8FAFC` (Slate 50)
- Text Secondary: `#94A3B8` (Slate 400)

## Typography

- **Font:** Plus Jakarta Sans (+ Noto Sans Thai for Thai script)
- **Bilingual rules:** relaxed line-height (min 1.5x), no all-caps for Thai, tabular figures for counters

## Spacing & Layout

- 8pt spatial grid
- Desktop (≥1200px): 12-col, max 1280px, 24px gutters, 32px margins
- Tablet (600-1199px): 8-col, 20px gutters, 24px margins
- Mobile (<600px): 4-col, 16px gutters, 16px margins
- Touch targets: min 48x48px

## Elevation

- Level 0: flat canvas, 1px border, zero shadow
- Level 1 (cards): `0 1px 3px rgba(15,23,42,0.06), 0 1px 2px rgba(15,23,42,0.04)`
- Level 2 (hover): `0 4px 6px -1px rgba(15,23,42,0.08), 0 2px 4px -2px rgba(15,23,42,0.04)`
- Level 3 (dropdowns/dialogs): `0 10px 15px -3px rgba(15,23,42,0.08), 0 4px 6px -4px rgba(15,23,42,0.03)`
- Dark mode: soften shadow opacity to 25%, add 1px inner border

## Shapes

- Containers & Cards: 16px (rounded-2xl)
- Input Fields & Media: 12px (rounded-xl)
- Chips, Badges, Pills: full radius (rounded-full)

## Components

### Buttons
- Primary: `#1565C0` bg, white text, 12px radius, 48px height, 16px h-padding
- Secondary (Teal): `#0D9488` bg, white text, 48px height
- Tonal: `rgba(21,101,192,0.08)` bg, `#1565C0` text
- Outlined: 1px `#E2E8F0` border, transparent bg, `#0F172A` text

### Chips & Badges
- Filter Chips: 36px height, pill, 1px `#E2E8F0` border, selected → `#0D9488` bg white text
- Status Badges: 24px height, uppercase
  - In Review: Amber `rgba(217,119,6,0.12)` / `#D97706`
  - Approved/Active: Teal `rgba(13,148,136,0.12)` / `#0D9488`
  - Official: Blue `rgba(21,101,192,0.12)` / `#1565C0`

### Form Controls
- Text Fields: 48px min height, 12px radius, 1px `#E2E8F0` border, `#FFFFFF` bg, focus 2px ring `#1565C0`

### Civic Cards
- Base: Level 1 elevation, `#FFFFFF` bg, 1px `#E2E8F0`, 16px radius, 20px padding

## Stitch Project

- Project ID: `8606317726464923843`
- Screens: Portal (mobile), Hub, Vault
- Design system: CivicHub (M3-based, civic blue/teal/amber)