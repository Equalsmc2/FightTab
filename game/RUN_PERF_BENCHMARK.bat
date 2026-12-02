@echo off
setlocal
cd /d "%~dp0"
rem FightTab Performance Intelligence: real-hardware benchmark (no gameplay or settings are changed).
rem Keep the browser tab focused and do not resize it until the overlay says done, then click Download JSON report.
where node >nul 2>nul
if errorlevel 1 goto direct
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)" >nul 2>nul
if errorlevel 1 goto direct
node "%~dp0tools\serve.mjs" --open --perf
if errorlevel 1 pause
exit /b
:direct
echo Node.js 18+ was not found. Opening the game directly: add ?perf to the end of the address and press Enter to start the benchmark.
start "" "%~dp0docs\index.html"
pause
