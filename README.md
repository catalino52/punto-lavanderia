# Punto Lavandería

Sistema de punto de venta (POS) y gestión para lavanderías, construido con React, TypeScript, Vite y Tailwind CSS.

## Funciones principales

- Página principal moderna con calculadora interactiva de pedidos por peso y estado del servicio.
- Modo oscuro y modo claro global con botón persistente (`Claro` / `Oscuro`).
- Módulos de inicio, nuevo pedido (POS), historial de pedidos, clientes, gastos, servicios, sucursales, difusión por WhatsApp y reporte de ingresos.
- Instalable como Aplicación Web Progresiva (PWA) en Android, iOS, Windows y Mac.
- Soporte para modo demostración sin backend mientras se conecta una base de datos real.

## Desarrollo local

```bash
npm install
npm run dev
```

Compilación de producción:

```bash
npm run build
```

## Variables de entorno

Copia `.env.example` a `.env` y completa tus propias credenciales cuando conectes un backend:

- `VITE_SITE_URL`: URL pública del sitio (opcional).
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`: si usas un proyecto propio de Supabase.
- `VITE_API_URL`: si conectas una API propia en AWS (por ejemplo API Gateway/Lambda o EC2/Lightsail + PostgreSQL).

> Nunca subas archivos `.env` ni claves privadas al repositorio.

## Despliegue en AWS Amplify

El proyecto incluye `amplify.yml` configurado para compilar con `npm run build` y publicar la carpeta `dist/`.

1. En **AWS Amplify**, selecciona **Create new app → GitHub**.
2. Elige el repositorio `catalino52/punto-lavanderia` y la rama `main`.
3. Pulsa **Next → Save and deploy**.
4. En **Hosting → Rewrites and redirects**, agrega una regla `200 (Rewrite)` hacia `/index.html` para las rutas de la SPA (`/login`, `/home`, `/pos`, etc.):
   - Source: `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>`
   - Target: `/index.html`
   - Type: `200 (Rewrite)`
