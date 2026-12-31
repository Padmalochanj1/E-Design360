# E-Design 360 v0.12

## Circuit simulation
Place a voltage source, resistors, inductors and capacitors from the Simulation symbols, wire a closed circuit, and select Simulate. Values accept suffixes, such as `4.7k`, `10 mH` or `100 uF`. It models ideal, single-frequency R, L and C circuits only.

## Code layout and tests
`index.html` loads `css/app.css` and the files in `js/`. These are classic scripts, so it still opens from disk. Their order matters, because later files extend earlier functions.

Tests: `pip install pytest playwright && playwright install chromium && pytest tests`

## v0.12 changes
- Tools menu: PLC card, Import I/O CSV (tag,type,description), Panel layout, Auto-route sheet. Default device sizes are placeholders; set widthMM and heightMM from your makes.

## v0.11 changes
- Nets follow matching XR references across sheets; renumbering is per net. Strip jumpers, e.g. 1-3, 6-8. Coil and contact cross-references shown as /sheet.column.

## v0.10 changes
- Grouped toolbar menus, symbol search, click-a-pin wiring with preview, arrow-key moves, Help screen.

## v0.9 changes
- IEC 60617-style symbols (not verified against the IEC database), 3-pole devices with automatic three-wire connection, terminal strips of 2 to 30 ways.
- Cable sizing basis: IEC 60364-5-52 (Iz method E, temperature and grouping), IEC 60364-4-43 (Ib, In, Iz), IEC 60228 resistance, adiabatic short-circuit check, reactance assumed 0.08 ohm/km.
- Not covered: aluminium, buried cables, single-phase, parallel runs.

## v0.8 changes
- Symbol labels moved beside the symbols; wire numbers moved off the lines; matching DXF output; safer project opening; About notice.

## v0.7 changes
- Dark control-room interface, symbol picture tiles, and a Dark / paper canvas switch. Printing and SVG/DXF exports are not themed.

## v0.6 changes
- Fixed: duplicate internal IDs after reopening a project; undo after dragging; templates landing off the sheet; duplicate wire numbers; cable data lost when adding a junction; terminals 3+ showing wrong wires; mirrored/overlapping DXF output; black SVG export; template dialog broken after using calculators.
- Added: autosave in this browser, redo, keyboard shortcuts, zoom, delete sheet, all-sheet printing and ERC, 9 control/metering symbols.
- Autosave is not a backup: keep using Save JSON. Do not edit two tabs at once.

Browser-based electrical drawing prototype. Open `index.html` in Chrome or Edge. No installation, server, login or internet connection is required for local use.

## v0.5 additions
- **Terminal strip schedule:** builds a terminal register from terminal-block symbols and connected wire endpoints; exports CSV.
- **Cable engineering register:** groups wire segments by cable number, lists assigned core IDs, cable size, conductor, installation, service, sheet and segment count; exports CSV.
- **Multi-core cable metadata:** each wire can now carry cable number, core ID, total core count, conductor material and installation method. The core register groups entries by cable number.
- **Cross-sheet reference register:** auto-assigns missing reference IDs (`XR-001`, etc.), preserves existing IDs, adds source sheet/drawing metadata and exports a CSV register.
- **Preliminary electrical calculators:** 3-phase motor full-load current, transformer line current and 3-phase voltage-drop estimate.
- **ERC improvements:** duplicate wire-number detection and warnings for equipment tags reused across sheets.
- **Backward compatibility:** opens earlier v0.2–v0.4 JSON project files and migrates missing cable metadata fields.

## How to use
1. Extract the ZIP and open `index.html`.
2. Open your existing v0.4 JSON project using **Open**.
3. Select a wire and populate Cable No, Core, No. of cores, Conductor and Installation in the Properties panel.
4. Use **Cable engineering** to review grouped cable records.
5. Use **Terminal strips** to generate the terminal schedule.
6. Use **Auto cross-refs** to assign reference IDs to any unassigned cross-sheet reference symbols.
7. Use **Calculators** for preliminary current and voltage-drop estimates.
8. Run **ERC checks**, save the JSON master and export required schedules.

## Important engineering limitations
This is still a prototype, not certified electrical CAD. Cable grouping is based on user-entered cable numbers and core IDs; it does not automatically route cables, calculate ampacity, select cable sizes, verify short-circuit thermal withstand, calculate derating, or validate segregation. Terminal strip schedule rows are generated from terminal-block symbols; the current terminal symbol exposes only two actual connection anchors (IN/OUT), while further terminal positions are placeholders in the schedule and are not real electrical terminals. Cross-sheet references are documentation references, not electrically continuous nets. Calculators are simplified estimates and do not account for all design factors. No protection coordination, load-flow, short-circuit, arc-flash, earthing, interlocking logic validation or standards certification is performed. All outputs must be checked by a qualified electrical engineer against approved project specifications and applicable IS/IEC standards before procurement, construction, testing or energisation.

## Project file
The editable project master is the JSON file. Save frequently and keep versioned backups.
