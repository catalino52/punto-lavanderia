import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, DollarSign, Settings, AlertCircle, ChevronRight, Scale, Package, WashingMachine, Sparkles, Shirt, Zap, Droplets, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useIsMobile } from '@/hooks/use-mobile';
import { useServices, useCreateService, useUpdateService, useDeleteService, useSeedDefaultServices, isBaseService, ServiceFormData as ServiceFormType, ServiceData } from '@/hooks/useServices';
import { SectionLoading } from '@/components/ui/loading-spinner';
import { MobilePageHeader } from '@/components/layout/MobilePageHeader';
import { cn } from '@/lib/utils';

interface ServiceFormData {
  name: string;
  description: string;
  category: 'wash' | 'dry' | 'special' | 'ironing' | 'folding' | 'detergent' | 'perfume' | 'softener' | 'other_goods';
  item_type?: 'service' | 'product';
  unit_price: number;
  kilo_price: number;
  supports_unit: boolean;
  supports_kilo: boolean;
  duration_value: number;
  duration_unit: 'hours' | 'days';
}

const initialFormData: ServiceFormData = {
  name: '',
  description: '',
  category: 'wash',
  item_type: 'service',
  unit_price: 0,
  kilo_price: 0,
  supports_unit: true,
  supports_kilo: false,
  duration_value: 1,
  duration_unit: 'days',
};

const ServiceManagement = () => {
  usePageTitle('Gestión de Servicios');

  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const FormDialog = isMobile ? Drawer : Dialog;
  const FormDialogContent = isMobile ? DrawerContent : DialogContent;
  const FormDialogHeader = isMobile ? DrawerHeader : DialogHeader;
  const FormDialogTitle = isMobile ? DrawerTitle : DialogTitle;
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);
  const [formData, setFormData] = useState<ServiceFormData>(initialFormData);
  const { toast } = useToast();

  // Use hooks to fetch and manage services
  const { data: services = [], isLoading: loading, error } = useServices();
  const createServiceMutation = useCreateService();
  const updateServiceMutation = useUpdateService();
  const deleteServiceMutation = useDeleteService();
  const seedDefaultServices = useSeedDefaultServices();

  const isProcessing = createServiceMutation.isPending || updateServiceMutation.isPending || deleteServiceMutation.isPending || seedDefaultServices.isPending;

  // Seed the shared default starter services (see DEFAULT_SERVICES in useServices).
  const seedInitialServices = () => seedDefaultServices.mutate();

  const getCategoryColor = (category: string) => {
    switch (category) {
      // Service categories
      case 'wash': return 'bg-blue-100 text-blue-800';
      case 'dry': return 'bg-green-100 text-green-800';
      case 'special': return 'bg-purple-100 text-purple-800';
      case 'ironing': return 'bg-orange-100 text-orange-800';
      case 'folding': return 'bg-gray-100 text-gray-800';
      // Product categories
      case 'detergent': return 'bg-cyan-100 text-cyan-800';
      case 'perfume': return 'bg-pink-100 text-pink-800';
      case 'softener': return 'bg-indigo-100 text-indigo-800';
      case 'other_goods': return 'bg-teal-100 text-teal-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'wash': return 'Lavado';
      case 'dry': return 'Lavado en Seco';
      case 'special': return 'Especial';
      case 'ironing': return 'Planchado';
      case 'folding': return 'Doblado';
      case 'detergent': return 'Detergente';
      case 'perfume': return 'Perfume';
      case 'softener': return 'Suavizante';
      case 'other_goods': return 'Otros Productos';
      default: return category;
    }
  };

  const PRICE_STYLES = {
    kilo: { icon: Scale, className: 'text-blue-600' },
    unit: { icon: Package, className: 'text-purple-600' },
  } as const;

  const getPriceEntries = (service: ServiceData) => {
    const entries: { type: keyof typeof PRICE_STYLES; label: string }[] = [];
    if (service.supports_kilo) {
      entries.push({ type: 'kilo', label: `RD$${service.kilo_price?.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}/lb` });
    }
    if (service.supports_unit) {
      entries.push({ type: 'unit', label: `RD$${service.unit_price?.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}/u` });
    }
    return entries;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "El nombre del servicio es obligatorio",
        variant: "destructive",
      });
      return;
    }

    if (!formData.supports_unit && !formData.supports_kilo) {
      toast({
        title: "Error",
        description: "El servicio debe admitir al menos un método de precio",
        variant: "destructive",
      });
      return;
    }

    if (formData.supports_unit && formData.unit_price <= 0) {
      toast({
        title: "Error",
        description: "El precio por unidad debe ser mayor que 0",
        variant: "destructive",
      });
      return;
    }

    if (formData.supports_kilo && formData.kilo_price <= 0) {
      toast({
        title: "Error",
        description: "El precio por libra debe ser mayor que 0",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingService) {
        // Update existing service
        await updateServiceMutation.mutateAsync({
          id: editingService.id,
          data: formData
        });
      } else {
        // Create new service
        await createServiceMutation.mutateAsync(formData);
      }

      setFormData(initialFormData);
      setEditingService(null);
      setShowCreateDialog(false);
    } catch (error) {
      // Error handling is done in the mutation hooks
      console.error('Error saving service:', error);
    }
  };

  const handleEdit = (service: any) => {
    setFormData({
      name: service.name,
      description: service.description || '',
      category: service.category,
      unit_price: service.unit_price || 0,
      kilo_price: service.kilo_price || 0,
      supports_unit: service.supports_unit,
      supports_kilo: service.supports_kilo,
      duration_value: service.duration_value,
      duration_unit: service.duration_unit,
    });
    setEditingService(service);
    setShowCreateDialog(true);
  };

  const handleDelete = async (serviceId: string): Promise<boolean> => {
    if (isBaseService(serviceId)) {
      toast({
        title: 'Servicio protegido',
        description: 'Los 4 servicios base se pueden editar, pero no eliminar.',
        variant: 'destructive',
      });
      return false;
    }

    if (!confirm('¿Estás seguro de que deseas eliminar este servicio?')) {
      return false;
    }

    try {
      await deleteServiceMutation.mutateAsync(serviceId);
      return true;
    } catch (error) {
      // Error handling is done in the mutation hook
      console.error('Error deleting service:', error);
      return false;
    }
  };

  const openCreateDialog = () => {
    setFormData(initialFormData);
    setEditingService(null);
    setShowCreateDialog(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      {isMobile ? (
        <MobilePageHeader title="Servicios y precios" onBack={() => navigate('/home')} />
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-[25px] font-bold leading-tight text-foreground">Servicios y precios</h1>
            <p className="text-[13px] text-muted-foreground">Lo que aparece en Nuevo Pedido</p>
          </div>
          <Button
            onClick={openCreateDialog}
            className="gap-1.5 rounded-[10px] font-semibold"
            disabled={isProcessing}
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo servicio</span>
          </Button>
        </div>
      )}

      {/* Mobile FAB */}
      {isMobile && (
        <Button
          onClick={openCreateDialog}
          disabled={isProcessing}
          size="icon"
          aria-label="Agregar Servicio"
          className="fixed right-4 z-40 h-14 w-14 rounded-full shadow-medium"
          style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
        >
          <Plus className="h-6 w-6" />
        </Button>
      )}

      {/* Loading State */}
      {loading && <SectionLoading text="Cargando servicios..." />}

      {/* Error State */}
      {error && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <div>
                <h3 className="font-medium text-destructive">Error al cargar servicios</h3>
                <p className="text-sm text-destructive/80">
                  Intenta recargar la página o contacta a soporte si el problema persiste.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Services Grid */}
      {!loading && !error && (
        <>
          {services.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Settings className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">Sin servicios</h3>
                <p className="text-muted-foreground mb-4">
                  Comienza creando tu primer servicio de lavandería o carga servicios de ejemplo.
                </p>
                <div className="flex justify-center gap-2">
                  <Button onClick={openCreateDialog}>
                    <Plus className="h-4 w-4 mr-2" />
                    Crear Servicio
                  </Button>
                  <Button
                    variant="outline"
                    onClick={seedInitialServices}
                    disabled={isProcessing}
                  >
                    {isProcessing ? 'Cargando...' : 'Cargar Ejemplos'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : isMobile ? (
            <div className="divide-y rounded-lg border bg-card">
              {services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => handleEdit(service)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{service.name}</span>
                      <div className="flex flex-shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
                        {getPriceEntries(service).map(({ type, label }) => {
                          const { icon: PriceIcon, className } = PRICE_STYLES[type];
                          return (
                            <span
                              key={type}
                              className={cn('flex items-center gap-1 text-sm font-semibold', className)}
                            >
                              <PriceIcon className="h-3.5 w-3.5" />
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <div className="truncate text-sm text-muted-foreground">
                      {getCategoryLabel(service.category)}
                      {service.duration_value > 0 &&
                        ` · ${service.duration_value} ${service.duration_unit === 'hours' ? 'horas' : 'días'}`}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          ) : (
            <Card className="rounded-[14px] border border-border bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-semibold text-muted-foreground">
                      <th className="px-4 py-3">Servicio</th>
                      <th className="px-4 py-3">Categoría</th>
                      <th className="px-4 py-3">Días</th>
                      <th className="px-4 py-3">Unidad</th>
                      <th className="px-4 py-3">Libra (lb)</th>
                      <th className="px-4 py-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((service) => {
                      const lower = service.name.toLowerCase();
                      const RowIcon =
                        lower.includes('exprés') || lower.includes('expres') || lower.includes('express')
                          ? Zap
                          : service.category === 'wash'
                            ? WashingMachine
                            : service.category === 'ironing'
                              ? Shirt
                              : service.category === 'folding'
                                ? Layers
                                : service.category === 'detergent' || service.category === 'perfume' || service.category === 'softener'
                                  ? Droplets
                                  : Sparkles;
                      return (
                      <tr key={service.id} className="border-b border-border last:border-b-0">
                        <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-[8px] bg-accent text-primary">
                              <RowIcon className="h-4 w-4" />
                            </span>
                            <span>{service.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-foreground/90 whitespace-nowrap">
                          {getCategoryLabel(service.category)}
                        </td>
                        <td className="px-4 py-3 text-foreground/90 whitespace-nowrap">
                          {service.duration_unit === 'hours'
                            ? `${service.duration_value} h`
                            : service.duration_value}
                        </td>
                        <td className="px-4 py-3 text-foreground whitespace-nowrap tabular-nums">
                          {service.supports_unit && service.unit_price
                            ? `RD$${service.unit_price.toLocaleString('es-DO', { maximumFractionDigits: 2 })}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-foreground whitespace-nowrap tabular-nums">
                          {service.supports_kilo && service.kilo_price
                            ? `RD$${service.kilo_price.toLocaleString('es-DO', { maximumFractionDigits: 2 })}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(service)}
                              className="h-8 rounded-[10px] border-border bg-card px-3 text-[13px] hover:border-primary"
                            >
                              Editar
                            </Button>
                            {isBaseService(service.id) ? (
                              <Badge
                                variant="outline"
                                className="h-8 rounded-[10px] border-primary/30 bg-accent px-2.5 text-[11px] font-medium text-primary"
                                title="Servicio base: se puede editar, pero no eliminar"
                              >
                                Base
                              </Badge>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDelete(service.id)}
                                className="h-8 rounded-[10px] border-border bg-card px-3 text-[13px] text-destructive hover:border-destructive"
                              >
                                Eliminar
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {/* Create/Edit Service Dialog */}
      <FormDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} {...(isMobile ? { shouldScaleBackground: false } : {})}>
        <FormDialogContent className={isMobile ? 'max-h-[85vh] flex flex-col' : 'max-w-2xl'}>
          <FormDialogHeader>
            <FormDialogTitle>
              {editingService ? 'Editar Servicio' : 'Crear Nuevo Servicio'}
            </FormDialogTitle>
          </FormDialogHeader>

          <form
            onSubmit={handleSubmit}
            className={cn(
              'space-y-6',
              isMobile && 'min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]'
            )}
          >
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nombre del Servicio*</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ej.: Lavado Regular"
                  required
                />
              </div>
              <div>
                <Label htmlFor="category">Categoría*</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value: any) => {
                    const isProduct = ['detergent', 'perfume', 'softener', 'other_goods'].includes(value);
                    setFormData({ 
                      ...formData, 
                      category: value,
                      item_type: isProduct ? 'product' : 'service',
                      // Products typically don't have duration
                      duration_value: isProduct ? 0 : formData.duration_value || 1,
                      supports_kilo: isProduct ? false : formData.supports_kilo
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="wash">Lavado</SelectItem>
                    <SelectItem value="dry">Lavado en Seco</SelectItem>
                    <SelectItem value="ironing">Planchado</SelectItem>
                    <SelectItem value="folding">Doblado</SelectItem>
                    <SelectItem value="special">Especial</SelectItem>
                    <SelectItem value="detergent">Detergente (Producto)</SelectItem>
                    <SelectItem value="perfume">Perfume (Producto)</SelectItem>
                    <SelectItem value="softener">Suavizante (Producto)</SelectItem>
                    <SelectItem value="other_goods">Otros Productos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Descripción</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descripción breve del servicio"
                rows={3}
              />
            </div>

            {/* Pricing Options */}
            <div className="space-y-4">
              <h3 className="font-medium">Opciones de Precio</h3>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="supports_unit"
                    checked={formData.supports_unit}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, supports_unit: checked as boolean })
                    }
                  />
                  <Label htmlFor="supports_unit">Permite precio por unidad</Label>
                </div>

                {formData.supports_unit && (
                  <div>
                    <Label htmlFor="unit_price">Precio por unidad (RD$)</Label>
                    <Input
                      id="unit_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.unit_price || ''}
                      onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                    />
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="supports_kilo"
                    checked={formData.supports_kilo}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, supports_kilo: checked as boolean })
                    }
                  />
                  <Label htmlFor="supports_kilo">Permite precio por libra (lb)</Label>
                </div>

                {formData.supports_kilo && (
                  <div>
                    <Label htmlFor="kilo_price">Precio por libra (RD$)</Label>
                    <Input
                      id="kilo_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.kilo_price || ''}
                      onChange={(e) => setFormData({ ...formData, kilo_price: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Duration */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duration_value">Duración</Label>
                <Input
                  id="duration_value"
                  type="number"
                  min="1"
                  value={formData.duration_value}
                  onChange={(e) => setFormData({ ...formData, duration_value: parseInt(e.target.value) || 1 })}
                />
              </div>
              <div>
                <Label htmlFor="duration_unit">Unidad</Label>
                <Select
                  value={formData.duration_unit}
                  onValueChange={(value: any) => setFormData({ ...formData, duration_unit: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hours">Horas</SelectItem>
                    <SelectItem value="days">Días</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Delete (mobile edit mode only - desktop keeps the per-card delete button) */}
            {isMobile && editingService && (
              <Button
                type="button"
                variant="outline"
                className="w-full text-destructive hover:text-destructive"
                onClick={async () => {
                  if (await handleDelete(editingService.id)) {
                    setShowCreateDialog(false);
                  }
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar Servicio
              </Button>
            )}

            {/* Form Actions */}
            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreateDialog(false)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Guardando...' : editingService ? 'Actualizar Servicio' : 'Crear Servicio'}
              </Button>
            </div>
          </form>
        </FormDialogContent>
      </FormDialog>
    </div>
  );
};

export default ServiceManagement;
