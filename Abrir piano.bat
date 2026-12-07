@echo off
rem Liga a pagina de estudo de piano e abre no navegador.
cd /d "%~dp0"
start "Servidor do piano (pode minimizar)" /min python -m http.server 8765 --bind 127.0.0.1
timeout /t 2 /nobreak >nul
start "" "http://localhost:8765/"
