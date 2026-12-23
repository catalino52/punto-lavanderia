import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { supabase, isBackendConfigured } from '@/integrations/supabase/client';
import { useStore } from '@/contexts/StoreContext';
import { authService } from '@/services/authService';
import { QrCode, Settings, Save, Star, WifiOff } from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface StoreSettings {
  enable_qr: boolean;
  enable_points: boolean;
  enable_offline_mode: boolean;
}

const getLocalSettingsKey = (storeId: string) => `pl_store_settings_${storeId}`;

export const StoreSettingsCard: React.FC = () => {
  const { currentStore, isOwner } = useStore();
  const [settings, setSettings] = useState<StoreSettings>({
    enable_qr: false,
    enable_points: false,
    enable_offline_mode: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (currentStore?.store_id) {
      fetchStoreSettings();
    }
  }, [currentStore?.store_id]);

  const fetchStoreSettings = async () => {
    if (!currentStore?.store_id) return;

    if (!isBackendConfigured) {
      try {
        const raw = localStorage.getItem(getLocalSettingsKey(currentStore.store_id));
        if (raw) {
          setSettings(JSON.parse(raw));
        } else {
          setSettings({ enable_qr: false, enable_points: true, enable_offline_mode: true });
        }
      } catch {
        setSettings({ enable_qr: false, enable_points: true, enable_offline_mode: true });
      }
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('stores')
        .select('enable_qr, enable_points, enable_offline_mode')
        .eq('id', currentStore.store_id)
        .single();

      if (error) {
        console.error('Error fetching store settings:', error);
        toast({
          title: 'Error',
          description: 'No se pudo cargar la configuración de la sucursal',
          variant: 'destructive',
        });
        return;
      }

      if (data) {
        setSettings({
          enable_qr: data.enable_qr || false,
          enable_points: data.enable_points || false,
          enable_offline_mode: data.enable_offline_mode || false,
        });
      }
    } catch (error) {
      console.error('Error fetching store settings:', error);
      toast({
        title: 'Error',
        description: 'No se pudo cargar la configuración de la sucursal',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!currentStore?.store_id || !isOwner) return;

    try {
      setSaving(true);
      if (!isBackendConfigured) {
        localStorage.setItem(getLocalSettingsKey(currentStore.store_id), JSON.stringify(settings));
        toast({
          title: 'Configuración guardada',
          description: 'Los ajustes de la sucursal se actualizaron localmente',
        });
        return;
      }

      await authService.setStoreFeatureFlags(currentStore.store_id, {
        enableQr: settings.enable_qr,
        enablePoints: settings.enable_points,
        enableOfflineMode: settings.enable_offline_mode,
      });

      toast({
        title: 'Configuración guardada',
        description: 'Los ajustes de la sucursal se actualizaron correctamente',
      });
    } catch (error) {
      console.error('Error saving store settings:', error);
      toast({
        title: 'Error',
        description: 'No se pudo guardar la configuración de la sucursal',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!currentStore) {
    return (
      <Card className="rounded-2xl border-border/80">
        <CardContent className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">No hay ninguna sucursal seleccionada</p>
        </CardContent>
      </Card>
    );
  }

  if (!isOwner) {
    return (
      <Card className="rounded-2xl border-border/80">
        <CardContent className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">Solo el propietario puede modificar la configuración</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border-border/80 bg-card shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground">
          <Settings className="h-5 w-5 text-primary" />
          Configuración de la Sucursal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="md" variant="primary" />
          </div>
        ) : (
          <>
            {/* Código QR */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <QrCode className="h-5 w-5 text-primary" />
                <Label htmlFor="enable-qr" className="text-base font-semibold text-foreground">
                  Código QR en Recibos
                </Label>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-border rounded-xl bg-background/50">
                <div className="space-y-1 flex-1">
                  <Label htmlFor="enable-qr" className="font-medium text-foreground">
                    Mostrar código QR en el recibo
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Muestra un código QR de pago digital en los recibos de tus clientes
                  </p>
                </div>
                <Switch
                  id="enable-qr"
                  checked={settings.enable_qr}
                  onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, enable_qr: checked }))}
                  disabled={saving}
                />
              </div>

              {settings.enable_qr && (
                <div className="p-4 bg-primary/10 border border-primary/25 rounded-xl">
                  <div className="flex items-start gap-3">
                    <QrCode className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">Configuración del código QR</p>
                      <p className="text-sm text-muted-foreground">
                        Sube la imagen de tu código QR de pago como <code>/qrcode.png</code> en la carpeta pública.
                        Se mostrará automáticamente en los recibos digitales.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Puntos de Fidelidad */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 text-amber-500" />
                <Label htmlFor="enable-points" className="text-base font-semibold text-foreground">
                  Sistema de Puntos de Fidelidad
                </Label>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-border rounded-xl bg-background/50">
                <div className="space-y-1 flex-1">
                  <Label htmlFor="enable-points" className="font-medium text-foreground">
                    Activar recompensas por puntos
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Otorga puntos a los clientes por cada pedido pagado (1 punto por kg o unidad)
                  </p>
                </div>
                <Switch
                  id="enable-points"
                  checked={settings.enable_points}
                  onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, enable_points: checked }))}
                  disabled={saving}
                />
              </div>

              {settings.enable_points && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/25 rounded-xl">
                  <div className="flex items-start gap-3">
                    <Star className="h-5 w-5 text-amber-500 mt-0.5 fill-amber-500 flex-shrink-0" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">Sistema de puntos activo</p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• 1 punto por kilogramo en servicios por peso</li>
                        <li>• 1 punto por unidad en servicios por pieza</li>
                        <li>• Los puntos se acreditan al completar el pago</li>
                        <li>• El saldo aparece en el recibo y en el perfil del cliente</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modo Sin Conexión */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <WifiOff className="h-5 w-5 text-muted-foreground" />
                <Label htmlFor="enable-offline-mode" className="text-base font-semibold text-foreground">
                  Modo Sin Conexión (Offline)
                </Label>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-border rounded-xl bg-background/50">
                <div className="space-y-1 flex-1">
                  <Label htmlFor="enable-offline-mode" className="font-medium text-foreground">
                    Permitir crear pedidos sin internet
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    El personal puede registrar pedidos cuando falla la conexión; se sincronizan al regresar internet
                  </p>
                </div>
                <Switch
                  id="enable-offline-mode"
                  checked={settings.enable_offline_mode}
                  onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, enable_offline_mode: checked }))}
                  disabled={saving}
                />
              </div>

              {settings.enable_offline_mode && (
                <div className="p-4 bg-muted border border-border rounded-xl">
                  <div className="flex items-start gap-3">
                    <WifiOff className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">Modo sin conexión activo</p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Aplica para creación de nuevos pedidos en el dispositivo</li>
                        <li>• Los precios offline siguen la última sincronización disponible</li>
                        <li>• Se recomienda sincronizar apenas vuelva la señal</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Guardar */}
            <div className="flex justify-end pt-4 border-t border-border">
              <Button
                onClick={saveSettings}
                disabled={saving}
                className="flex items-center gap-2 w-full sm:w-auto rounded-full px-6"
              >
                {saving ? (
                  <>
                    <LoadingSpinner size="sm" variant="white" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Guardar Configuración
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
