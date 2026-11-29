@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto direct
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)" >nul 2>nul
if errorlevel 1 goto direct
node "%~dp0tools\serve.mjs" --open
if errorlevel 1 pause
exit /b
:direct
start "" "%~dp0docs\index.html"
