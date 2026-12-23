@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - Servidor Local de Pruebas
echo ==================================================
echo.
echo Para detener el servidor presiona Ctrl + C.
echo.

call npm.cmd run dev
pause
