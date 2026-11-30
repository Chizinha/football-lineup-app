# Build: Football Lineup Planner

## 1. Project overview

Build a polished, responsive web application for football coaches to create, manage, save and share 11-a-side football lineups.

The application is intended for a group of youth football coaches who need a simple way to communicate tactical setups with each other.

The application should make it possible to:

- Maintain a personal squad of players.
- Create football lineups using premade formations.
- Move players freely around a tactical football pitch.
- Add substitutes.
- Save and manage multiple lineups.
- Share complete lineups with other coaches through links.
- Open shared lineups without an account or registration.

The primary goal is to make creating and sharing a lineup as quick and effortless as possible.

This is a focused tactical lineup tool, not a complete football team management system.

## 2. Product principles

Prioritize these principles throughout development:

1. Simplicity: the application should be understandable without instructions.
2. Speed: creating a lineup should take very little time.
3. Visual clarity: the pitch and player positions are the primary focus.
4. Flexibility: coaches must have complete freedom to position players.
5. Mobile-first: the application must work particularly well on phones.
6. Consistency: use the design system and component guidelines in DESIGN.md.
7. Local-first: personal data must remain stored locally.
8. Privacy: never introduce public player databases or unnecessary data collection.
9. Maintainability: build a clean, reusable and well-structured codebase.

## 3. Technical stack

Use the following technologies:

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui where appropriate
- SVG for the tactical football pitch
- Pointer Events API for player drag-and-drop
- IndexedDB with Dexie.js for local persistence
- JSON serialization and compression for share links
- Cloudflare Pages for hosting

Do not introduce a backend, cloud database, authentication system or server-side player storage.

Use normalized coordinates (0–100%) for player positions.

Separate the application into reusable components and clear functional modules.

Avoid unnecessary dependencies.

## 4. Application structure

The application should have four main sections:

### A. My Lineups

The main landing page.

Display saved lineups in a clean, easy-to-scan layout.

Each lineup should display:

- Lineup name.
- Opponent (optional).
- Match date (optional).
- Formation.
- Last modified date.

Available actions:

- Create new lineup.
- Open lineup.
- Duplicate lineup.
- Rename lineup.
- Delete lineup.
- Share lineup.

Include a clear primary action to create a new lineup.

Display a helpful empty state when no lineups have been created.

### B. My Squad

A locally stored player database.

Each player should have:

- Unique ID.
- First name or display name.
- Shirt number.
- Preferred position (optional).

Available actions:

- Add player.
- Edit player.
- Delete player.
- Search players.
- Sort players.
- View the complete squad.

Prevent accidental duplicate player entries where possible.

Deleting a player from the squad should not silently break previously saved lineups. Existing lineups should retain their own player snapshots.

### C. Lineup Editor

The core of the application.

The editor should contain:

1. A tactical football pitch.
2. Formation selector.
3. Squad/player selection.
4. Substitutes bench.
5. Lineup details.
6. Save and share actions.

The tactical board should receive as much available screen space as possible.

#### Football pitch

The pitch must represent a full-size 11-a-side football field.

Use a clean top-down SVG illustration with:

- Pitch boundaries.
- Halfway line.
- Centre circle.
- Centre spot.
- Penalty areas.
- Goal areas.
- Goals.

Default orientation: vertical, with the goals at the top and bottom.

Provide an orientation toggle for horizontal presentation.

The pitch must scale proportionally without distorting its geometry.

#### Player markers

Each player should be represented by a circular player marker.

Display:

- Shirt number prominently.
- Player name in a readable label.

Player markers must:

- Be draggable using a mouse.
- Be movable using touch.
- Have sufficiently large touch targets.
- Stay within the pitch boundaries.
- Be visually distinct from pitch markings.
- Remain readable at different screen sizes.

Allow coaches to freely position players anywhere on the pitch.

Do not lock players into formation positions.

When moving a player, avoid accidentally triggering other interactions.

#### Formation presets

This application exclusively supports 11-a-side football.

Do not implement any other football formats.

Include the following formations:

- 4-3-3
- 4-4-2
- 4-4-2 (Diamond)
- 4-2-3-1
- 3-5-2
- 3-4-3
- 4-1-4-1

Every formation must contain exactly 11 starting positions, including one goalkeeper.

Formation selection should automatically position the players.

The goalkeeper should start in the goalkeeper position but remain freely movable.

Selecting a new formation should rearrange the starting positions while preserving the selected players wherever practical.

Do not force a player to remain in a particular position.

Allow a custom formation option, where coaches can freely position all players.

#### Squad and substitutes

Allow coaches to select players from their saved squad.

The editor should make it easy to:

- Add a player to the starting lineup.
- Remove a player from the starting lineup.
- Replace a player.
- Move a player between the pitch and bench.

The starting lineup should support exactly 11 players when complete.

The bench should support an unlimited number of additional players.

Players should not be duplicated within the same lineup.

Display a clear distinction between:

- Starting eleven.
- Substitutes.
- Players not selected.

Allow an incomplete lineup to be saved as a draft.

### D. Shared Lineup

A shared lineup should open through a unique URL.

Recipients should not need:

- An account.
- Registration.
- A saved local squad.
- Access to the sender's device.

When opening a shared lineup:

- Decode the shared data.
- Validate the data.
- Reconstruct the complete lineup.
- Display the lineup in the editor.
- Allow the recipient to save a local copy.
- Allow the recipient to duplicate and edit their own copy.

The shared lineup must be independent of the sender's local database.

## 5. Data and persistence architecture

Use IndexedDB through Dexie.js.

All persistent personal data must be stored locally in the user's browser.

Suggested entities:

### Player

- id
- name
- shirtNumber
- preferredPosition
- createdAt
- updatedAt

### Lineup

- id
- name
- opponent
- matchDate
- formation
- pitchOrientation
- startingPlayers
- substitutes
- notes
- createdAt
- updatedAt

### LineupPlayer

- playerId (optional reference to the local player)
- name (snapshot)
- shirtNumber (snapshot)
- x
- y
- role (optional)

Store player snapshots inside lineups so that changes to the squad do not unintentionally change old lineups.

Use a versioned database schema and implement migrations where necessary.

### Backup and restore

Implement:

- Export all local data as a JSON backup.
- Import a previous backup.
- Validate imported data.
- Warn before overwriting existing information.
- Handle invalid or incompatible backups gracefully.

The user must be able to move their data between devices using backup files.

## 6. Sharing architecture

Sharing must not use a server-side database.

Use self-contained URL fragments.

Example structure:

[https://yourapp.pages.dev/shared/#](https://yourapp.pages.dev/shared/#)\<encoded-data>

When the user presses Share:

1. Create a snapshot of the current lineup.
2. Include the starting eleven, substitutes, names, shirt numbers, player positions, formation, orientation and relevant lineup details.
3. Serialize the data into JSON.
4. Compress the JSON.
5. Encode the compressed data into a URL-safe Base64URL string.
6. Append the encoded string to the URL fragment.
7. Allow the user to copy the link.

Use a maintained compression library such as fflate.

Implement:

- Copy link.
- Native share API when available.
- Fallback to clipboard.
- Link validation.
- Unsupported version handling.
- Corrupted data handling.
- Reasonable maximum payload size.

Do not include the sender's entire squad or unrelated personal information in shared links.

The receiver must be able to open the link without affecting their existing local data.

The recipient should be offered the option to save the lineup locally.

Shared links are snapshots. Later edits to the original lineup must not affect existing links.

### Privacy requirements

- No backend.
- No cloud database.
- No user accounts.
- No automatic synchronization.
- No automatic uploading of player information.
- No analytics that collect lineup or player data.
- No third-party transmission of lineup data.

URL fragments are not sent as part of normal HTTP requests to the hosting server.

However, anyone possessing a shared link can access its contents. Treat links as shareable information, not password-protected private documents.

Include a short privacy explanation in the sharing interface.

## 7. Responsive behaviour

Design mobile-first.

### Mobile

- Prioritize the tactical pitch.
- Use a compact header.
- Use collapsible or bottom-sheet player selection.
- Make all controls touch-friendly.
- Avoid horizontal scrolling for the main application.
- Allow comfortable movement of players with fingers.
- Keep save and share actions accessible.
- Support portrait and landscape screens.

### Desktop

- Use the available width effectively.
- Display the pitch as the main content.
- Use a sidebar for squad selection and substitutes.
- Keep important controls visible.
- Avoid excessive whitespace.

The same functionality must be available on mobile and desktop.

## 8. Visual design

Follow DESIGN.md strictly.

The visual direction should be:

- Modern.
- Minimal.
- Sports-oriented.
- Functional.
- Calm rather than overly decorative.

The football pitch should be the visual centrepiece.

Avoid:

- Unnecessary gradients.
- Excessive cards.
- Decorative animations.
- Overly complicated navigation.
- Excessive use of icons without labels.
- Large marketing-style headings.

Use consistent spacing, typography, colours, borders, buttons and interaction states.

## 9. Accessibility and usability

Implement:

- Clear visual focus states.
- Keyboard-accessible controls.
- Accessible labels.
- Sufficient colour contrast.
- Touch targets of approximately 44 × 44 CSS pixels or larger.
- Clear error and success feedback.
- Confirmation before destructive actions.
- Alternatives to drag-and-drop where practical, such as selecting a player and choosing a destination or position.

Do not communicate player status through colour alone.

## 10. Error handling

Handle:

- Missing local data.
- IndexedDB unavailable or blocked.
- Failed data imports.
- Invalid share links.
- Corrupted encoded data.
- Unsupported shared data versions.
- Clipboard permission failures.
- Oversized share links.

Never silently discard user data.

Provide useful and understandable error messages.

## 11. Development approach

Build incrementally.

Before implementing:

1. Inspect the existing repository.
2. Read AGENTS.md.
3. Read DESIGN.md.
4. Understand the current dependencies and structure.
5. Identify existing code that can be reused.

Do not overwrite existing working configuration without a reason.

Develop in these stages:

### Stage 1 – Foundation

- Project structure.
- Design system.
- Responsive layout.
- Navigation.
- Empty states.

### Stage 2 – Tactical board

- SVG pitch.
- Formation presets.
- Player markers.
- Drag-and-drop.
- Bench.

### Stage 3 – Squad and local data

- Player management.
- IndexedDB.
- Save and edit lineups.
- Backup and restore.

### Stage 4 – Sharing

- Data serialization.
- Compression.
- URL generation.
- Shared lineup view.
- Importing a shared lineup locally.

### Stage 5 – Polish

- Accessibility.
- Mobile usability.
- Error handling.
- Performance.
- Testing.

Do not attempt to implement every stage in one massive change.

At the end of each stage:

- Run TypeScript checks.
- Run linting if configured.
- Run relevant tests.
- Run a production build.
- Fix errors before moving on.

## 12. Definition of done

The application is complete when a coach can:

1. Open the application on a phone or desktop.
2. Add players to a local squad.
3. Create a new 11-a-side lineup.
4. Select a formation.
5. Position 11 starting players.
6. Move players freely around the pitch.
7. Add substitutes.
8. Save the lineup.
9. Close and reopen the application without losing data.
10. Generate a shareable link.
11. Send that link to another coach.
12. Have the other coach open the exact same setup on another device.
13. Save a local copy of the shared lineup.
14. Export and restore their local data.

The final product should feel like a small, purpose-built coaching tool rather than a complicated team management platform.

Prioritize reliability, usability and a great tactical board experience over feature quantity.
