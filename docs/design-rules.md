# roomie. design rules

A calm, warm, trustworthy flatmate finder for students and young professionals in India. The product should feel like a well-kept shared home: sunlit, orderly and lived-in — never corporate, flashy or crowded.

The current identity stays: warm paper background, brick-red accent, dark ink text, Manrope + DM Sans. Everything else gets quieter. One accent, one clear primary action and fewer decorative labels per screen.

## 1. One primary colour

Use **brick red `#DE5737`** as the only brand colour. Paper, white and ink do the structural work; brick red marks the next action, the active state and map pins.

### Core palette

| Token | Hex | Use |
| --- | --- | --- |
| Paper | `#FAF7F2` | App and page background |
| Surface | `#FFFFFF` | Cards, modals, inputs |
| Inset | `#F4EFE9` | Quiet grouped panels, map controls, empty states |
| Ink | `#211B17` | Headings and primary text |
| Muted ink | `#6E6660` | Supporting text, metadata |
| Border | `#E7DED4` | Card edges, dividers, input outlines |
| Primary | `#DE5737` | Filled primary actions, active navigation, pins |
| Primary hover | `#C44728` | Hover state for primary fills |
| Primary pressed | `#AD3A20` | Active/pressed state |
| Primary text | `#A63A20` | Links and text/icons on light surfaces |
| Primary tint | `#FCEAE4` | Selected chips, soft highlights, map radius fill |
| Primary tint strong | `#F6D5C9` | Selected borders and pressed chips |

### Rules

- Use the **filled primary** style for one main action per view. Everything else is outline, ghost or a plain text action.
- Never use primary red for headings, paragraphs, large background blocks or decoration.
- Small text and links on light surfaces use **Primary text `#A63A20`**, not `#DE5737`, so contrast stays readable.
- White text on filled `#DE5737` is reserved for medium/semibold button labels and icons.
- Do not introduce a second brand accent. Teal, yellow and orange are removed as decorative colours.
- Success green, warning amber and danger red are **functional only** — verification, status and errors. Never use them as brand highlights.
- No gradient washes, glowing blobs or coloured card backgrounds. A primary tint is enough emphasis.
- Text contrast: body copy uses Ink or Muted ink; never rely on colour alone to communicate a state — pair it with text or an icon.

### Functional colours

| State | Text/icon | Soft background |
| --- | --- | --- |
| Success / verified | `#24745A` | `#E7F3ED` |
| Warning / pending | `#976014` | `#FCF2DF` |
| Danger / error | `#B42318` | `#FDECE9` |

## 2. One font pairing

Use one family for structure and one for reading. No third typeface.

| Role | Family | Weights | Character |
| --- | --- | --- | --- |
| Headings, prices, logo | **Manrope** | 600, 700 | Friendly geometric confidence |
| Body, labels, controls, metadata | **DM Sans** | 400, 500, 600 | Compact and easy to scan on mobile |

- Load only weights `400/500/600` for DM Sans and `600/700` for Manrope. Avoid 800+ weights.
- Use `font-variant-numeric: tabular-nums` for rent, distances and coordinates; do not switch to a monospace family.
- Sentence case everywhere. No uppercase eyebrow labels, no letter-spaced overlines, no decorative italics.
- Headings stay Ink. Hierarchy comes from size and weight, not colour.
- Keep body line length under 65 characters and left-align headings, forms and long copy.

## 3. Type scale

| Token | Mobile | Desktop | Weight / family | Use |
| --- | --- | --- | --- | --- |
| Display | 36px / 40px | 44px / 48px | Manrope 700, `-0.02em` | Landing or first-run hero only |
| Page title (h1) | 28px / 34px | 30px / 36px | Manrope 700, `-0.015em` | One per screen |
| Section title (h2) | 22px / 28px | 24px / 30px | Manrope 600, `-0.01em` | Major page sections |
| Card title (h3) | 18px / 24px | 20px / 26px | Manrope 600 | Listing titles, modal/subsection titles |
| Lead | 17px / 27px | 17px / 27px | DM Sans 400 | Short introductions only |
| Body | 16px / 26px | 16px / 26px | DM Sans 400 | Default reading text |
| Body small | 14px / 22px | 14px / 22px | DM Sans 400 | Helper text, metadata, form hints |
| Label / button | 15px / 20px | 15px / 20px | DM Sans 600 | Buttons, tabs, field labels |
| Caption | 12px / 18px | 12px / 18px | DM Sans 500 | Badges and compact metadata only |
| Price | 22px / 28px | 24px / 28px | Manrope 700, tabular | Rent on cards; 32px/36px on detail |

- Never use caption size for sentences. Body copy never drops below 14px.
- Listing card titles clamp to 2 lines; page headings should fit in 2–3 lines.
- Use `text-wrap: balance` on display/page titles and `text-wrap: pretty` on short lead copy, never on long paragraphs.

## 4. Spacing scale

Use a 4px base and only these steps. If a gap feels like it needs 20px or 28px, use 16px or 24px instead.

| Token | Value | Tailwind | Typical use |
| --- | --- | --- | --- |
| space-1 | 4px | `1` | Icon-to-text inside a badge, tight inline gaps |
| space-2 | 8px | `2` | Inline controls, stacked metadata |
| space-3 | 12px | `3` | Label-to-input gap, compact card internals |
| space-4 | 16px | `4` | Default gap, mobile page gutter, mobile card padding |
| space-6 | 24px | `6` | Desktop card padding, grid gap, section gap on mobile |
| space-8 | 32px | `8` | Section gap on desktop, desktop page top padding |
| space-12 | 48px | `12` | Separation between major page blocks |
| space-16 | 64px | `16` | Landing/empty-state breathing room |

### Layout rules

- **App shell:** max-width `1440px`; desktop sidebar `240px`; sticky header `64px` high.
- **Page gutters:** `16px` mobile, `24px` tablet, `36px` desktop.
- **Reading/form column:** max-width `720px` inside the shell; do not stretch forms edge to edge on desktop.
- **Listing grid:** 1 column mobile, 2 columns tablet, 3 columns desktop; `16px` gap mobile, `24px` gap tablet/desktop.
- **Vertical rhythm:** page title → first section `24px`; section → section `32–48px`; heading → content `12–16px`.
- **Touch targets:** interactive controls are at least `44 × 44px` with at least `8px` between adjacent targets. Compact `36px` controls are allowed only in a desktop toolbar.
- **Alignment:** left-align content by default. Center only empty states, success confirmations and single-action dialogs.

## 5. Cards and surfaces

Cards should group a real object or task — one listing, one form, one summary. Do not wrap every paragraph in a card.

### Card levels

| Level | Background | Border | Radius | Shadow | Padding |
| --- | --- | --- | --- | --- | --- |
| Base card | `#FFFFFF` | `1px solid #E7DED4` | `16px` | `0 1px 2px rgba(33,27,23,0.04)` | `16px` mobile / `24px` desktop |
| Interactive listing card | `#FFFFFF` | `1px solid #E7DED4`; hover `#D9CBBE` | `16px` | Hover only: `0 12px 28px -18px rgba(33,27,23,0.28)` | `16px` mobile / `24px` desktop |
| Inset panel | `#F4EFE9` | None | `12px` | None | `12px` mobile / `16px` desktop |
| Modal / mobile sheet | `#FFFFFF` | None | `20px` desktop; `16px 16px 0 0` mobile | `0 24px 64px -16px rgba(33,27,23,0.28)` | `20px` mobile / `28px` desktop |

### Card rules

- One card layer only. Never place a shadowed card inside another shadowed card; use an Inset panel or a divider instead.
- Listing cards: 4:3 photo at top, at most two badges over the photo, location line, 2-line title, then rent and one action pinned to the bottom. Do not add every attribute as a separate pill.
- Use `12px` dividers or Inset panels inside cards; no double borders.
- Interactive cards lift with border/shadow only on hover — no scale transforms or bouncing.
- Full-card click targets are welcome for listings; keep nested buttons/links individually focusable.
- Empty states: one icon, one short sentence, one next action. No illustration clutter or extra cards.

## 6. Buttons and controls

All buttons use DM Sans 600, `15px/20px`, `12px` radius, `8px` icon gap and sentence-case labels. Icons are `16–18px` and appear only when they clarify the action. No decorative trailing arrows on every button.

| Variant | Rest | Hover | Active | Use |
| --- | --- | --- | --- | --- |
| Primary | `#DE5737` bg, `#FFFFFF` text | `#C44728` | `#AD3A20` | One main action per view |
| Outline | `#FFFFFF` bg, Ink text, `1px #D9CBBE` | `#F4EFE9` bg | `#EDE5DC` bg | Secondary actions beside primary |
| Ghost | Transparent, Muted ink text | `#F4EFE9` bg, Ink text | `#EDE5DC` bg | Tertiary actions, nav items, icon buttons |
| Text link | Primary text `#A63A20` | Underline | Underline + darker | Inline or low-emphasis actions |
| Destructive | White bg, `#B42318` text/border; filled `#B42318` only in confirmation | `#FDECE9` bg | `#F9D8D4` bg | Delete/remove/confirm destructive action |
| Choice chip | `999px` radius, `#FFFFFF` bg, `1px #D9CBBE` | `#F4EFE9` bg | Selected: `#FCEAE4` bg, `1px #DE5737`, Primary text, check icon | Single/multi-select preferences, filters, radius |

### Sizes

| Size | Height | Horizontal padding | Use |
| --- | --- | --- | --- |
| Small | `36px` | `12px` | Desktop toolbars and dense card controls only |
| Medium (default) | `44px` | `16px` | Most actions |
| Large | `48px` | `20px` | Main onboarding/checkout-style CTA |

### Button and field rules

- Mobile: the primary form action is full width. Desktop: actions sit left-aligned in forms or right-aligned in dialog footers; never scatter multiple filled buttons in one row.
- Selected chips use the primary tint, never green. Reserve green for verified/success status.
- Focus-visible: `2px` ring in `#A63A20` with a `2px` Paper offset on light surfaces; use a white ring with a primary offset on filled primary controls.
- Hover transitions: `160ms ease` on background, border and colour only. No scale, glow or jump.
- Disabled: `50%` opacity, no pointer events, same label. Loading: keep the button width, replace the icon with a spinner and change the verb to the in-progress form (`Searching…`, `Saving…`).
- Inputs, textareas and selects: `44px` minimum height (`Textarea` excepted), `12px` radius, `#FFFFFF` background, `1px #D9CBBE` border, primary-text focus ring. Labels sit above in Label style; placeholders are examples, never labels.
- Icon-only buttons are at least `44 × 44px` and always have an accessible name.
- Errors appear directly under the field in `14px/22px` danger text with an icon. Never rely on red border alone.

## 7. Cleaner by default

- One primary action and at most two secondary actions visible per section; move the rest into a menu or filter drawer.
- Two badges maximum on a listing photo; show supporting facts as plain text or icons, not rows of pills.
- Remove all-caps section eyebrows, decorative dotted `·` chains and repeated privacy/helper paragraphs. State privacy once, next to the map or location field.
- No card for every navigation item or filter group. Use space, dividers and Inset panels to group.
- Motion is limited to state feedback: `160–200ms ease-out` fades/slides for dialogs, maps and validation; respect `prefers-reduced-motion` and never animate page sections in sequence.
- Trust comes from clarity: visible verification badges, clear pricing in rupees, honest privacy copy and predictable button labels. Keep the same verb through a flow — the button that says **Save changes** produces the message **Changes saved**.
