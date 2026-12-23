import React from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallPromptProps {
  onDismiss: () => void;
}

export const PWAInstallPrompt: React.FC<PWAInstallPromptProps> = ({ onDismiss }) => {
  const { isInstallable, installPWA } = usePWAInstall();

  if (!isInstallable) return null;

  const handleInstall = () => {
    installPWA();
    onDismiss();
  };

  return (
    <div className="mb-3 p-3 bg-pos-highlight/20 border border-pos-highlight/50 rounded-lg">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Download className="h-4 w-4 text-primary" />
            <h4 className="text-sm font-semibold text-foreground">Instalar Punto Lavandería</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-2">
            Instala la aplicación para un acceso más rápido y soporte sin conexión
          </p>
          <div className="flex gap-2">
            <Button
              onClick={handleInstall}
              size="sm"
              className="h-6 text-xs"
            >
              Instalar ahora
            </Button>
            <Button
              onClick={onDismiss}
              variant="ghost"
              size="sm"
              className="h-6 text-xs text-muted-foreground hover:text-foreground"
            >
              Ahora no
            </Button>
          </div>
        </div>
        <Button
          onClick={onDismiss}
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground ml-2"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
};
