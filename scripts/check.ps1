# check.ps1 - run before every push
#
# 1. Rebuilds the theme from theme-src and compares it with the shipped mocha-glass.json.
# 2. Syntax-checks every add-on script.
#
# Usage: pwsh -File scripts\check.ps1     (needs Python and Node)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$theme = Join-Path $root 'src\theme'

$out = Join-Path $env:TEMP 'mochaglass-check.json'
& python (Join-Path $theme 'build_theme.py') --out $out | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'build_theme.py failed' }
$built = (Get-Content $out -Raw | ConvertFrom-Json).css
$shipped = (Get-Content (Join-Path $theme 'mocha-glass.json') -Raw | ConvertFrom-Json).css
if ($built -ne $shipped) {
    throw 'theme-src does not match the shipped mocha-glass.json: run python src\theme\build_theme.py and commit the result'
}

$scripts = Get-ChildItem (Join-Path $root 'src\addons') -Recurse -File | Where-Object { $_.Extension -in '.js', '.cjs' }
foreach ($s in $scripts) {
    & node --check $s.FullName
    if ($LASTEXITCODE -ne 0) { throw "syntax error in $($s.FullName)" }
}

Write-Host "ok: theme matches its source, $($scripts.Count) add-on scripts parse"
