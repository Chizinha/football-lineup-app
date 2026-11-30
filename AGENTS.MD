# AGENTS.md

## Project identity

This repository contains a local-first 11-a-side Football Lineup Planner.

The application is intended for football coaches who want to create, save and share tactical lineups without accounts or a central database.

The project must remain focused on this purpose.

## 1. Mandatory project rules

Always follow these rules:

1. This is exclusively an 11-a-side football application.
2. Do not introduce other football formats.
3. Do not introduce authentication or user accounts.
4. Do not introduce a backend or cloud database.
5. Do not transmit squad or lineup data to external services.
6. Store personal application data locally using IndexedDB.
7. Use shareable URL fragments for lineup sharing.
8. Follow DESIGN.md for all visual and interaction decisions.
9. Prioritize mobile usability.
10. Preserve existing working functionality.

If a proposed feature conflicts with these rules, do not implement it without explicit approval.

## 2. Development behaviour

Before making changes:

- Inspect the existing implementation.
- Read relevant project documentation.
- Understand the current architecture.
- Identify affected components.
- Reuse existing patterns where possible.

Do not rewrite entire files or components unnecessarily.

Prefer small, focused and testable changes.

Do not introduce dependencies when existing functionality is sufficient.

Do not invent additional features.

If a requirement is ambiguous and materially affects architecture or user experience, ask before making a major assumption.

For minor implementation decisions, choose the simplest maintainable solution.

## 3. Architecture

Keep a clear separation between:

- UI components.
- Tactical pitch and player interactions.
- Formation definitions.
- Application state.
- Data persistence.
- Share-link serialization.
- Validation and utilities.

Avoid putting all application logic into a single component.

Use reusable, typed components.

Use TypeScript strictly. Avoid `any` unless there is a documented technical reason.

Prefer explicit types and interfaces for shared data structures.

## 4. Data integrity

IndexedDB is the source of truth for local squad and lineup data.

Never silently discard user data.

Use stable IDs for players and lineups.

Use player snapshots in saved lineups so squad edits do not unintentionally modify historical setups.

Validate imported data and shared lineup data before using it.

Version persisted data structures.

Implement migrations when changing database schemas.

## 5. Tactical board rules

The tactical board is the most important feature.

Always preserve these behaviours:

- Full-size 11-a-side pitch.
- Exactly 11 starting positions in a complete lineup.
- One goalkeeper included in the starting eleven.
- Unlimited substitutes.
- Free positioning of all players.
- Normalized player coordinates.
- Responsive pitch geometry.
- Mouse and touch interactions.

Formation presets are starting layouts, not restrictions.

Never constrain players to formation slots after the initial arrangement.

When changing the pitch orientation, preserve the relative player positions.

Avoid accidental dragging when the user is scrolling on mobile.

Provide accessible alternatives to drag-and-drop.

## 6. Sharing rules

Shared lineups must be self-contained snapshots.

Only include data needed to reconstruct the shared lineup.

Never include the entire local squad.

Do not make requests to a backend to create, store or retrieve shared lineups.

Use URL fragments and a versioned data format.

Validate:
- Data structure.
- Data version.
- Player count.
- Player coordinates.
- Formation values.
- Payload size.

Treat shared input as untrusted.

Do not execute imported content or HTML.

Do not assume that a shared link is confidential.

## 7. UI and design consistency

DESIGN.md is the single source of truth for visual design.

Always use:
- Existing design tokens.
- Existing button variants.
- Existing spacing conventions.
- Existing typography.
- Existing interaction patterns.
- Existing component conventions.

Before creating a new component, check whether a suitable existing component can be reused.

Do not introduce new colours, typography scales, shadows or spacing values arbitrarily.

Avoid inconsistent button styles or different interaction patterns for similar actions.

Do not add decorative UI that competes with the tactical pitch.

## 8. Responsive and accessibility rules

Every feature must work on mobile and desktop.

Test:
- Touch interaction.
- Mouse interaction.
- Keyboard navigation.
- Focus states.
- Small screen layouts.
- Landscape layouts.

Use touch targets of approximately 44 CSS pixels or larger.

Do not rely exclusively on hover interactions.

Do not communicate information through colour alone.

## 9. Code quality

After meaningful changes:

- Run TypeScript checks.
- Run linting where available.
- Run relevant automated tests.
- Run a production build.

Fix introduced errors before considering the task complete.

Avoid:
- Unnecessary abstractions.
- Duplicated logic.
- Dead code.
- Unused dependencies.
- Hardcoded repeated design values.
- Large components with unrelated responsibilities.

## 10. Testing requirements

Prioritize tests for:

- Formation position generation.
- Coordinate calculations.
- Player movement.
- Player uniqueness within a lineup.
- IndexedDB persistence.
- Backup import and export.
- Share-link encoding and decoding.
- Invalid share-link handling.
- Shared lineup reconstruction.

Test sharing between different browsers or devices.

Test the actual production build, not only the development server.

## 11. Communication

When completing a task, report:

1. What changed.
2. Which files were affected.
3. What functionality was added or modified.
4. What tests were run.
5. Any remaining limitations.

Do not claim that functionality has been tested unless it has actually been tested.

If something cannot be completed, explain why and identify the remaining work.

## 12. Feature discipline

This is intentionally a small application.

Do not turn it into:
- A complete team management system.
- A player statistics platform.
- A club administration platform.
- A social network.
- A multi-tenant SaaS product.

Keep the experience focused on creating and sharing football lineups.

The tactical board must remain the central feature.