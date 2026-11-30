$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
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
$who = (Native $gh @('api','user') | Out-String | ConvertFrom-Json)
Write-Host ''
Write-Host 'This publishes this folder to the LIVE website (Equalsmc2/FightTab, branch main, GitHub Pages /docs).'
Write-Host 'Everyone who opens the site will get this version. Online rooms only match players on the same build.'
$confirm = Read-Host 'Type PUBLISH to continue'
if ($confirm -cne 'PUBLISH') { Write-Host 'Nothing was uploaded.'; exit 0 }
$work = Join-Path ([IO.Path]::GetTempPath()) ("FightTab-upload-" + [Guid]::NewGuid().ToString('N'))
$checkout = Join-Path $work 'repo'
New-Item -ItemType Directory -Path $work | Out-Null
$success = $false
try {
    Native $git @('clone',"https://github.com/$repo.git",$checkout)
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
        $paths = @('docs','tools','tests','.fighttab-project','README.md','DESIGN_DECISIONS.md','FEATURE_PARITY.md','MOVEMENT_REFORGED.md','TEST_RESULTS.md','DEVELOPMENT_PROGRESS.md','PLAY_FIGHTTAB.bat','PLAY_LAN.bat','SETUP_ENTER_ONLINE.bat','UPLOAD_FIGHTTAB.bat')
        foreach ($p in $paths) {
            $src = Join-Path $projectRoot $p
            if (-not (Test-Path -LiteralPath $src)) { throw "Extract the complete ZIP before uploading. Missing $p." }
            if ((Get-Item -LiteralPath $src).PSIsContainer) {
                $dest = Join-Path $checkout $p
                New-Item -Path $dest -ItemType Directory -Force | Out-Null
                Get-ChildItem -Force -LiteralPath $src | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force }
            } else { Copy-Item -LiteralPath $src -Destination (Join-Path $checkout $p) -Force }
        }
        # The supplied commercial sound samples are not cleared for public redistribution.
        # They stay out of the public repository unless the owner explicitly opts in; the game falls back to synthesized sounds.
        $audioDir = Join-Path $checkout 'docs/audio'
        $samples = @(Get-ChildItem -LiteralPath $audioDir -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in @('.mp3','.wav','.ogg') })
        if ($samples.Count -gt 0) {
            Write-Host "The package contains $($samples.Count) supplied sound samples whose redistribution rights are NOT verified." -ForegroundColor Yellow
            $keep = Read-Host 'Type INCLUDE-AUDIO to publish them too, or press Enter to publish with synthesized sounds only'
            if ($keep -cne 'INCLUDE-AUDIO') { $samples | Remove-Item -Force; Write-Host 'Sound samples left out of the upload.' }
        }
        Native $git (@('add','-A','--') + $paths)
        if ($keep -ceq 'INCLUDE-AUDIO' -and $samples.Count -gt 0) {
            foreach ($sample in $samples) { Native $git @('add','-f','--',('docs/audio/' + $sample.Name)) }
        }
        & $git diff --cached --quiet
        if ($LASTEXITCODE -eq 1) {
            $email = "$($who.id)+$($who.login)@users.noreply.github.com"
            Native $git @('-c',"user.name=$($who.login)",'-c',"user.email=$email",'commit','-m','Update FightTab (1.5.2 Campus Refinement)')
            Native $git @('-c','credential.https://github.com.helper=','-c','credential.https://github.com.helper=!gh auth git-credential','push','origin','HEAD:main')
        } elseif ($LASTEXITCODE -eq 0) { Write-Host 'GitHub already has these files.' }
        else { throw 'Could not compare the staged files.' }
        $endpoint = "repos/$repo/pages"
        # Windows PowerShell 5 can promote a native stderr record to a terminating error.
        # A 404 on the first upload is the normal signal to enable Pages.
        $previousPreference = $ErrorActionPreference
        try {
            $ErrorActionPreference = 'Continue'
            $response = & $gh api $endpoint 2>&1 | Out-String
            $pageExists = $LASTEXITCODE -eq 0
        } finally { $ErrorActionPreference = $previousPreference }
        if (-not $pageExists -and $response -notmatch '404|Not Found') { throw "Could not read GitHub Pages settings. $response" }
        $needsSetup = -not $pageExists
        if ($pageExists) {
            $page = $response | ConvertFrom-Json
            $needsSetup = $page.source.branch -ne 'main' -or $page.source.path -ne '/docs' -or $page.build_type -eq 'workflow'
        }
        if ($needsSetup) {
            $payload = Join-Path $work 'pages.json'
            [IO.File]::WriteAllText($payload,'{"build_type":"legacy","source":{"branch":"main","path":"/docs"}}',(New-Object Text.UTF8Encoding($false)))
            $method = if ($pageExists) { 'PUT' } else { 'POST' }
            Native $gh @('api','--method',$method,$endpoint,'--input',$payload) | Out-Null
        }
        $url = (Native $gh @('api',$endpoint,'--jq','.html_url') | Out-String).Trim()
        Write-Host "GitHub Pages is configured. Its build may take a minute. $url"
        $success = $true
    } finally { Pop-Location }
} finally {
    if ($success) { Remove-Item -LiteralPath $work -Recurse -Force }
    else { Write-Host "Upload work folder retained at $work" }
}
