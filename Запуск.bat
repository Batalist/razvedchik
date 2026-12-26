@echo off
chcp 65001 >nul
rem (c) 2026 Malina Dmitry. PolyForm-Noncommercial-1.0.0, see LICENSE.
cd /d "%~dp0"
echo Разведчик работает. Не закрывайте это окно во время игры.
set "NODE=node"
where node >nul 2>&1 || set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" explorer.js --open || (echo Не получилось запустить. Установите Node.js с сайта nodejs.org & pause)
timeout /t 5 >nul
