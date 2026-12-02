@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:8787/intelligence
node motion-server.cjs serve 8787
pause
