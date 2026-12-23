# Carpeta `ccompilacion` — Scripts de Compilación y Publicación

Esta carpeta contiene scripts listos para ejecutar con doble clic en Windows para **compilar y publicar la Web y el APK** de **Punto Lavandería**.

## Scripts principales

| Archivo | ¿Qué hace? |
|---|---|
| `compilar-web.bat` | Verifica TypeScript, compila la web (`dist/`) y crea `punto-lavanderia-dist.zip` (listo para AWS Amplify o cualquier hosting). |
| `publicar-web.bat` | Compila la web y te deja elegir si publicar en **Vercel**, subir a **GitHub**, o ambos. |
| `compilar-apk.bat` | Compila la web, crea la carpeta `android/` si aún no existe (Capacitor), sincroniza plugins, compila el APK debug con Gradle y copia `Punto Lavanderia.apk` a la raíz. |
| `publicar-apk.bat` | Permite **instalar el APK por ADB**, abrir la carpeta para compartirlo o **publicarlo en GitHub Releases**. |

## Utilidades adicionales

| Archivo | ¿Qué hace? |
|---|---|
| `1-instalar-dependencias.bat` | Instala las librerías del proyecto (`npm install`). |
| `2-probar-local.bat` | Inicia el servidor local de pruebas. |
| `3-compilar.bat` | Compilación web + zip (igual que `compilar-web.bat`). |
| `4-publicar-github.bat` | Guarda commit y sube cambios a GitHub (`main`). |
| `5-publicar-vercel.bat` | Compila y publica directamente en Vercel producción. |
| `6-todo-compilar-y-publicar.bat` | Ejecuta todo el flujo web (compilar + zip + GitHub + Vercel). |

## Notas importantes

- **Web / AWS Amplify:** Ejecuta `compilar-web.bat` y sube `punto-lavanderia-dist.zip` en AWS Amplify (o el contenido de `dist/` a tu servidor).
- **APK Android:** `@capacitor/android` ya está instalado y configurado en `capacitor.config.ts` (`com.puntolavanderia.pos`). Al ejecutar `compilar-apk.bat` por primera vez, se creará automáticamente la carpeta `android/`.
- Todos los scripts se ejecutan desde la raíz del proyecto usando `npm.cmd`, `npx.cmd` y `vercel.cmd` para evitar bloqueos de PowerShell.
