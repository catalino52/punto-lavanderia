import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Smartphone, Settings, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PWAManualInstall } from '@/components/ui/PWAManualInstall';
import { PWADiagnostics } from '@/components/ui/PWADiagnostics';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useAuth } from '@/contexts/AuthContext';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface PWAManagementPageProps {
  onBack?: () => void;
}

export const PWAManagementPage: React.FC<PWAManagementPageProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState('install');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isInstalled } = usePWAInstall();

  // Si la app ya está instalada (PWA o APK), ocultar esta pantalla y volver al sistema.
  useEffect(() => {
    if (isInstalled) {
      navigate(user ? '/home' : '/', { replace: true });
    }
  }, [isInstalled, navigate, user]);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(user ? '/home' : '/');
    }
  };

  usePageMeta({
    title: 'Cómo instalar Punto Lavandería - Android, iOS, Escritorio',
    description:
      'Guía para instalar Punto Lavandería como aplicación (PWA) en Android, iOS, Windows y Mac. Acceso sin conexión y experiencia tipo app nativa.',
    path: '/install',
  });

  return (
    <div className="min-h-screen bg-background text-foreground p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <Button variant="outline" onClick={handleBack} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Volver
            </Button>
            <ThemeToggle showLabel />
          </div>
          
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Smartphone className="h-12 w-12 text-blue-500" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Instalar Punto Lavandería
            </h1>
            <p className="text-muted-foreground">
              Instala la aplicación para una mejor experiencia y acceso sin conexión
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="install" className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Instalar App
            </TabsTrigger>
            <TabsTrigger value="diagnostics" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Diagnóstico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="install" className="mt-6">
            <PWAManualInstall />
          </TabsContent>

          <TabsContent value="diagnostics" className="mt-6">
            <PWADiagnostics />
          </TabsContent>
        </Tabs>

        {/* Info Section */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Si tienes problemas, contacta a soporte o usa la pestaña Diagnóstico
            para revisar el estado de la PWA.
          </p>
        </div>
      </div>
    </div>
  );
};
