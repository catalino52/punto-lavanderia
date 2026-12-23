@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - PUBLICAR WEB
echo ==================================================
echo.
echo Elige donde publicar la version web:
echo   [1] Publicar en Vercel (produccion)
echo   [2] Subir cambios a GitHub (origin main)
echo   [3] Publicar en GitHub y Vercel (todo)
echo   [4] Cancelar
echo.
set /p OPC="Opcion (1-4): "

if "%OPC%"=="4" exit /b 0

echo.
echo [1/3] Verificando TypeScript y compilando web...
call npm.cmd exec tsc -- --noEmit
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Hay errores de TypeScript. Publicacion cancelada.
    pause
    exit /b 1
)

call npm.cmd run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la compilacion web. Publicacion cancelada.
    pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path 'dist\*' -DestinationPath 'punto-lavanderia-dist.zip' -Force"

if "%OPC%"=="2" goto github
if "%OPC%"=="3" goto github
goto vercel

:github
echo.
echo [2/3] Subiendo cambios a GitHub...
git status --short
set /p MSG="Mensaje del commit (Enter para automatico): "
if "%MSG%"=="" set MSG=Actualizacion web Punto Lavanderia
git add -A
git commit -m "%MSG%"
git push origin main
if %ERRORLEVEL% NEQ 0 (
    echo [AVISO] No se pudo subir a GitHub o no habia cambios nuevos.
)
if "%OPC%"=="2" goto fin

:vercel
echo.
echo [3/3] Publicando en Vercel (produccion)...
call vercel.cmd deploy --prod --yes
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Fallo la publicacion en Vercel.
    echo Si no has iniciado sesion ejecuta: vercel.cmd login
    pause
    exit /b 1
)
echo.
echo [OK] Web publicada en: https://punto-lavanderia-pink.vercel.app

:fin
echo.
echo ==================================================
echo   [OK] PROCESO TERMINADO
echo   Zip actualizado: punto-lavanderia-dist.zip
echo ==================================================
pause
