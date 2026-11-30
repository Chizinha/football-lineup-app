# DESIGN.md

# Football Lineup Planner – Design System

## 1. Design vision

Create a clean, modern and functional football coaching application.

The interface should feel:
- Professional.
- Minimal.
- Calm.
- Purpose-built.
- Easy to navigate.
- Comfortable on both mobile and desktop.

The application is a practical tool used by coaches, potentially in a hurry before a match.

The interface should never feel complicated or unnecessarily decorative.

### Core design principle

The tactical pitch is the product.

Everything else should support the pitch and make lineup creation easier.

Do not allow navigation, cards, buttons or decorative elements to compete with the tactical board.

## 2. Visual direction

Use a light, neutral interface with football-inspired green accents.

The visual language should combine:
- Neutral backgrounds.
- Dark, readable text.
- Restrained green accents.
- Subtle borders.
- Soft corner radii.
- Clear hierarchy.
- Consistent spacing.

Avoid:
- Excessive gradients.
- Heavy shadows.
- Glassmorphism.
- Neon colours.
- Excessive rounded elements.
- Large decorative illustrations.
- Unnecessary animations.
- Dense dashboard layouts.

## 3. Colour palette

Use semantic design tokens rather than hardcoding colours in components.

### Primary colours

| Token | Suggested value | Usage |
|---|---|---|
| Primary | #26734D | Primary actions and accents |
| Primary hover | #1E5D3E | Hover and active states |
| Primary subtle | #E8F2EC | Subtle highlights |
| Background | #F7F8F7 | Application background |
| Surface | #FFFFFF | Cards and panels |
| Surface secondary | #F0F2F0 | Secondary backgrounds |
| Border | #E1E5E1 | Borders and separators |
| Text primary | #202820 | Main text |
| Text secondary | #687268 | Secondary text |
| Text muted | #8B948B | Muted information |

### Semantic colours

| Token | Usage |
|---|---|
| Success | Successful saving and confirmation |
| Warning | Unsaved changes and warnings |
| Error | Validation and destructive errors |
| Info | Helpful information |

Use accessible contrast ratios.

Do not rely exclusively on colour to communicate meaning.

### Football pitch colours

The tactical pitch should use a slightly muted green.

Suggested values:

- Pitch background: #4F8B60
- Pitch lines: #E8F0E7
- Pitch markings: subtle white or off-white.
- Pitch outline: slightly darker green.

Use subtle contrast between pitch sections if needed, but avoid strong striped patterns that interfere with player visibility.

Player markers must contrast clearly against the pitch.

## 4. Typography

Use a clean, highly readable sans-serif font.

Preferred font: Inter.

Use a consistent typography hierarchy.

| Element | Suggested size |
|---|---|
| Page heading | 24–28px |
| Section heading | 18–20px |
| Component heading | 15–16px |
| Body text | 14–16px |
| Supporting text | 12–13px |
| Player number | 14–16px |

Use font weights consistently:

- Regular: 400
- Medium: 500
- Semibold: 600
- Bold: 700

Avoid excessively large headings.

The application is a tool, not a marketing website.

## 5. Spacing system

Use a consistent 4px-based spacing system.

| Token | Value |
|---|---|
| xs | 4px |
| sm | 8px |
| md | 12px |
| lg | 16px |
| xl | 24px |
| 2xl | 32px |
| 3xl | 48px |

Use spacing consistently across:
- Page sections.
- Forms.
- Cards.
- Navigation.
- Buttons.
- Tactical board controls.

Avoid arbitrary spacing values unless required for precise pitch geometry.

## 6. Border radius and elevation

Use restrained corner radii.

| Component | Radius |
|---|---|
| Small controls | 6px |
| Buttons and inputs | 8px |
| Cards and panels | 10px |
| Dialogs | 12px |
| Player markers | 50% |

Use subtle borders as the primary method of separating interface elements.

Shadows should be minimal and used mainly for:
- Dialogs.
- Dropdowns.
- Floating controls.
- Dragged player markers.

Do not use shadows to decorate every card.

## 7. Navigation

### Desktop

Use a compact top navigation or a narrow sidebar.

Include:
- Application identity.
- My Lineups.
- My Squad.
- Settings or data management.

The navigation should never dominate the interface.

### Mobile

Use a compact header and simple navigation.

Prioritize the most important actions.

Do not use a permanently visible navigation bar that unnecessarily reduces pitch space.

Use clear labels and recognizable icons.

## 8. Page layouts

### My Lineups

The page should feel like a lightweight workspace.

Include:
- Page title.
- Create lineup button.
- Saved lineup list.
- Empty state.

Each lineup item should show:
- Name.
- Formation.
- Opponent, if available.
- Match date, if available.
- Last modified date.
- Contextual actions.

Use compact cards or list items.

Avoid oversized cards.

### My Squad

Prioritize easy player management.

Include:
- Squad heading.
- Add player action.
- Search field.
- Player list.

Player rows should display:
- Shirt number.
- Player name.
- Preferred position, if available.
- Edit action.
- Delete action.

Keep editing simple and avoid unnecessary profile information.

### Lineup Editor

This page requires the most design attention.

#### Desktop layout

Use a two-column layout:

- Main area: tactical pitch.
- Secondary area: squad selection and substitutes.

The pitch should receive approximately 70% of the available content width where practical.

Keep the formation selector and lineup details accessible.

#### Mobile layout

Use a single-column layout.

Prioritize:
1. Lineup title and formation controls.
2. Tactical pitch.
3. Starting lineup status.
4. Substitutes and squad selection.
5. Save and share actions.

Use collapsible panels or bottom sheets for squad selection when appropriate.

The pitch should remain the dominant visual element.

## 9. Tactical pitch design

The tactical pitch is the primary interaction surface.

Use a custom SVG implementation.

### Pitch markings

Include:
- Outer boundaries.
- Halfway line.
- Centre circle.
- Centre spot.
- Penalty areas.
- Goal areas.
- Goals.

Keep markings subtle but recognizable.

The pitch should scale proportionally.

### Orientation

Default to vertical orientation.

Allow switching to horizontal orientation.

Do not lose or unexpectedly change player positions when switching orientation.

### Player markers

Use circular markers.

Recommended appearance:
- Solid light surface.
- Dark text.
- Visible shirt number.
- Player name in a small external label.
- Subtle border.
- Minimal shadow.

Player markers should be visually distinct from the pitch.

### Interaction states

Define clear states:

**Default**
- Standard marker appearance.

**Selected**
- Clear outline or ring.
- Visible selected state.

**Dragging**
- Slight elevation.
- Clear visual feedback.
- Marker follows the pointer.

**Invalid placement**
- Subtle error feedback.

Avoid excessive animation.

### Touch interaction

Player markers must have comfortable touch targets.

Support touch dragging without preventing normal scrolling across the rest of the interface.

Do not require precise finger placement.

### Bench

The substitutes area should be visually separated from the pitch.

Use compact player rows or smaller player chips.

The bench should remain easy to access on mobile.

## 10. Formation selector

Use a compact, clear selector.

Display formations as text labels.

Examples:
- 4-3-3
- 4-4-2
- 4-2-3-1
- 3-5-2
- 3-4-3
- 4-1-4-1
- Custom

Avoid requiring users to navigate through several screens to switch formations.

Make the selected formation obvious.

## 11. Buttons and controls

Define consistent button variants.

### Primary

Used for the main action on a page.

Examples:
- Create lineup.
- Save lineup.
- Add player.

### Secondary

Used for supporting actions.

Examples:
- Duplicate.
- Edit.
- Change formation.

### Ghost

Used for low-priority actions.

Examples:
- Cancel.
- Close.
- Optional navigation actions.

### Destructive

Used for:
- Delete lineup.
- Delete player.

Destructive actions should require confirmation when data may be lost.

Use consistent sizes and icon placement.

Do not create different-looking buttons for identical actions.

## 12. Forms and dialogs

Forms should be short and focused.

Use clear labels.

Do not rely on placeholder text as the only label.

Dialogs should:
- Have clear headings.
- Explain the purpose of the action.
- Include obvious primary and secondary actions.
- Be easy to close.
- Work on mobile.

Use confirmation dialogs for destructive operations.

Avoid unnecessary dialogs for simple interactions.

## 13. Feedback and interaction

Every important user action should provide clear feedback.

Examples:
- Lineup saved.
- Player added.
- Link copied.
- Backup exported.
- Invalid share link.

Use subtle toast notifications for brief confirmations.

Use inline validation for form errors.

Do not rely on notifications alone for important errors.

### Unsaved changes

Make unsaved changes clear.

Avoid silently losing work when navigating away.

Provide appropriate save or discard options.

## 14. Icons

Use Lucide icons.

Icons should:
- Have consistent stroke weight.
- Have consistent sizing.
- Be paired with labels where the action may not be obvious.

Avoid mixing different icon styles.

Do not use emojis as interface icons.

## 15. Responsive breakpoints

Use consistent breakpoints.

Suggested:
- Mobile: below 640px.
- Tablet: 640–1023px.
- Desktop: 1024px and above.

The layout should adapt naturally rather than simply shrinking the desktop interface.

Test:
- Small phones.
- Large phones.
- Tablets.
- Standard laptop screens.
- Wide desktop screens.

Support both portrait and landscape usage.

## 16. Accessibility

Ensure:
- Sufficient text contrast.
- Keyboard-accessible controls.
- Visible focus indicators.
- Semantic HTML.
- Accessible form labels.
- Screen-reader-friendly controls.
- Touch targets around 44 × 44px or larger.

Provide non-drag alternatives for positioning players where practical.

Do not use colour as the only indication of status.

## 17. Motion and animation

Use animation sparingly.

Appropriate:
- Short transitions.
- Button feedback.
- Subtle panel transitions.
- Dragging feedback.

Avoid:
- Decorative page transitions.
- Constant movement.
- Excessive bouncing.
- Long animations.

Prioritize responsiveness and usability.

## 18. Consistency rules

This document is the visual source of truth.

When creating new components:
1. Check existing components first.
2. Reuse existing design tokens.
3. Follow established spacing.
4. Follow established typography.
5. Reuse button variants.
6. Preserve responsive patterns.
7. Use existing interaction conventions.

Do not introduce new design patterns without a clear reason.

When modifying an existing page, ensure that the change remains consistent with the rest of the application.

The overall interface should feel like one coherent product, not a collection of independently generated screens.

## 19. Final design objective

The finished application should feel like a lightweight, professional coaching tool.

A coach should be able to:
- Open the application.
- Select a formation.
- Add players.
- Move them around.
- Add substitutes.
- Save the lineup.
- Share it.

All without having to think about how the application works.

The interface should get out of the coach's way and let them focus on football.