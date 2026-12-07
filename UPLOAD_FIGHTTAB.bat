@echo off
setlocal DisableDelayedExpansion
set "FIGHTTAB_BAT=%~f0"
set "FIGHTTAB_ZIP=%~1"
title FightTab - GitHub Publisher
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:FIGHTTAB_BAT); $p=[regex]::Split($s,'(?m)^# POWERSHELL_PAYLOAD\r?$',2); if($p.Count -ne 2){exit 1}; & ([scriptblock]::Create($p[1]))"
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" echo Upload did not complete successfully. Review the message above.
pause
exit /b %RC%
# POWERSHELL_PAYLOAD
$ErrorActionPreference = 'Stop'
$extractRoot = $null
try {
    $zipPath = $env:FIGHTTAB_ZIP
    if ([string]::IsNullOrWhiteSpace($zipPath)) {
        Add-Type -AssemblyName System.Windows.Forms
            $dialog = New-Object System.Windows.Forms.OpenFileDialog
            $dialog.Title = 'Choose the FightTab game ZIP'
            $dialog.Filter = 'ZIP archives (*.zip)|*.zip'
            $dialog.InitialDirectory = Split-Path -Parent $env:FIGHTTAB_BAT
            if ($dialog.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { exit 0 }
            $zipPath = $dialog.FileName
    }
    $zipPath = (Resolve-Path -LiteralPath $zipPath).Path
    if ([IO.Path]::GetExtension($zipPath) -ine '.zip') { throw 'Select the FightTab ZIP file.' }
    Write-Host "Package: $zipPath"
    $extractRoot = Join-Path ([IO.Path]::GetTempPath()) ('FightTab-package-' + [Guid]::NewGuid().ToString('N'))
    Expand-Archive -LiteralPath $zipPath -DestinationPath $extractRoot
    $extracted = $extractRoot
    if (-not (Test-Path -LiteralPath (Join-Path $extracted '.fighttab-project'))) {
        $children = @(Get-ChildItem -LiteralPath $extractRoot -Force -Directory)
        if ($children.Count -eq 1 -and (Test-Path -LiteralPath (Join-Path $children[0].FullName '.fighttab-project'))) { $extracted = $children[0].FullName }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $extracted '.fighttab-project'))) { throw 'This ZIP is not the expected FightTab package.' }
    if ((Get-Content -LiteralPath (Join-Path $extracted '.fighttab-project') -Raw).Trim() -ne 'FightTab platform fighter') { throw 'FightTab project marker does not match.' }
    if (-not (Test-Path -LiteralPath (Join-Path $extracted 'docs/index.html'))) { throw 'Missing game website.' }
    if ((Get-Content -LiteralPath (Join-Path $extracted 'docs/js/config.js') -Raw) -notmatch 'projectId\s*:\s*"enter-f1c88"') { throw 'Unexpected Firebase project in ZIP.' }
    $versionText = Get-Content -LiteralPath (Join-Path $extracted 'docs/js/util.js') -Raw
    if ($versionText -notmatch 'FT\.version\s*=\s*"([0-9]+\.[0-9]+\.[0-9]+(?:-[a-z0-9-]+)?)"') { throw 'Missing or invalid FightTab version.' }
    $releaseVersion = $Matches[1]
    if ($env:FIGHTTAB_CHECK_ONLY -eq '1') { Write-Host 'Package validation passed.'; exit 0 }
$ErrorActionPreference = 'Stop'
$projectRoot = $extracted
$repo = 'Equalsmc2/FightTab'
function Resolve-Tool($name, $package, $candidates) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd) { return $cmd.Source }
    foreach ($candidate in $candidates) { if (Test-Path $candidate) { return $candidate } }
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw "Install $name and run this uploader again." }
    Write-Host "Installing $name for the uploader."
    & winget install --id $package --exact --source winget --accept-package-agreements --accept-source-agreements | Out-Host
    foreach ($candidate in $candidates) { if (Test-Path $candidate) { return $candidate } }
    throw "Open a new terminal after $name installs, then run the uploader again."
}
function Native($exe, [string[]]$arguments) {
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "$([IO.Path]::GetFileName($exe)) stopped with exit code $LASTEXITCODE." }
}
function Native-Succeeds($exe, [string[]]$arguments) {
    $ErrorActionPreference = 'Continue'
    & $exe @arguments *> $null
    return ($LASTEXITCODE -eq 0)
}
$git = Resolve-Tool 'git.exe' 'Git.Git' @("$env:ProgramFiles\Git\cmd\git.exe","$env:LOCALAPPDATA\Programs\Git\cmd\git.exe")
$gh = Resolve-Tool 'gh.exe' 'GitHub.cli' @("$env:ProgramFiles\GitHub CLI\gh.exe","$env:LOCALAPPDATA\Programs\GitHub CLI\gh.exe")
$env:PATH = "$(Split-Path $gh);$(Split-Path $git);$env:PATH"
if (-not (Native-Succeeds $gh @('auth','status','--hostname','github.com'))) { Native $gh @('auth','login','--hostname','github.com','--web','--git-protocol','https') }
$remote = (Native $gh @('repo','view',$repo,'--json','nameWithOwner','--jq','.nameWithOwner') | Out-String).Trim()
if ($remote -ine $repo) { throw "Could not verify $repo." }
$pageJson = Native $gh @('api',"repos/$repo/pages") | Out-String
$page = $pageJson | ConvertFrom-Json
if ($page.source.branch -ne 'main' -or $page.source.path -ne '/docs' -or $page.build_type -eq 'workflow') {
    throw 'Pages is not configured for main /docs. No files uploaded; review the repository Pages settings first.'
}
$who = (Native $gh @('api','user') | Out-String | ConvertFrom-Json)
Write-Host ''
Write-Host 'This publishes this folder to the LIVE website (Equalsmc2/FightTab, branch main, GitHub Pages /docs).'
Write-Host 'Everyone who opens the site will get this version. Online rooms only match players on the same build.'
Write-Host 'Firebase project enter-f1c88 and its security rules are not changed.'
$confirm = Read-Host 'Type PUBLISH to continue'
if ($confirm -cne 'PUBLISH') { Write-Host 'Nothing was uploaded.'; exit 0 }
$work = Join-Path ([IO.Path]::GetTempPath()) ("FightTab-upload-" + [Guid]::NewGuid().ToString('N'))
$checkout = Join-Path $work 'repo'
New-Item -ItemType Directory -Path $work | Out-Null
$success = $false
try {
    Native $git @('-c','credential.https://github.com.helper=','-c','credential.https://github.com.helper=!gh auth git-credential','clone',"https://github.com/$repo.git",$checkout)
    Push-Location $checkout
    try {
        $hasHistory = Native-Succeeds $git @('rev-parse','--verify','HEAD')
        if ($hasHistory) {
            Native $git @('switch','main')
            if (-not (Test-Path '.fighttab-project')) {
                $other = @(& $git ls-files | Where-Object { $_ -notin @('README.md','LICENSE','.gitignore') })
                if ($other.Count -gt 0) { throw "This repository has existing non-FightTab files. No upload was made." }
            } elseif ((Get-Content '.fighttab-project' -Raw).Trim() -ne 'FightTab platform fighter') {
                throw 'The repository project marker differs. No upload was made.'
            }
        } else { Native $git @('symbolic-ref','HEAD','refs/heads/main') }
        $paths = @('docs','tools','tests','AGENTS.md','.fighttab-project','README.md','CONTINUATION.md','PLAY_FIGHTTAB.bat','PLAY_FIGHTTAB_SAFE.bat','SETUP_ENTER_ONLINE.bat','UPLOAD_FIGHTTAB.bat')
        $retired = @('PLAY_LAN.bat','RUN_PERF_BENCHMARK.bat','RUN_PERFORMANCE_INTELLIGENCE.bat','OPEN_ART_AGENT.bat','OPEN_ART_STUDIO.bat')
        foreach ($p in $retired) { if (Test-Path -LiteralPath (Join-Path $checkout $p) -PathType Leaf) { Remove-Item -LiteralPath (Join-Path $checkout $p) -Force } }

        foreach ($p in $paths) {
            $src = Join-Path $projectRoot $p
            if (-not (Test-Path -LiteralPath $src)) { throw "Extract the complete ZIP before uploading. Missing $p." }
            if ((Get-Item -LiteralPath $src).PSIsContainer) {
                $dest = Join-Path $checkout $p
                # Exact replacement of the game's managed directories, not unrelated repository files.
                if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Recurse -Force }
                New-Item -Path $dest -ItemType Directory -Force | Out-Null
                Get-ChildItem -Force -LiteralPath $src | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force }
            } else { Copy-Item -LiteralPath $src -Destination (Join-Path $checkout $p) -Force }
        }
        # Audio publishing is manifest-driven. Only files listed in docs/audio/audio-manifest.json with publishable=true
        # AND a matching SHA-256 are published. Anything else (unlisted, edited, or unverified) is removed from this staged copy.
        $manifestPath = Join-Path $checkout 'docs/audio/audio-manifest.json'
        if (-not (Test-Path -LiteralPath $manifestPath)) { throw 'docs/audio/audio-manifest.json is missing. No upload was made.' }
        $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
        $approvedMap = @{}
        foreach ($prop in $manifest.files.PSObject.Properties) { if ($prop.Value.publishable -eq $true -and $prop.Value.sha256) { $approvedMap[$prop.Name] = ([string]$prop.Value.sha256).ToLowerInvariant() } }
        if ($approvedMap.Count -eq 0) { throw 'The audio manifest approves no files. No upload was made.' }
        $mediaExt = @('.mp3','.wav','.ogg','.m4a','.flac')
        $checkoutFull = [System.IO.Path]::GetFullPath($checkout).TrimEnd('\','/')
        $approved = @(); $withheld = @(); $mismatch = @()
        foreach ($dirName in @('docs/audio','docs/music')) {
            $dir = Join-Path $checkout $dirName
            foreach ($sample in @(Get-ChildItem -LiteralPath $dir -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in $mediaExt })) {
                $rel = ($sample.FullName.Substring($checkoutFull.Length).TrimStart('\','/') -replace '\\','/')
                if ($approvedMap.ContainsKey($rel)) {
                    $hash = (Get-FileHash -LiteralPath $sample.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
                    if ($hash -eq $approvedMap[$rel]) { $approved += $rel } else { $mismatch += $rel; Remove-Item -LiteralPath $sample.FullName -Force }
                } else { $withheld += $rel; Remove-Item -LiteralPath $sample.FullName -Force }
            }
        }
        # Every runtime reference must resolve to an approved file that is present in the staged copy.
        $missing = @()
        foreach ($rel in $approvedMap.Keys) { if (-not (Test-Path -LiteralPath (Join-Path $checkout $rel))) { $missing += $rel } }
        $bankPath = Join-Path $checkout 'docs/js/sample-bank.js'
        if (Test-Path -LiteralPath $bankPath) {
            foreach ($m in [regex]::Matches((Get-Content -LiteralPath $bankPath -Raw -Encoding UTF8), '"([^"/\\]+\.(?:mp3|wav|ogg))"')) { $rel = 'docs/audio/' + $m.Groups[1].Value; if (-not ($approved -contains $rel)) { $missing += ($rel + ' (referenced by the sample bank)') } }
        }
        foreach ($rel in @('docs/music/boogie-party.mp3','docs/music/heavy-battle-1.mp3','docs/music/noncannon-clair-de-lune.mp3')) { if (-not ($approved -contains $rel)) { $missing += ($rel + ' (required music)') } }
        if ($mismatch.Count -gt 0 -or $missing.Count -gt 0) {
            if ($mismatch.Count -gt 0) { Write-Host ('Audio files that differ from the manifest (removed): ' + ($mismatch -join ', ')) -ForegroundColor Red }
            if ($missing.Count -gt 0) { Write-Host ('Required audio that could not be published: ' + ($missing -join ', ')) -ForegroundColor Red }
            throw 'Audio verification failed. No upload was made.'
        }
        Write-Host ('Audio: ' + $approved.Count + ' manifest-approved files will be published; ' + $withheld.Count + ' unlisted file(s) were withheld.')
        Native $git (@('add','-A','--') + $paths)
        foreach ($p in $retired) { if (Native-Succeeds $git @('ls-files','--error-unmatch','--',$p)) { Native $git @('add','-u','--',$p) } }
        foreach ($sample in $approved) { Native $git @('add','-f','--',$sample) }
        & $git diff --cached --quiet
        if ($LASTEXITCODE -eq 1) {
            $email = "$($who.id)+$($who.login)@users.noreply.github.com"
            Native $git @('-c',"user.name=$($who.login)",'-c',"user.email=$email",'commit','-m',("Update FightTab " + $releaseVersion))
            Native $git @('-c','credential.https://github.com.helper=','-c','credential.https://github.com.helper=!gh auth git-credential','push','origin','HEAD:main')
        } elseif ($LASTEXITCODE -eq 0) { Write-Host 'GitHub already has these files.' }
        else { throw 'Could not compare the staged files.' }
        Write-Host 'GitHub push complete. GitHub Pages will publish the new build after its deployment finishes.'
        Write-Host 'https://equalsmc2.github.io/FightTab/'
        $success = $true
    } finally { Pop-Location }
} finally {
    if ($success) { Remove-Item -LiteralPath $work -Recurse -Force }
    else { Write-Host "Upload work folder retained at $work" }
}

} catch {
    Write-Host "Upload stopped: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
} finally {
    if ($extractRoot -and (Test-Path -LiteralPath $extractRoot)) { Remove-Item -LiteralPath $extractRoot -Recurse -Force -ErrorAction SilentlyContinue }
}
