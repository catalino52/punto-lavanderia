import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MessageCircle, CheckCircle2, XCircle, RefreshCw, QrCode, KeyRound, AlertTriangle } from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { toast } from '@/hooks/use-toast';
import { useStore } from '@/contexts/StoreContext';
import { authService } from '@/services/authService';
import { useWhatsAppSenderRegistration } from '@/hooks/useWhatsAppSenderRegistration';

// Re-verify an already-linked sender at most this often on mount, so
// reopening Store Settings repeatedly doesn't spam WhatsPoints.
const VERIFY_STALE_MS = 5 * 60 * 1000;

export const WhatsAppSenderCard: React.FC = () => {
  const { currentStore, isOwner, refreshStores } = useStore();
  const storeId = currentStore?.store_id ?? '';

  const {
    phase,
    qrCode,
    pairingCode,
    error,
    verifying,
    startQR,
    startCode,
    verifySender,
    reset,
  } = useWhatsAppSenderRegistration(storeId);

  const [phoneInput, setPhoneInput] = useState(currentStore?.store_phone ?? '');
  const [method, setMethod] = useState<'code' | 'qr'>('code');
  const [togglingUseStoreNumber, setTogglingUseStoreNumber] = useState(false);
  const [editingSender, setEditingSender] = useState(false);
  const autoVerifiedRef = useRef(false);

  const waUseStoreNumber = !!currentStore?.wa_use_store_number;
  const waSenderId = currentStore?.wa_sender_id ?? null;
  const waLastVerified = currentStore?.wa_sender_last_verified ?? null;

  // Re-verify a linked sender once per mount if it's stale (or has never
  // been verified) - a sender can silently die (device unlinked in
  // WhatsApp) with nothing else in this app noticing.
  useEffect(() => {
    if (!waUseStoreNumber || !waSenderId || autoVerifiedRef.current) return;

    const isStale =
      !waLastVerified || Date.now() - new Date(waLastVerified).getTime() > VERIFY_STALE_MS;
    if (!isStale) return;

    autoVerifiedRef.current = true;
    verifySender(waSenderId).then(() => refreshStores());
    // Only re-run if the store or sender identity actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, waSenderId]);

  useEffect(() => {
    if (phase === 'connected' || phase === 'linked') {
      setEditingSender(false);
      refreshStores();
      toast({
        title: 'Número registrado',
        description: 'Las notificaciones de WhatsApp se enviarán desde este número.',
      });
    }
    if (phase === 'failed' && error) {
      toast({ title: 'Registro fallido', description: error, variant: 'destructive' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const handleStartChangeNumber = () => {
    if (verifying) return;
    reset();
    setPhoneInput(waSenderId ?? currentStore?.store_phone ?? '');
    setMethod('code');
    setEditingSender(true);
  };

  const handleCancelChangeNumber = () => {
    reset();
    setEditingSender(false);
  };

  const handleToggleUseStoreNumber = async (checked: boolean) => {
    if (!storeId) return;
    setTogglingUseStoreNumber(true);
    try {
      await authService.setStoreWaUseStoreNumber(storeId, checked);
      await refreshStores();
    } catch (err) {
      toast({
        title: 'No se pudo guardar',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    } finally {
      setTogglingUseStoreNumber(false);
    }
  };

  const handleRegister = () => {
    if (!phoneInput.trim()) {
      toast({
        title: 'Número requerido',
        description: 'Ingresa el número de WhatsApp que deseas registrar.',
        variant: 'destructive',
      });
      return;
    }
    if (method === 'qr') {
      startQR(phoneInput);
    } else {
      startCode(phoneInput);
    }
  };

  const handleVerifyNow = async () => {
    if (!waSenderId) return;
    const result = await verifySender(waSenderId);
    await refreshStores();
    if (result.registered) {
      toast({ title: 'Verificado', description: 'El número sigue activo.' });
    } else {
      toast({
        title: 'Tidak Terdaftar',
        description: 'El número ya no está activo. Regístralo nuevamente.',
        variant: 'destructive',
      });
    }
  };

  if (!currentStore) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">No hay ninguna sucursal seleccionada</p>
        </CardContent>
      </Card>
    );
  }

  if (!isOwner) {
    return null;
  }

  const isBusy = phase === 'checking' || togglingUseStoreNumber;

  return (
    <Card className="rounded-2xl border-border/80 bg-card shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground">
          <MessageCircle className="h-5 w-5 text-primary" />
          Número de WhatsApp de la Sucursal
        </CardTitle>
        <CardDescription>
          Envía notificaciones de WhatsApp a tus clientes usando el número propio de tu sucursal.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-border rounded-xl bg-background/50">
          <div className="space-y-1 flex-1">
            <Label htmlFor="wa-use-store-number" className="font-medium text-foreground">
              Usar número propio de la sucursal
            </Label>
            <p className="text-sm text-muted-foreground">
              Si está desactivado, se utilizará el número predeterminado del sistema.
            </p>
          </div>
          <Switch
            id="wa-use-store-number"
            checked={waUseStoreNumber}
            onCheckedChange={handleToggleUseStoreNumber}
            disabled={togglingUseStoreNumber}
            className="self-start sm:self-center"
          />
        </div>

        {waUseStoreNumber && waSenderId && !editingSender && (
          <div className="space-y-3 p-4 border rounded-lg">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span className="font-medium">Terdaftar</span>
                <Badge variant="outline">{waSenderId}</Badge>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleVerifyNow} disabled={verifying}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${verifying ? 'animate-spin' : ''}`} />
                  Verifikasi Sekarang
                </Button>
                <Button variant="outline" size="sm" onClick={handleStartChangeNumber} disabled={verifying}>
                  Cambiar número
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {waLastVerified
                ? `Terakhir diverifikasi: ${new Date(waLastVerified).toLocaleString('es-DO')}`
                : 'Belum pernah diverifikasi'}
            </p>
          </div>
        )}

        {waUseStoreNumber && !waSenderId && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              El número de tu sucursal aún no está registrado. Regístralo abajo para que tus
              clientes reciban mensajes desde el número de tu negocio.
            </AlertDescription>
          </Alert>
        )}

        {waUseStoreNumber && (!waSenderId || phase !== 'idle' || editingSender) && phase !== 'connected' && phase !== 'linked' && (
          <div className="space-y-4 p-4 border rounded-lg">
            <div className="space-y-2">
              <Label htmlFor="wa-sender-phone">Número de WhatsApp</Label>
              <Input
                id="wa-sender-phone"
                placeholder="081234567890"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                disabled={isBusy || phase === 'awaiting_qr' || phase === 'awaiting_code'}
              />
            </div>

            {phase === 'idle' && (
              <div className="flex gap-2">
                <Button
                  variant={method === 'code' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMethod('code')}
                >
                  <KeyRound className="h-4 w-4 mr-2" />
                  Kode Pairing
                </Button>
                <Button
                  variant={method === 'qr' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMethod('qr')}
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  Kode QR
                </Button>
              </div>
            )}

            {phase === 'idle' && (
              <div className="flex gap-2">
                <Button onClick={handleRegister} className="w-full sm:w-auto">
                  Registrar este número
                </Button>
                {editingSender && waSenderId && (
                  <Button variant="ghost" onClick={handleCancelChangeNumber}>
                    Batal
                  </Button>
                )}
              </div>
            )}

            {phase === 'checking' && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoadingSpinner size="sm" variant="primary" />
                Verificando estado del número...
              </div>
            )}

            {phase === 'awaiting_code' && pairingCode && (
              <div className="space-y-2 text-center">
                <p className="text-sm text-muted-foreground">
                  Buka WhatsApp di ponsel dengan nomor ini &gt; Perangkat Tertaut &gt; Tautkan
                  Perangkat &gt; Tautkan dengan nomor telepon, lalu masukkan kode berikut:
                </p>
                <p className="text-2xl font-mono font-bold tracking-widest">{pairingCode}</p>
                <Button variant="ghost" size="sm" onClick={handleCancelChangeNumber}>
                  Batalkan
                </Button>
              </div>
            )}

            {phase === 'awaiting_qr' && qrCode && (
              <div className="space-y-2 text-center">
                <p className="text-sm text-muted-foreground">
                  Buka WhatsApp di ponsel dengan nomor ini &gt; Perangkat Tertaut &gt; Tautkan
                  Perangkat, lalu pindai kode QR berikut:
                </p>
                <img
                  src={`data:image/png;base64,${qrCode}`}
                  alt="QR Code pendaftaran WhatsApp"
                  className="mx-auto w-48 h-48"
                />
                <Button variant="ghost" size="sm" onClick={handleCancelChangeNumber}>
                  Batalkan
                </Button>
              </div>
            )}

            {phase === 'failed' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <XCircle className="h-4 w-4" />
                  {error || 'El registro falló. Inténtalo nuevamente.'}
                </div>
                <Button variant="outline" size="sm" onClick={reset}>
                  Coba Lagi
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
