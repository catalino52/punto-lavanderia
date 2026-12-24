import React, { useState } from 'react';
import { Plus, X, Minus, Clock, Search, WashingMachine, Sparkles, Shirt, Scale, Droplets, Layers, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useServices } from '@/hooks/useServices';
import { capitalizeWords } from '@/lib/utils';
import { QuantityStepper, AddToCartButton } from './QuantityStepper';

// Service interface for compatibility with existing Enhanced POS
export interface Service {
  id: string;
  name: string;
  price: number;
  duration: string;
  durationValue: number;
  durationUnit: 'hours' | 'days';
  category: string;
  description?: string;
  itemType?: 'service' | 'product';
  supportsUnit?: boolean;
  supportsKilo?: boolean;
  kiloPrice?: number;
}

export interface DynamicItem {
  id: string;
  itemName: string;
  durationValue: number;
  durationUnit: 'hours' | 'days';
  price: number;
  quantity: number;
  unitType: 'unit' | 'kilo';
}

interface InlineServiceSelectorProps {
  quantities: Record<string, number>;
  onQuantityChange: (service: Service, type: 'unit' | 'kilo', quantity: number) => void;
  onAddCustomItem: (item: DynamicItem) => void;
  disabled?: boolean;
  dropOffDate?: Date;
}

export const InlineServiceSelector: React.FC<InlineServiceSelectorProps> = ({
  quantities,
  onQuantityChange,
  onAddCustomItem,
  disabled = false,
  dropOffDate = new Date(),
}) => {
  // Draft inline para artículo personalizado (siempre visible debajo de servicios).
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [cardQty, setCardQty] = useState<Record<string, string>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const { data: servicesData = [], isLoading } = useServices();

  // Convert ServiceData to Service format for compatibility
  const services: Service[] = React.useMemo(() => {
    if (!servicesData) return [];

    return servicesData.map(serviceData => ({
      id: serviceData.id,
      name: serviceData.name,
      price: serviceData.unit_price || 0,
      duration: `${serviceData.duration_value} ${serviceData.duration_unit === 'hours' ? (serviceData.duration_value === 1 ? 'hora' : 'horas') : (serviceData.duration_value === 1 ? 'día' : 'días')}`,
      durationValue: serviceData.duration_value,
      durationUnit: serviceData.duration_unit,
      category: serviceData.category,
      description: serviceData.description,
      itemType: serviceData.item_type || 'service',
      supportsUnit: serviceData.supports_unit,
      supportsKilo: serviceData.supports_kilo,
      kiloPrice: serviceData.kilo_price,
    }));
  }, [servicesData]);

  // Separate services and products, then narrow by the name search
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const serviceItems = React.useMemo(() =>
    services.filter(s => s.itemType === 'service' || !s.itemType),
    [services]
  );

  const productItems = React.useMemo(() =>
    services.filter(s => s.itemType === 'product'),
    [services]
  );

  const filteredServiceItems = React.useMemo(() =>
    normalizedSearch ? serviceItems.filter(s => s.name.toLowerCase().includes(normalizedSearch)) : serviceItems,
    [serviceItems, normalizedSearch]
  );

  const filteredProductItems = React.useMemo(() =>
    normalizedSearch ? productItems.filter(s => s.name.toLowerCase().includes(normalizedSearch)) : productItems,
    [productItems, normalizedSearch]
  );

  const hasSearchResults = filteredServiceItems.length > 0 || filteredProductItems.length > 0;

  // Helper function to calculate finish date
  const calculateFinishDate = (durationValue: number, durationUnit: 'hours' | 'days', startDate: Date = dropOffDate) => {
    const finishDate = new Date(startDate);

    if (durationUnit === 'hours') {
      finishDate.setHours(finishDate.getHours() + durationValue);
    } else if (durationUnit === 'days') {
      finishDate.setDate(finishDate.getDate() + durationValue);
    }

    return finishDate;
  };

  // Helper function to format date for display
  const formatDate = (date: Date) => {
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const isTomorrow = date.toDateString() === new Date(now.getTime() + 24 * 60 * 60 * 1000).toDateString();

    if (isToday) {
      return `Hoy a las ${date.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (isTomorrow) {
      return `Mañana a las ${date.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return date.toLocaleDateString('es-DO', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      // Categorías de servicio
      case 'wash': return 'bg-primary/15 text-primary border-primary/30';
      case 'dry': return 'bg-pos-success/15 text-pos-success border-pos-success/30';
      case 'special': return 'bg-accent/20 text-accent-foreground border-accent/40';
      case 'ironing': return 'bg-pos-warning/15 text-pos-warning border-pos-warning/30';
      case 'folding': return 'bg-pos-highlight/30 text-primary border-pos-highlight/50';
      // Categorías de producto
      case 'detergent': return 'bg-primary/15 text-primary border-primary/30';
      case 'perfume': return 'bg-accent/20 text-accent-foreground border-accent/40';
      case 'softener': return 'bg-pos-highlight/30 text-primary border-pos-highlight/50';
      case 'other_goods': return 'bg-muted text-foreground border-border';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'wash': return 'Lavado';
      case 'dry': return 'Seco';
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

  const getServiceIcon = (service: Service) => {
    const lower = service.name.toLowerCase();
    if (lower.includes('exprés') || lower.includes('expres') || lower.includes('express')) {
      return Zap;
    }
    switch (service.category) {
      case 'wash': return WashingMachine;
      case 'dry': return Sparkles;
      case 'ironing': return Shirt;
      case 'folding': return Layers;
      case 'detergent':
      case 'perfume':
      case 'softener': return Droplets;
      default: return Sparkles;
    }
  };

  const getQuantity = (serviceId: string, type: 'unit' | 'kilo') =>
    quantities[`${serviceId}-${type}`] ?? 0;

  const addDynamicItem = () => {
    const newItem: DynamicItem = {
      id: `dynamic-${Date.now()}`,
      itemName: '',
      durationValue: 1,
      durationUnit: 'hours',
      price: 0,
      quantity: 1,
      unitType: 'unit',
    };
    setDynamicItems([...dynamicItems, newItem]);
  };

  const updateDynamicItem = (id: string, field: keyof DynamicItem, value: any) => {
    setDynamicItems(prev =>
      prev.map(item =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const removeDynamicItem = (id: string) => {
    setDynamicItems(prev => prev.filter(item => item.id !== id));
  };

  const isDynamicItemValid = (item: DynamicItem) => {
    return item.itemName.trim() !== '' && item.price > 0 && item.quantity > 0;
  };

  const confirmDynamicItem = (id: string) => {
    const item = dynamicItems.find(i => i.id === id);
    if (!item || !isDynamicItemValid(item)) return;
    onAddCustomItem(item);
    setDynamicItems(prev => prev.filter(i => i.id !== id));
  };

  const getInputQty = (serviceId: string) => cardQty[serviceId] ?? '1';

  const handleAddService = (service: Service, type: 'unit' | 'kilo') => {
    const raw = parseFloat(getInputQty(service.id));
    const amount = Number.isFinite(raw) && raw > 0 ? raw : 1;
    const current = getQuantity(service.id, type);
    const next = type === 'kilo' ? Math.round((current + amount) * 10) / 10 : current + Math.max(1, Math.round(amount));
    onQuantityChange(service, type, next);
  };

  const handleAddCustomInline = () => {
    const trimmed = customName.trim();
    const price = parseFloat(customPrice);
    const qty = parseFloat(customQty);
    if (!trimmed || !(price > 0) || !(qty > 0)) return;
    onAddCustomItem({
      id: `dynamic-${Date.now()}`,
      itemName: trimmed,
      durationValue: 2,
      durationUnit: 'days',
      price,
      quantity: qty,
      unitType: 'unit',
    });
    setCustomName('');
    setCustomPrice('');
    setCustomQty('1');
  };

  return (
    <div className="space-y-4">
      {/* Tarjeta 1: Servicios disponibles (grid limpio como el diseño) */}
      <Card className="rounded-[14px] border border-border bg-card p-3.5 sm:p-[18px]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[17px] font-bold text-foreground">Servicios disponibles</h2>
            <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">
              Paso 2
            </span>
          </div>
          {services.length > 4 && (
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar servicio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 rounded-[10px] bg-background"
              />
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="py-6 text-center text-sm text-muted-foreground">Cargando servicios...</div>
        ) : services.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            No hay servicios disponibles. Agrega servicios en Configuración o usa Artículo personalizado abajo.
          </p>
        ) : !hasSearchResults ? (
          <p className="py-4 text-sm text-muted-foreground">
            No se encontraron servicios para esta búsqueda.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {[...filteredServiceItems, ...filteredProductItems].map((service) => {
              const ServiceIcon = getServiceIcon(service);
              return (
              <div
                key={service.id}
                className="flex flex-col gap-2 rounded-[14px] border border-border bg-card p-4 transition-colors hover:border-primary/60"
              >
                <div className="flex items-start gap-2.5">
                  <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-[10px] bg-accent text-primary">
                    <ServiceIcon className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <b className="block text-[15px] font-bold text-foreground truncate">{service.name}</b>
                    <span className="text-[13px] text-muted-foreground">
                      {getCategoryLabel(service.category)}
                      {service.durationValue > 0 ? ` · ${service.duration}` : ''}
                    </span>
                  </div>
                </div>
                <div className="text-[13px] text-foreground/90">
                  {service.supportsUnit && service.price ? (
                    <>RD${service.price.toLocaleString('es-DO')} por unidad</>
                  ) : null}
                  {service.supportsUnit && service.price && service.supportsKilo && service.kiloPrice ? ' · ' : ''}
                  {service.supportsKilo && service.kiloPrice ? (
                    <>RD${service.kiloPrice.toLocaleString('es-DO')}/lb</>
                  ) : null}
                </div>
                <Input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={getInputQty(service.id)}
                  onChange={(e) => setCardQty((prev) => ({ ...prev, [service.id]: e.target.value }))}
                  aria-label={`Cantidad de ${service.name}`}
                  className="rounded-[10px] bg-background"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {service.supportsUnit && service.price && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={disabled}
                      onClick={() => handleAddService(service, 'unit')}
                      className="h-10 flex-1 gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold sm:h-8 sm:flex-initial"
                    >
                      <Shirt className="h-3.5 w-3.5" />
                      + Unidad
                    </Button>
                  )}
                  {service.supportsKilo && service.kiloPrice && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled}
                      onClick={() => handleAddService(service, 'kilo')}
                      className="h-10 flex-1 gap-1.5 rounded-[10px] border-border bg-card px-3 text-[13px] hover:border-primary sm:h-8 sm:flex-initial"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      + Lb
                    </Button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Tarjeta 2: Artículo personalizado (siempre visible debajo) */}
      <Card className="rounded-[14px] border border-border bg-card p-3.5 sm:p-[18px]">
        <h2 className="mb-3 text-[17px] font-bold text-foreground">Artículo personalizado</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <div>
            <label className="mb-1 block text-[13px] text-muted-foreground">Descripción</label>
            <Input
              placeholder="Edredón King"
              value={customName}
              onChange={(e) => setCustomName(capitalizeWords(e.target.value))}
              className="rounded-[10px] bg-background"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-muted-foreground">Precio (RD$)</label>
            <Input
              type="number"
              min="0"
              placeholder="0"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              className="rounded-[10px] bg-background"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-muted-foreground">Cantidad</label>
            <Input
              type="number"
              min="1"
              value={customQty}
              onChange={(e) => setCustomQty(e.target.value)}
              className="rounded-[10px] bg-background"
            />
          </div>
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              disabled={disabled || !customName.trim() || !(parseFloat(customPrice) > 0)}
              onClick={handleAddCustomInline}
              className="w-full rounded-[10px] border-border bg-card hover:border-primary sm:w-auto"
            >
              Agregar
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
