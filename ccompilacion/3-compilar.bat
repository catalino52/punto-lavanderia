@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - Compilar para Produccion
echo ==================================================
echo.

echo [1/3] Verificando errores de TypeScript...
call npm.cmd exec tsc -- --noEmit
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Hay errores de TypeScript. Revisa los mensajes arriba.
    pause
    exit /b 1
)

echo.
echo [2/3] Compilando aplicacion (dist/)...
call npm.cmd run build
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Fallo la compilacion de produccion.
    pause
    exit /b 1
)

echo.
echo [3/3] Generando paquete punto-lavanderia-dist.zip...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path 'dist\*' -DestinationPath 'punto-lavanderia-dist.zip' -Force"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] No se pudo crear el archivo zip.
    pause
    exit /b 1
)

echo.
echo ==================================================
echo   [OK] Compilacion terminada con exito.
echo   Carpeta lista: dist\
echo   Archivo listo: punto-lavanderia-dist.zip
echo ==================================================
pause
