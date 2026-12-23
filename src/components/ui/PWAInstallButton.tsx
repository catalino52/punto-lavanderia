import React from 'react';
import { Download, Smartphone, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'default' | 'lg';
  className?: string;
  showText?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'outline',
  size = 'sm',
  className = '',
  showText = true
}) => {
  const { isInstallable, isInstalled, installPWA, canInstall } = usePWAInstall();

  // Don't show button if not installable or already installed
  if (!canInstall && !isInstalled) return null;

  if (isInstalled) {
    return (
      <div className={`flex items-center gap-2 text-pos-success text-sm ${className}`}>
        <Check className="h-4 w-4" />
        {showText && <span>App Instalada</span>}
      </div>
    );
  }

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <Button
      onClick={installPWA}
      variant={variant}
      size={size}
      className={`flex items-center gap-2 bg-primary/10 border-primary/30 text-primary hover:bg-primary/20 ${className}`}
      title={isIOS ? 'Añadir a la pantalla de inicio' : 'Instalar App'}
    >
      {isIOS ? <Smartphone className="h-4 w-4" /> : <Download className="h-4 w-4" />}
      {showText && (
        <span className="hidden sm:inline">
          {isIOS ? 'Añadir al inicio' : 'Instalar App'}
        </span>
      )}
    </Button>
  );
};
