@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ==================================================
echo   PUNTO LAVANDERIA - COMPILAR APK (Android)
echo ==================================================
echo.

if not defined ANDROID_HOME (
    if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
)
if not defined ANDROID_SDK_ROOT (
    if defined ANDROID_HOME set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
)

echo [1/4] Compilando web (dist/) antes de empaquetar APK...
call npm.cmd exec tsc -- --noEmit
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Hay errores de TypeScript. Corrige antes de compilar el APK.
    pause
    exit /b 1
)

call npm.cmd run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la compilacion web.
    pause
    exit /b 1
)

echo.
if not exist "android" (
    echo [2/4] Carpeta android no existe. Creando proyecto Android con Capacitor...
    call npx.cmd cap add android
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] No se pudo crear la carpeta android.
        pause
        exit /b 1
    )
) else (
    echo [2/4] Carpeta android encontrada.
)

echo.
echo [3/4] Sincronizando web y plugins con Android (cap sync)...
call npx.cmd cap sync android
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la sincronizacion con Capacitor.
    pause
    exit /b 1
)

echo.
echo [4/4] Compilando APK debug con Gradle...
cd android
call gradlew.bat assembleDebug
if %ERRORLEVEL% NEQ 0 (
    cd ..
    echo.
    echo [ERROR] Fallo la compilacion del APK.
    echo Revisa que Java JDK y Android SDK esten configurados.
    pause
    exit /b 1
)
cd ..

if exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "Punto Lavanderia.apk" >nul
)

echo.
echo ==================================================
echo   [OK] APK COMPILADO CORRECTAMENTE
echo   Archivo listo: Punto Lavanderia.apk
echo   Original: android\app\build\outputs\apk\debug\app-debug.apk
echo ==================================================
pause
