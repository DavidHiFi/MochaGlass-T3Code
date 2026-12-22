<div align="center">

# MochaGlass

**A Catppuccin Mocha glass theme for T3 Code on Windows, with an optional patch set that keeps itself applied.**

One theme file for the look. The look survives T3 Code updates because it lives in your T3 settings, not in the app.

<a href="#installation">
<img src="https://img.shields.io/badge/%F0%9F%93%96%20INSTALL%20GUIDE-2EA043?style=for-the-badge&labelColor=161B22" alt="Read the install guide" height="42">
</a>
<a href="https://discord.gg/PETWgTfS9x">
<img src="https://img.shields.io/badge/JOIN%20THE%20DISCORD-5865F2?style=for-the-badge&logo=discord&logoColor=white&labelColor=161B22" alt="Join the Discord server" height="42">
</a>

<br><br>

<img src="https://img.shields.io/github/license/DavidHiFi/MochaGlass-T3Code?style=flat-square&label=license&color=8957E5&labelColor=161B22" alt="License">
<img src="https://img.shields.io/badge/platform-Windows-DB6D28?style=flat-square&labelColor=161B22" alt="Platform: Windows">

</div>

---

## Installation

1. Install [T3 Code](https://github.com/pingdotgg/t3code) for your Windows user. Nightly and Beta both work.
2. Download the latest release zip and unzip it anywhere.
3. Double-click `install.cmd`. If PowerShell 7 is missing, it offers to install it with winget first.
4. Restart T3 Code, then pick **MochaGlass** in Settings > Appearance.

The theme is one file in `%USERPROFILE%\.t3\userdata\themes\`. T3 Code keeps that folder across updates, so the look stays. The optional patch set in the same zip is re-applied by a guard task after every T3 update. To remove everything, run `uninstall.cmd`; your settings and your own `local-ui.css` stay.

## Features

### Theme

- **Catppuccin Mocha palette:** Mocha colours across the whole app, with blue and mauve accents, in one theme file T3 loads itself.
- **Floating docks:** the sidebar and the right panel are rounded, edged cards with an 8px gap, and the header buttons are round.
- **Edge-only states:** every box, row, chip and dock has a 2px grey edge at rest; hover, focus and picked change only the edge, blue to mauve. The fill never changes with state.
- **Frosted surfaces:** the chat box, menus, tooltips and dialogs sit on the native acrylic or mica backdrop, with the page clear so the blur shows.
- **Ribbon and glow:** each sidebar row carries a 4px agent-coloured ribbon, and the typing box glows in the provider's colours.
- **Off switches:** `<html data-t3-still>`, `data-t3glow-off`, `data-t3ribbon-off`, `data-t3switch-off` and `data-t3type-off` turn the motion off one part at a time.

### Extras (optional)

- **Enhanced update button and Settings card:** check, download and install a new release from inside T3 Code.
- **Guard task:** `MochaGlass-Guard` re-applies the asar patches seconds after a T3 Code update.
- **Seconds on sidebar timers:** `Working 23m 27s` in the sidebar, like the open thread shows. It ships as a local UI add-on (`local-ui.d`), not an asar patch.
- **Every account in the Limits popover:** name rows with `"accountNames"` in `~/.t3/local-patches.json`.
- **Native title bar:** the Windows title bar instead of T3's drawn one, off by default.
- **Longer RPC budget:** slow backend calls get 60 seconds instead of 15.
- **No terminal for scripts:** running a project script never opens the bottom terminal.

## Notes

> [!IMPORTANT]
> **Why it survives updates.** T3 Code updates replace the app files, not `%USERPROFILE%\.t3`. The look is a theme file there, picked in T3's own settings, so an update never removes it. The optional patches do edit `app.asar` and `server.asar`, and the guard puts them back.

> [!NOTE]
> **Editing the look.** Change the CSS in `src\theme\theme-src\`, run `python src\theme\build_theme.py`, and copy the new `mocha-glass.json` into your themes folder (or run `install.cmd` again). `scripts\check.ps1` proves the shipped file matches its source.

> [!WARNING]
> **The optional patches modify installed files.** The patchers rewrite `app.asar` and `server.asar` in T3 Code's install folder. The originals are backed up to `%LOCALAPPDATA%\MochaGlass\backups`, and `uninstall.cmd` puts them back byte for byte. Some antivirus software flags asar edits. Skip the patches by not installing the guard (`-NoTask` in `install.ps1`).

<details>
<summary><b>Building from source</b></summary>

<br>

Requirements: PowerShell 7, Python 3 and Node.js.

```
git clone https://github.com/DavidHiFi/MochaGlass-T3Code.git
cd MochaGlass-T3Code
python src\theme\build_theme.py
pwsh -File scripts\check.ps1
```

`build_theme.py` writes `src\theme\mocha-glass.json` from `theme-src\*.css` (applied in name order). `--glass-always` keeps the glass on while an update has left the app unpatched; `--still` turns every animation off.

</details>

## Contributing

Bug reports help most when they include your T3 Code version, a screenshot, and the guard log (`%LOCALAPPDATA%\MochaGlass\guard.log`) if you installed the patches.

<a href="CONTRIBUTING.md">
<img src="https://img.shields.io/badge/%F0%9F%A4%9D%20HOW%20TO%20CONTRIBUTE-8957E5?style=for-the-badge&labelColor=161B22" alt="How to contribute" height="36">
</a>

## Star history

Thank you for every star.

<a href="https://www.star-history.com/?repos=DavidHiFi%2FMochaGlass-T3Code&amp;type=date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=DavidHiFi/MochaGlass-T3Code&amp;type=date&amp;theme=dark&amp;legend=top-left" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=DavidHiFi/MochaGlass-T3Code&amp;type=date" />
    <img alt="DavidHiFi/MochaGlass-T3Code GitHub star history" src="https://api.star-history.com/chart?repos=DavidHiFi/MochaGlass-T3Code&amp;type=date" />
  </picture>
</a>

## Credits

- **Author:** Myself, [DavidHiFi](https://github.com/DavidHiFi)

<!-- contributors:start -->
- **AI coding agents:** [Claude Code](https://github.com/anthropics/claude-code), [Codex](https://github.com/openai/codex), [OpenCode](https://github.com/anomalyco/opencode) and Halo Sparks

<p>
  <a href="https://github.com/DavidHiFi"><img src="https://github.com/DavidHiFi.png?size=96" width="48" height="48" alt="DavidHiFi" title="DavidHiFi"></a>
  <a href="https://github.com/anthropics/claude-code"><img src="https://github.com/claude.png?size=96" width="48" height="48" alt="Claude Code" title="Claude Code"></a>
</p>
<!-- contributors:end -->

| Who | What |
|---|---|
| **[pingdotgg](https://github.com/pingdotgg)** ([T3 Code](https://github.com/pingdotgg/t3code)) | The app this themes and patches. |
| **[Catppuccin](https://github.com/catppuccin/catppuccin)** | The Mocha palette the whole theme is built from. |
| **[m417z](https://github.com/m417z)** ([Translucent Windows](https://windhawk.net/mods/translucent-windows)) | Paints the backdrop on the optional `windhawk` material route. |
| **[ramensoftware](https://github.com/ramensoftware)** ([Windhawk](https://windhawk.net/)) | The mod engine that route runs on. |
| **[Electron](https://github.com/electron)** ([rcedit](https://github.com/electron/rcedit)) | Writes the chosen icon into the program file. Shipped unmodified as `bin/rcedit-x64.exe` under its MIT license. |

Built on [T3 Code](https://github.com/pingdotgg/t3code), with [PowerShell 7](https://github.com/PowerShell/PowerShell) and [Node.js](https://nodejs.org) for the installer, patchers and checks.

> Missing or wrong credit? [Open an issue](https://github.com/DavidHiFi/MochaGlass-T3Code/issues/new) and I'll fix it.

## Disclaimers

I build this with AI coding agents: Claude Code, Codex, OpenCode and Halo Sparks. Every change was checked on a real T3 Code install before release.

The updater is the only part that goes online. It asks GitHub for the latest release of this repo when T3 Code starts and on the schedule you pick, and downloads the zip when you install one. Turn off "Check for updates automatically" in Settings > About to stop that. Nothing else is sent anywhere.

<div align="center">
<br>
<sub>Not affiliated with pingdotgg. Requires T3 Code (Windows).</sub>
</div>
