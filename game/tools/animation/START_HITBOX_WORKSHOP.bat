@echo off
cd /d "%~dp0"
start "" "http://127.0.0.1:8787/hitbox-rig"
node motion-server.cjs serve 8787
pause
