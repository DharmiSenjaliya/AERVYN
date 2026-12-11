# AERVYN: ECHOES OF TIME — DEFAULT & CONFIGURABLE CONTROLLER MAPPINGS

> **Standard Base:** W3C Standard Gamepad Mapping (`gamepad.mapping === 'standard'`)  
> **Note:** Dynamic UI prompts automatically adapt button names by detected ID family (`Xbox`, `PlayStation`, `Nintendo`, or `Generic`). All 12 digital/trigger actions can be remapped in **Settings -> Controller**.

| In-Game Action | Default Button Index | Xbox-Style | PlayStation-Style | Generic Fallback | Behavior Context |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Move Character** | Axes `0, 1` | Left Stick | Left Stick | Left Stick | Smooth analog speed scaling, radial deadzone (`16%`), normalized diagonal camera-relative movement |
| **Camera Orbit** | Axes `2, 3` | Right Stick | Right Stick | Right Stick | Smooth camera look with configurable deadzone (`15%`), X/Y inversion, and speed clamp |
| **Jump / Menu Confirm** | `0` | `A` | `Cross (✕)` | `Button 0` | Jump in 3D gameplay; activate focused UI button or dialogue option in menus/overlays |
| **Dodge / Menu Cancel** | `1` | `B` | `Circle (○)` | `Button 1` | Chrono Dash evade in gameplay; close topmost modal / cancel back in menus & cutscenes |
| **Interact / Contextual** | `2` | `X` | `Square (□)` | `Button 2` | Activate Time Dials, terminals, portals, collectibles, puzzles, and NPC dialogue triggers |
| **Inventory** | `3` | `Y` | `Triangle (△)` | `Button 3` | Toggle Temporal Inventory modal |
| **Previous Chrono Ability** | `4` | `LB` | `L1` | `Left Bumper` | Cycle backward through unlocked Chrono Abilities (`Time Pulse`, `Slow`, `Freeze`, `Reveal`) |
| **Next Chrono Ability** | `5` | `RB` | `R1` | `Right Bumper` | Cycle forward through unlocked Chrono Abilities |
| **Temporal Shield Block** | `6` | `LT` | `L2` | `Left Trigger` | Hold to raise Chrono Shield (80% damage reduction) |
| **Chrono Strike Attack** | `7` | `RT` | `R2` | `Right Trigger` | Perform directional melee Chrono Strike |
| **Story Journal / Map** | `8` | `View` | `Create / Share` | `Select / View` | Toggle Story Journal & Mission Codex |
| **Pause / Resume** | `9` | `Menu` | `Options` | `Start / Menu` | Toggle Pause Continuum menu |
| **Sprint Toggle** | `10` | `L3` | `L3` | `Left Stick Click` | Toggle Sprint speed cleanly |
| **Use Selected Ability** | `11` (or D-Pad Up `12`) | `R3` / `D-Up` | `R3` / `D-Up` | `Button 11 / 12` | Activate currently selected Chrono Ability |
| **Menu Navigation** | `12, 13, 14, 15` / Left Stick | D-Pad / L-Stick | D-Pad / L-Stick | D-Pad / L-Stick | Move visible focus highlight across buttons, menus, settings tabs, and dialogue choices |
