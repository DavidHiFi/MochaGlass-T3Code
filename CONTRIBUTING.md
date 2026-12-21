# Contributing to MochaGlass

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

## Reporting a bug

[Open an issue](https://github.com/DavidHiFi/MochaGlass-T3Code/issues/new) and include:

- what you did, what you expected and what happened instead
- your Windows version, T3 Code version and MochaGlass version
- a screenshot, and the guard log (`%LOCALAPPDATA%\MochaGlass\guard.log`) if you installed the patches

## Suggesting a feature

Open an issue that describes what you want to do and why. A screenshot or a mock-up helps.

## Sending a pull request

1. Fork the repo and create a branch from `main`.
2. Install PowerShell 7, Python 3 and Node.js, then run `pwsh -File scripts\check.ps1`.
3. Run `pwsh -File scripts\check.ps1` before you push; it must print `ok:`.
4. Keep each pull request to one change, and say in the description how you tested it.

Theme CSS goes in `src\theme\theme-src\` (one file per area, applied in name order) and the shipped `mocha-glass.json` is rebuilt with `python src\theme\build_theme.py`, never edited by hand. Add-on scripts in `src\addons\` must pass `node --check`.

## License

By contributing, you agree that your work is released under this repo's [MIT license](LICENSE).
