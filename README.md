# Blade Runner RPG Companion

> **IMPORTANT — REQUIRED MATERIALS**
>
> This companion app is designed to be used alongside a **physical or digital copy of the Blade Runner RPG Core Rulebook**. You need to own the Core Rulebook to play the game and use the app's rules and character tools.
>
> **To play through the Solo Case Files, you will also need the relevant maps and other play assets from the official Blade Runner RPG Solo Set.** The app does not replace or include those Solo Set materials.

An unofficial, mobile-first web companion for the **Blade Runner tabletop roleplaying game**. The app brings character tools, investigations, city locations and session utilities together in a cinematic, LAPD-inspired interface.

The **Blade Runner RPG Core Rulebook remains the authority for game rules**. This project provides companion tools and concise reference material; it is not an official Free League Publishing product.

## Open the app

**GitHub Pages:** https://hepburn4d.github.io/Blade-Runner-RPG/

The app is designed for iPhone-sized screens first and also supports desktop browsers.

## What’s included

### Player mode

- **Character profile:** identity, attributes, skills, specialties, personal history and character information.
- **Status and conditions:** track Health, Resolve, injuries and other character status information.
- **Field Kit:** manage weapons, armour and equipment.
- **Currency:** track Chinyen Points. The Player Shops directory displays the active character’s available balance, and shop purchases update the character’s currency and equipment.
- **Dice:** roll for skills and resolve pushed rolls.
- **Report and history:** keep track of shifts, downtime and personal case notes.
- **More:** access Solo Case Files, the Los Angeles City Map, events, rules reference, LAPD requisitions, shops and data tools.

### Game Runner mode

- **Cases:** manage investigations, case information and connected leads.
- **Locations:** maintain the Los Angeles location database and its associated information.
- **Citizens:** manage NPCs and contacts.
- **Events:** track campaign events and developing situations.
- **City Map:** explore the Los Angeles map and its marked locations.
- **Encounter tools:** support combat and encounter management.
- **More:** access reference material and supporting campaign tools.

### Solo investigations

Solo Case Files are designed to reveal information as an investigation develops, keeping sealed information separate from the Game Runner’s full case material. Case progress and related campaign records are stored locally in the browser.

## Data and privacy

- Character files, case progress and campaign records are stored in the browser on the device being used.
- The app is designed to run without a dedicated backend.
- Use **Data Backup & Restore** to export a backup before clearing browser data or moving to another device.
- Browser-local data does not automatically synchronise between devices. Keep backups somewhere safe.

## Technology

The app is built as a lightweight browser-based application using HTML, CSS and JavaScript. Its modular scripts separate core application behaviour, character tools, case management, the city map, reference material and backup functionality.

The project is hosted using GitHub Pages and is intended to avoid paid services and unnecessary external dependencies.

## Development

The live application is served from the repository’s `main` branch through GitHub Pages.

When making changes:

1. Inspect the existing implementation before editing.
2. Preserve established functionality and character/campaign data structures.
3. Keep the mobile layout and dark, restrained Blade Runner visual language consistent.
4. Check JavaScript syntax and relevant interactions after changes.
5. Update asset or script cache-busting versions when needed.
6. Do not describe a change as deployed or tested unless it has been verified.

## Project status

**Current build:** 0.5.645

Recent work includes improvements to city-map case marker visibility, consistent case-file tab styling, centred case briefing metrics, and a Chinyen balance panel in the Player Shops directory.

---

*An independent fan-made companion project. Blade Runner and the Blade Runner RPG are trademarks and intellectual property of their respective owners.*
