@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - PUBLICAR / INSTALAR APK
echo ==================================================
echo.

if not exist "Punto Lavanderia.apk" (
    echo [AVISO] No se encontro "Punto Lavanderia.apk" en la raiz.
    echo Primero ejecuta compilar-apk.bat.
    pause
    exit /b 1
)

echo Archivo encontrado: Punto Lavanderia.apk
echo.
echo Elige que quieres hacer con el APK:
echo   [1] Instalar en telefono o emulador conectado (ADB)
echo   [2] Abrir carpeta del APK para compartir (WhatsApp / Drive / Web)
echo   [3] Publicar como Release en GitHub (requiere gh CLI)
echo   [4] Cancelar
echo.
set /p OPC="Opcion (1-4): "

if "%OPC%"=="4" exit /b 0
if "%OPC%"=="1" goto adb
if "%OPC%"=="2" goto explorer
if "%OPC%"=="3" goto ghrelease
exit /b 0

:adb
echo.
echo Dispositivos conectados:
adb devices
echo.
echo Instalando Punto Lavanderia.apk...
adb install -r "Punto Lavanderia.apk"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] No se pudo instalar. Conecta el telefono con depuracion USB o abre el emulador.
    pause
    exit /b 1
)
echo.
echo [OK] APK instalado correctamente en el dispositivo.
pause
exit /b 0

:explorer
echo.
echo Abriendo carpeta del proyecto...
explorer.exe /select,"%CD%\Punto Lavanderia.apk"
exit /b 0

:ghrelease
echo.
where gh >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] GitHub CLI (gh) no esta instalado.
    echo Puedes subir el APK manualmente en GitHub Releases o instalar gh.
    pause
    exit /b 1
)
set /p TAG="Escribe la version (ejemplo v1.0.0): "
if "%TAG%"=="" (
    echo [ERROR] Debes indicar una version.
    pause
    exit /b 1
)
gh release create "%TAG%" "Punto Lavanderia.apk" --title "Punto Lavanderia %TAG%" --notes "Actualizacion APK Punto Lavanderia %TAG%"
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] No se pudo crear el Release en GitHub. Verifica sesion con: gh auth status
    pause
    exit /b 1
)
echo.
echo [OK] APK publicado en GitHub Releases (%TAG%).
pause
