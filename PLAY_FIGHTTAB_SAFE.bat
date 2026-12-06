@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)" >nul 2>nul
if errorlevel 1 goto missing
node "%~dp0tools\serve.mjs" --open --safe
if errorlevel 1 pause
exit /b
:missing
echo Safe launcher requires Node.js 18 or newer. Use PLAY_FIGHTTAB.bat for normal offline play.
pause
