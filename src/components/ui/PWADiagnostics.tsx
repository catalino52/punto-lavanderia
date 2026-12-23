import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface PWADiagnosticsProps {
  onClose?: () => void;
}

export const PWADiagnostics: React.FC<PWADiagnosticsProps> = ({ onClose }) => {
  const [diagnostics, setDiagnostics] = useState<any>({});
  const [swStatus, setSwStatus] = useState<string>('checking');

  useEffect(() => {
    runDiagnostics();
  }, []);

  const runDiagnostics = async () => {
    const results: any = {};

    // Check HTTPS
    results.https = location.protocol === 'https:' || location.hostname === 'localhost';

    // Check Service Worker support
    results.swSupport = 'serviceWorker' in navigator;

    // Check Service Worker registration
    if (results.swSupport) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        results.swRegistered = !!registration;
        results.swActive = !!registration?.active;
        setSwStatus(registration?.active ? 'active' : 'inactive');
      } catch (error) {
        results.swRegistered = false;
        results.swActive = false;
        setSwStatus('error');
      }
    }

    // Check manifest
    try {
      const manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement;
      results.manifestLinked = !!manifestLink;
      
      if (manifestLink) {
        const response = await fetch(manifestLink.href);
        const manifest = await response.json();
        results.manifestValid = !!(manifest.name && manifest.start_url && manifest.icons);
        results.manifestData = manifest;
      }
    } catch (error) {
      results.manifestValid = false;
    }

    // Check Install Prompt
    results.installPromptSupported = 'BeforeInstallPromptEvent' in window;

    // Check if already installed
    results.isInstalled = window.matchMedia('(display-mode: standalone)').matches ||
                         (window.navigator as any).standalone === true;

    // Browser info
    results.browser = {
      userAgent: navigator.userAgent,
      isChrome: /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor || ''),
      isSafari: /^((?!chrome|android).)*safari/i.test(navigator.userAgent),
      isFirefox: /Firefox/.test(navigator.userAgent),
      isEdge: /Edge/.test(navigator.userAgent),
      isMobile: /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    };

    setDiagnostics(results);
  };

  const StatusIcon = ({ status }: { status: boolean | undefined }) => {
    if (status === true) return <CheckCircle className="h-5 w-5 text-pos-success" />;
    if (status === false) return <XCircle className="h-5 w-5 text-destructive" />;
    return <AlertTriangle className="h-5 w-5 text-pos-warning" />;
  };

  const forceServiceWorkerUpdate = async () => {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.update();
          window.location.reload();
        }
      } catch (error) {
        console.error('Failed to update service worker:', error);
      }
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Info className="h-5 w-5 text-primary" />
          Diagnóstico PWA
        </CardTitle>
        <CardDescription>
          Estado y solución de problemas para la aplicación web instalable (PWA)
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Requisitos PWA */}
        <div>
          <h4 className="font-semibold mb-3 text-foreground">Requisitos PWA:</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.https} />
              <span>HTTPS o localhost</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.swSupport} />
              <span>Soporte de Service Worker</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.swRegistered} />
              <span>Service Worker registrado</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.swActive} />
              <span>Service Worker activo</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.manifestLinked} />
              <span>Manifiesto web enlazado</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.manifestValid} />
              <span>Manifiesto web válido</span>
            </div>
          </div>
        </div>

        {/* Estado de instalación */}
        <div>
          <h4 className="font-semibold mb-3 text-foreground">Estado de instalación:</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.installPromptSupported} />
              <span>Aviso de instalación compatible</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusIcon status={diagnostics.isInstalled} />
              <span>Aplicación ya instalada</span>
            </div>
          </div>
        </div>

        {/* Información del navegador */}
        {diagnostics.browser && (
          <div>
            <h4 className="font-semibold mb-3 text-foreground">Información del navegador:</h4>
            <div className="text-sm space-y-1 bg-muted/60 border border-border p-3 rounded">
              <p><strong>Chrome:</strong> {diagnostics.browser.isChrome ? 'Sí' : 'No'}</p>
              <p><strong>Safari:</strong> {diagnostics.browser.isSafari ? 'Sí' : 'No'}</p>
              <p><strong>Firefox:</strong> {diagnostics.browser.isFirefox ? 'Sí' : 'No'}</p>
              <p><strong>Edge:</strong> {diagnostics.browser.isEdge ? 'Sí' : 'No'}</p>
              <p><strong>Móvil:</strong> {diagnostics.browser.isMobile ? 'Sí' : 'No'}</p>
            </div>
          </div>
        )}

        {/* Acciones de solución */}
        <div>
          <h4 className="font-semibold mb-3 text-foreground">Acciones rápidas:</h4>
          <div className="space-y-2">
            <Button
              onClick={forceServiceWorkerUpdate}
              variant="outline"
              className="w-full"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualizar Service Worker
            </Button>
            
            <Button
              onClick={() => window.location.reload()}
              variant="outline"
              className="w-full"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Recargar página
            </Button>
          </div>
        </div>

        {/* Soluciones comunes */}
        <div>
          <h4 className="font-semibold mb-3 text-foreground">Soluciones comunes:</h4>
          <div className="text-sm space-y-2 bg-pos-highlight/20 border border-pos-highlight/40 p-3 rounded">
            <p><strong className="text-foreground">Si no aparece el botón automático de instalar:</strong></p>
            <ul className="ml-4 space-y-1 text-muted-foreground">
              <li>• Asegúrate de entrar por HTTPS o localhost</li>
              <li>• Usa Chrome o Edge para mejor compatibilidad</li>
              <li>• Borra la caché del navegador y recarga la página</li>
              <li>• Espera unos segundos después de cargar la página</li>
            </ul>
            
            <p className="mt-3"><strong className="text-foreground">Safari en iOS (iPhone / iPad):</strong></p>
            <ul className="ml-4 space-y-1 text-muted-foreground">
              <li>• Toca el botón Compartir → &quot;Agregar a inicio&quot;</li>
              <li>• La instalación automática no es compatible con Safari</li>
            </ul>
          </div>
        </div>

        {/* Botón cerrar */}
        {onClose && (
          <Button onClick={onClose} className="w-full">
            Cerrar diagnóstico
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
