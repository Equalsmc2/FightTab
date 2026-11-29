@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\upload.ps1"
set "fighttab_exit=%errorlevel%"
pause
exit /b %fighttab_exit%
