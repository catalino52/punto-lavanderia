import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { authService } from '@/services/authService';
import { useStore } from '@/contexts/StoreContext';
import { Store, Save } from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface StoreDetailsForm {
  name: string;
  address: string;
  phone: string;
}

/**
 * Permite al propietario editar el nombre, dirección y teléfono de la sucursal actual.
 */
export const StoreDetailsCard: React.FC = () => {
  const { currentStore, isOwner, refreshStores } = useStore();
  const [form, setForm] = useState<StoreDetailsForm>({ name: '', address: '', phone: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (currentStore) {
      setForm({
        name: currentStore.store_name || '',
        address: currentStore.store_address || '',
        phone: currentStore.store_phone || '',
      });
    }
  }, [currentStore?.store_id, currentStore?.store_name, currentStore?.store_address, currentStore?.store_phone]);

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
          <p className="text-muted-foreground">Solo el propietario puede modificar los detalles de la sucursal</p>
        </CardContent>
      </Card>
    );
  }

  const isDirty =
    form.name.trim() !== (currentStore.store_name || '') ||
    form.address.trim() !== (currentStore.store_address || '') ||
    form.phone.trim() !== (currentStore.store_phone || '');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStore.store_id || !isOwner) return;

    if (!form.name.trim()) {
      toast({
        title: 'Error',
        description: 'El nombre de la sucursal es obligatorio',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      await authService.updateStore(currentStore.store_id, {
        name: form.name.trim(),
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
      });

      await refreshStores();
      toast({
        title: 'Guardado',
        description: 'Detalles de la sucursal actualizados correctamente',
      });
    } catch (error) {
      console.error('Error updating store details:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron guardar los detalles de la sucursal',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="rounded-2xl border-border/80 bg-card shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground">
          <Store className="h-5 w-5 text-primary flex-shrink-0" />
          Detalles de la Sucursal
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="store-name">Nombre de la Sucursal</Label>
            <Input
              id="store-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ingresa el nombre de la sucursal"
              required
              className="rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="store-address">Dirección</Label>
            <Input
              id="store-address"
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Ingresa la dirección de la sucursal"
              className="rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="store-phone">Teléfono</Label>
            <Input
              id="store-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Ej.: 809-555-0100"
              className="rounded-xl"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={saving || !isDirty}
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
                  Guardar Cambios
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
