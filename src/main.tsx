import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <Analytics />
    <SpeedInsights />
  </React.StrictMode>,
);

// Native-only startup: let content sit under the status bar (safe-area insets in the
// CSS make room for it) with dark icons for this app's light theme. The native splash
// screen is hidden from inside <App> instead, after its first commit - hiding it here
// would race root.render(), which doesn't paint synchronously.
if (Capacitor.isNativePlatform()) {
  StatusBar.setOverlaysWebView({ overlay: true }).catch((error) => {
    console.error('Failed to set status bar overlay mode:', error);
  });
  StatusBar.setStyle({ style: Style.Light }).catch((error) => {
    console.error('Failed to set status bar style:', error);
  });
}

// Registrar Service Worker únicamente en producción.
// En desarrollo se desregistra y limpia la caché para evitar pantallas en blanco con módulos obsoletos de Vite.
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      })
        .then((registration) => {
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  // Nueva versión disponible
                }
              });
            }
          });
        })
        .catch((registrationError) => {
          console.error('SW registration failed:', registrationError);
        });
    });
  } else {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    });
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
    }
  }
}
