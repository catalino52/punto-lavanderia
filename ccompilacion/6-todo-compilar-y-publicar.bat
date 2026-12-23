@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - Compilar y Publicar Todo
echo ==================================================
echo.

echo [1/5] Verificando TypeScript...
call npm.cmd exec tsc -- --noEmit
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Errores de TypeScript. Proceso detenido.
    pause
    exit /b 1
)

echo.
echo [2/5] Compilando para produccion...
call npm.cmd run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la compilacion. Proceso detenido.
    pause
    exit /b 1
)

echo.
echo [3/5] Actualizando punto-lavanderia-dist.zip...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path 'dist\*' -DestinationPath 'punto-lavanderia-dist.zip' -Force"
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] No se pudo generar el zip.
    pause
    exit /b 1
)

echo.
set /p MSG="Mensaje del commit para GitHub (Enter para automatico): "
if "%MSG%"=="" set MSG=Actualizacion Punto Lavanderia

echo [4/5] Subiendo a GitHub...
git add -A
git commit -m "%MSG%"
git push origin main
if %ERRORLEVEL% NEQ 0 (
    echo [AVISO] No se pudo subir a GitHub o no habia cambios nuevos. Continuando con Vercel...
)

echo.
echo [5/5] Publicando en Vercel (produccion)...
call vercel.cmd deploy --prod --yes
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la publicacion en Vercel.
    pause
    exit /b 1
)

echo.
echo ==================================================
echo   [OK] TODO COMPLETADO
echo   Zip: punto-lavanderia-dist.zip
echo   Web: https://punto-lavanderia-pink.vercel.app
echo ==================================================
pause
