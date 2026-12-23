import React, { useState } from 'react';
import { Download, Smartphone, Info, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAManualInstallProps {
  onClose?: () => void;
}

export const PWAManualInstall: React.FC<PWAManualInstallProps> = ({ onClose }) => {
  const { isInstalled, installPWA, canInstall } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(true);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);

  const handleInstallClick = async () => {
    setInstallFeedback(null);
    const triggered = await installPWA();
    if (!triggered) {
      setShowInstructions(true);
      setInstallFeedback(
        'Tu navegador aún no mostró el cuadro automático. Sigue los pasos manuales de abajo para instalarla.'
      );
    }
  };

  if (isInstalled) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <Check className="h-12 w-12 text-pos-success" />
          </div>
          <CardTitle className="text-pos-success">Aplicación ya instalada</CardTitle>
          <CardDescription>
            Punto Lavandería ya está instalado en tu dispositivo
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <Smartphone className="h-6 w-6 text-primary" />
            <CardTitle>Instalar Aplicación</CardTitle>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <CardDescription>
          Instala Punto Lavandería como aplicación para una mejor experiencia y acceso sin conexión
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Botón de instalación directa */}
        <div className="space-y-2">
          <Button
            onClick={handleInstallClick}
            className="w-full"
            size="lg"
          >
            <Download className="h-5 w-5 mr-2" />
            {canInstall ? 'Instalar Aplicación Ahora' : 'Instalar en este Dispositivo'}
          </Button>
          {installFeedback ? (
            <p className="text-xs text-pos-warning text-center">{installFeedback}</p>
          ) : (
            <p className="text-sm text-muted-foreground text-center">
              o sigue las instrucciones manuales de abajo
            </p>
          )}
        </div>

        {/* Mostrar / ocultar instrucciones manuales */}
        <Button
          variant="outline"
          onClick={() => setShowInstructions(!showInstructions)}
          className="w-full"
        >
          <Info className="h-4 w-4 mr-2" />
          {showInstructions ? 'Ocultar instrucciones manuales' : 'Ver instrucciones manuales'}
        </Button>

        {/* Instrucciones de instalación manual */}
        {showInstructions && (
          <div className="space-y-4 p-4 bg-muted/60 border border-border rounded-lg text-foreground">
            {isIOS && (
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center">
                  <Smartphone className="h-4 w-4 mr-1 text-primary" />
                  iPhone / iPad (Safari):
                </h4>
                <ol className="text-sm space-y-1 ml-4 text-muted-foreground">
                  <li>1. Abre esta página en Safari</li>
                  <li>2. Toca el botón <strong className="text-foreground">Compartir</strong> (cuadro con flecha hacia arriba)</li>
                  <li>3. Desliza hacia abajo y elige <strong className="text-foreground">&quot;Agregar a inicio&quot;</strong></li>
                  <li>4. Toca <strong className="text-foreground">&quot;Agregar&quot;</strong> para confirmar</li>
                </ol>
              </div>
            )}

            {isAndroid && (
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center">
                  <Smartphone className="h-4 w-4 mr-1 text-primary" />
                  Android (Chrome / Edge):
                </h4>
                <ol className="text-sm space-y-1 ml-4 text-muted-foreground">
                  <li>1. Abre en Chrome o un navegador compatible con PWA</li>
                  <li>2. Toca el menú <strong className="text-foreground">⋮</strong> (tres puntos arriba a la derecha)</li>
                  <li>3. Elige <strong className="text-foreground">&quot;Instalar aplicación&quot;</strong> o <strong className="text-foreground">&quot;Agregar a pantalla de inicio&quot;</strong></li>
                  <li>4. Toca <strong className="text-foreground">&quot;Instalar&quot;</strong> o <strong className="text-foreground">&quot;Agregar&quot;</strong></li>
                </ol>
              </div>
            )}

            {!isIOS && !isAndroid && (
              <div>
                <h4 className="font-semibold text-sm mb-2 flex items-center">
                  <Download className="h-4 w-4 mr-1 text-primary" />
                  Computadora (Chrome / Edge):
                </h4>
                <ol className="text-sm space-y-1 ml-4 text-muted-foreground">
                  <li>1. Abre esta página en Chrome o Microsoft Edge</li>
                  <li>2. Busca el ícono <strong className="text-foreground">Instalar</strong> en la barra de direcciones</li>
                  <li>3. O abre el menú ⋮ → <strong className="text-foreground">&quot;Instalar Punto Lavandería&quot;</strong></li>
                  <li>4. Haz clic en <strong className="text-foreground">&quot;Instalar&quot;</strong> para confirmar</li>
                </ol>
              </div>
            )}

            <div className="border-t border-border pt-3">
              <h4 className="font-semibold text-sm mb-2">Ventajas de instalar la App:</h4>
              <ul className="text-sm space-y-1 ml-4 text-muted-foreground">
                <li>• Acceso rápido desde tu pantalla de inicio</li>
                <li>• Funciona incluso con conexión limitada</li>
                <li>• Experiencia fluida como aplicación nativa</li>
                <li>• Ocupa muy poco espacio en tu dispositivo</li>
              </ul>
            </div>
          </div>
        )}

        {/* Aviso de compatibilidad */}
        <div className="text-xs text-muted-foreground bg-pos-warning/10 border border-pos-warning/30 p-3 rounded">
          <strong className="text-foreground">Nota:</strong> La instalación automática está disponible en Chrome, Edge y otros navegadores modernos bajo HTTPS. En Safari (iOS), usa las instrucciones manuales de arriba.
        </div>
      </CardContent>
    </Card>
  );
};
