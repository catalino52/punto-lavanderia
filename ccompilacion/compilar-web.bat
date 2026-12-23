@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - COMPILAR WEB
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
echo [2/3] Compilando aplicacion web (dist/)...
call npm.cmd run build
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Fallo la compilacion web.
    pause
    exit /b 1
)

echo.
echo [3/3] Generando paquete punto-lavanderia-dist.zip...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path 'dist\*' -DestinationPath 'punto-lavanderia-dist.zip' -Force"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] No se pudo crear punto-lavanderia-dist.zip.
    pause
    exit /b 1
)

echo.
echo ==================================================
echo   [OK] WEB COMPILADA CORRECTAMENTE
echo   Carpeta lista: dist\
echo   Zip para AWS Amplify / Hosting: punto-lavanderia-dist.zip
echo ==================================================
pause
