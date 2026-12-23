@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - Subir Cambios a GitHub
echo ==================================================
echo.

git status --short
echo.
set /p MSG="Escribe el mensaje del commit (Enter para usar uno automatico): "
if "%MSG%"=="" set MSG=Actualizacion Punto Lavanderia

echo.
echo [1/3] Agregando archivos...
git add -A

echo [2/3] Guardando commit...
git commit -m "%MSG%"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [AVISO] No hay cambios nuevos para guardar o fallo el commit.
    pause
    exit /b 0
)

echo [3/3] Subiendo a GitHub (origin main)...
git push origin main
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] No se pudo subir a GitHub. Verifica tu conexion o sesion.
    pause
    exit /b 1
)

echo.
echo [OK] Cambios subidos correctamente a GitHub.
pause
