@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - Publicar en Vercel
echo ==================================================
echo.

echo [1/2] Verificando y compilando proyecto...
call npm.cmd exec tsc -- --noEmit
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Hay errores de TypeScript. Corrige antes de publicar.
    pause
    exit /b 1
)

call npm.cmd run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la compilacion. No se publicara en Vercel.
    pause
    exit /b 1
)

echo.
echo [2/2] Desplegando en Vercel (produccion)...
call vercel.cmd deploy --prod --yes
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Fallo el despliegue en Vercel. Si no has iniciado sesion ejecuta: vercel.cmd login
    pause
    exit /b 1
)

echo.
echo [OK] Publicacion en Vercel completada.
echo URL: https://punto-lavanderia-pink.vercel.app
pause
