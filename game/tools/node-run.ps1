param([ValidateSet('lan','setup')][string]$Mode)
$ErrorActionPreference = 'Stop'
function Find-Node {
    $cmd = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
    $paths = @("$env:ProgramFiles\nodejs\node.exe","$env:LOCALAPPDATA\Programs\nodejs\node.exe")
    if ($cmd) { $paths = @($cmd.Source) + $paths }
    foreach ($p in $paths) {
        if ((Test-Path $p) -and ([int](& $p -p "process.versions.node.split('.')[0]") -ge 20)) { return $p }
    }
}
$node = Find-Node
if (-not $node) {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Install Node.js LTS from https://nodejs.org and run this file again.' }
    Write-Host 'Installing Node.js LTS for FightTab.'
    & winget install --id OpenJS.NodeJS.LTS --exact --source winget --accept-package-agreements --accept-source-agreements
    $node = Find-Node
    if (-not $node) { throw 'After Node.js installs, reopen this launcher.' }
}
$env:PATH = "$(Split-Path $node);$env:PATH"
if ($Mode -eq 'lan') { & $node (Join-Path $PSScriptRoot 'serve.mjs') --lan --open }
else { & $node (Join-Path $PSScriptRoot 'setup-enter.mjs') }
exit $LASTEXITCODE
