"""Build the Mocha Glass T3 theme from theme-src/*.css (name order).

Writes mocha-glass.json beside this script: the colour roles stay as they are
in that file, `css` is replaced with the joined sources.
Usage: python build_theme.py [--out <file>] [--glass-always] [--still]   (default: mocha-glass.json here)
install.ps1 copies the built file into ~/.t3/userdata/themes, where T3 picks it up.

By default the build is exactly the shipped theme: the glass page waits for the
patched process to mark <html data-window-material="windhawk">, and the `still`
rules only fire when that attribute is set.

--glass-always  the theme itself is the glass switch, so glass stays on while an
                update has left the process stock (the mark comes back later).
--still         turns every `html[data-t3-still]` rule on: a copy for a slow
                machine that should never animate.
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "theme-src"
LIVE = HERE / "mocha-glass.json"
LIMIT = 100_000


def build(out: pathlib.Path) -> int:
    theme = json.loads(LIVE.read_text(encoding="utf-8"))
    parts = []
    glass_always = "--glass-always" in sys.argv
    still = "--still" in sys.argv
    for f in sorted(SRC.glob("*.css")):
        text = f.read_text(encoding="utf-8").strip()
        if glass_always and f.name == "20-glass.css":
            text = text.replace('html[data-window-material="windhawk"]', "html")
        parts.append(f"/* ==== {f.name} ==== */\n" + text + "\n")
    css = "\n".join(parts)
    if len(css) > LIMIT:
        sys.exit(f"css is {len(css)} chars, over T3's {LIMIT} limit")
    if "@import" in css:
        sys.exit("@import is not allowed in a theme")
    if still:
        css = css.replace("html[data-t3-still]", "html").replace("html:root[data-t3-still]", "html:root")
    theme["css"] = css
    tmp = out.with_suffix(".tmp")
    tmp.write_text(json.dumps(theme, indent="\t", ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(out)
    print(f"wrote {out} ({len(css)} chars of css from {len(parts)} files)")
    return 0


if __name__ == "__main__":
    out = LIVE
    if "--out" in sys.argv:
        out = pathlib.Path(sys.argv[sys.argv.index("--out") + 1])
    sys.exit(build(out))
