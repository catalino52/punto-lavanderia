import React, { useState } from 'react';
import { Plus, X, Minus, Clock, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useServices } from '@/hooks/useServices';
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
  // Draft custom items being composed - cleared per-item once added to the order,
  // never a staging area for the real cart (services add straight to the order).
  const [dynamicItems, setDynamicItems] = useState<DynamicItem[]>([]);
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
      case 'dry': return 'Secado';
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

  return (
    <div className="space-y-3 sm:space-y-4">
      <Tabs defaultValue="services" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="services" className="text-xs sm:text-sm">Servicios Disponibles</TabsTrigger>
          <TabsTrigger value="custom" className="text-xs sm:text-sm">Artículo Personalizado</TabsTrigger>
        </TabsList>

        <TabsContent value="services" className="mt-3 sm:mt-4">
          <div className="space-y-3">
            {services.length > 3 && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar servicio o producto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            )}

            <div className="max-h-[50vh] space-y-4 overflow-y-auto pr-1 sm:max-h-[420px]">
              {isLoading ? (
                <div className="text-center py-4">Cargando servicios...</div>
              ) : services.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No hay servicios disponibles.</p>
                  <p className="text-sm">Puedes crear un artículo personalizado en la otra pestaña.</p>
                </div>
              ) : !hasSearchResults ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No se encontraron servicios para esta búsqueda.</p>
                </div>
              ) : (
                <>
                  {/* Services Section */}
                  {filteredServiceItems.length > 0 && (
                    <div className="space-y-2 sm:space-y-3">
                      <span className="inline-block rounded-full bg-pos-highlight/30 px-2.5 py-1 text-xs font-semibold text-primary">
                        Servicios de Lavandería
                      </span>
                      {filteredServiceItems.map((service) => (
                        <Card key={service.id} className="p-2.5 sm:p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="truncate text-sm font-semibold sm:text-base">{service.name}</h3>
                                <Badge className={`${getCategoryColor(service.category)} px-1.5 py-0 text-[10px] sm:text-xs`}>
                                  {getCategoryLabel(service.category)}
                                </Badge>
                              </div>
                              {service.durationValue > 0 && (
                                <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground sm:text-xs">
                                  <Clock className="h-3 w-3 flex-shrink-0" />
                                  {service.duration}
                                  <span className="text-pos-success">
                                    · Listo {formatDate(calculateFinishDate(service.durationValue, service.durationUnit))}
                                  </span>
                                </p>
                              )}
                            </div>
                            <div className="flex-shrink-0 text-right">
                              {service.supportsUnit && service.price && (
                                <div className="text-sm font-semibold text-primary sm:text-base">
                                  RD${service.price.toLocaleString('es-DO')}
                                </div>
                              )}
                              {service.supportsKilo && service.kiloPrice && (
                                <div className="text-[11px] text-muted-foreground sm:text-sm">
                                  RD${service.kiloPrice.toLocaleString('es-DO')}/kg
                                </div>
                              )}
                            </div>
                          </div>

                          {disabled && (
                            <p className="mt-1.5 text-[11px] text-pos-warning sm:text-xs">
                              Completa primero la información del cliente.
                            </p>
                          )}

                          <div className="mt-2 flex flex-col gap-1.5 sm:mt-3">
                            {service.supportsUnit && service.price && (
                              <div className="flex items-center justify-between gap-1.5 rounded-md border border-border p-1.5">
                                <span className="text-[11px] text-muted-foreground sm:text-xs">Unidad</span>
                                <div className="flex items-center gap-1.5">
                                  <QuantityStepper
                                    value={getQuantity(service.id, 'unit')}
                                    unitType="unit"
                                    disabled={disabled}
                                    onChange={(qty) => onQuantityChange(service, 'unit', qty)}
                                  />
                                  <AddToCartButton
                                    value={getQuantity(service.id, 'unit')}
                                    unitType="unit"
                                    disabled={disabled}
                                    onChange={(qty) => onQuantityChange(service, 'unit', qty)}
                                  />
                                </div>
                              </div>
                            )}
                            {service.supportsKilo && service.kiloPrice && (
                              <div className="flex items-center justify-between gap-1.5 rounded-md border border-border p-1.5">
                                <span className="text-[11px] text-muted-foreground sm:text-xs">Kilo</span>
                                <div className="flex items-center gap-1.5">
                                  <QuantityStepper
                                    value={getQuantity(service.id, 'kilo')}
                                    unitType="kilo"
                                    disabled={disabled}
                                    onChange={(qty) => onQuantityChange(service, 'kilo', qty)}
                                  />
                                  <AddToCartButton
                                    value={getQuantity(service.id, 'kilo')}
                                    unitType="kilo"
                                    disabled={disabled}
                                    onChange={(qty) => onQuantityChange(service, 'kilo', qty)}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}

                  {/* Products Section */}
                  {filteredProductItems.length > 0 && (
                    <div className="space-y-2 sm:space-y-3">
                      <span className="inline-block rounded-full bg-pos-highlight/30 px-2.5 py-1 text-xs font-semibold text-primary">
                        Productos y Artículos
                      </span>
                      {filteredProductItems.map((product) => (
                        <Card key={product.id} className="p-2.5 sm:p-4 border-primary/30 bg-primary/5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="truncate text-sm font-semibold sm:text-base text-foreground">{product.name}</h3>
                                <Badge variant="outline" className={`${getCategoryColor(product.category)} px-1.5 py-0 text-[10px] sm:text-xs`}>
                                  {getCategoryLabel(product.category)}
                                </Badge>
                              </div>
                              {product.description && (
                                <p className="text-[11px] text-muted-foreground sm:text-xs">{product.description}</p>
                              )}
                            </div>
                            <div className="flex-shrink-0 text-right">
                              {product.supportsUnit && product.price && (
                                <div className="text-sm font-semibold text-primary sm:text-base">
                                  RD${product.price.toLocaleString('es-DO')}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="mt-2 sm:mt-3">
                            {product.supportsUnit && product.price && (
                              <div className="flex items-center justify-between gap-1.5 rounded-md border border-primary/30 bg-primary/5 p-1.5">
                                <span className="text-[11px] text-primary sm:text-xs">Cantidad</span>
                                <div className="flex items-center gap-1.5">
                                  <QuantityStepper
                                    value={getQuantity(product.id, 'unit')}
                                    unitType="unit"
                                    disabled={disabled}
                                    onChange={(qty) => onQuantityChange(product, 'unit', qty)}
                                  />
                                  <AddToCartButton
                                    value={getQuantity(product.id, 'unit')}
                                    unitType="unit"
                                    disabled={disabled}
                                    onChange={(qty) => onQuantityChange(product, 'unit', qty)}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="custom" className="mt-3 sm:mt-4">
          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0">
              <h4 className="text-sm font-semibold sm:text-base">Artículo Personalizado</h4>
              <Button
                variant="outline"
                onClick={addDynamicItem}
                disabled={disabled}
                className="bg-accent/10 border-accent/40 text-accent-foreground hover:bg-accent/20 w-full sm:w-auto"
              >
                <Plus className="h-4 w-4 mr-2" />
                Agregar Artículo Personalizado
              </Button>
            </div>

            {dynamicItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>Aún no has agregado artículos personalizados.</p>
                <p className="text-sm">Haz clic en &quot;Agregar Artículo Personalizado&quot; para crear un nuevo servicio.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {dynamicItems.map((item) => (
                  <Card key={item.id} className="p-4 border-accent/30 bg-accent/5">
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="flex-1 space-y-3">
                          <div>
                            <label className="text-sm font-medium mb-1 block">Nombre del Artículo *</label>
                            <Input
                              placeholder="Ej: Lavado en seco especial, Exprés"
                              value={item.itemName}
                              onChange={(e) => updateDynamicItem(item.id, 'itemName', e.target.value)}
                              className={item.itemName.trim() === '' ? 'border-destructive' : ''}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-sm font-medium mb-1 block">Duración del Servicio *</label>
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  min="1"
                                  value={item.durationValue}
                                  onChange={(e) => updateDynamicItem(item.id, 'durationValue', parseInt(e.target.value) || 1)}
                                  className="flex-1"
                                />
                                <Select
                                  value={item.durationUnit}
                                  onValueChange={(value: 'hours' | 'days') => updateDynamicItem(item.id, 'durationUnit', value)}
                                >
                                  <SelectTrigger className="w-20">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="hours">Horas</SelectItem>
                                    <SelectItem value="days">Días</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            <div>
                              <label className="text-sm font-medium mb-1 block">Tipo de Unidad *</label>
                              <Select
                                value={item.unitType}
                                onValueChange={(value: 'unit' | 'kilo') => updateDynamicItem(item.id, 'unitType', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="unit">Unidad</SelectItem>
                                  <SelectItem value="kilo">Kilogramo</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div>
                            <label className="text-sm font-medium mb-1 block">
                              Precio por {item.unitType === 'kilo' ? 'Kg' : 'Unidad'} *
                            </label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="250"
                              value={item.price || ''}
                              onChange={(e) => updateDynamicItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                              className={item.price <= 0 ? 'border-destructive' : ''}
                            />
                          </div>

                          <div>
                            <label className="text-sm font-medium mb-1 block">
                              Cantidad ({item.unitType === 'kilo' ? 'kg' : 'unidad'}) *
                            </label>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const minValue = item.unitType === 'kilo' ? 0.1 : 1;
                                  const decrement = item.unitType === 'kilo' ? 0.1 : 1;
                                  const newValue = Math.max(minValue, item.quantity - decrement);
                                  const roundedValue = item.unitType === 'kilo' ? Math.round(newValue * 10) / 10 : newValue;
                                  updateDynamicItem(item.id, 'quantity', roundedValue);
                                }}
                                className="h-8 w-8 p-0"
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <Input
                                type="number"
                                min={item.unitType === 'kilo' ? "0.1" : "1"}
                                step={item.unitType === 'kilo' ? "0.1" : "1"}
                                value={item.quantity}
                                onChange={(e) => {
                                  const inputValue = parseFloat(e.target.value);
                                  if (!isNaN(inputValue)) {
                                    const minValue = item.unitType === 'kilo' ? 0.1 : 1;
                                    const value = Math.max(minValue, inputValue);
                                    const roundedValue = item.unitType === 'kilo' ? Math.round(value * 10) / 10 : Math.round(value);
                                    updateDynamicItem(item.id, 'quantity', roundedValue);
                                  }
                                }}
                                className="w-20 text-center"
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const increment = item.unitType === 'kilo' ? 0.1 : 1;
                                  const newValue = item.quantity + increment;
                                  const roundedValue = item.unitType === 'kilo' ? Math.round(newValue * 10) / 10 : newValue;
                                  updateDynamicItem(item.id, 'quantity', roundedValue);
                                }}
                                className="h-8 w-8 p-0"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          {isDynamicItemValid(item) && (
                            <div className="bg-card p-2 rounded border border-border">
                              <div className="text-sm">
                                <div className="font-medium">Precio Total: RD${(item.price * item.quantity).toLocaleString('es-DO')}</div>
                                <div className="text-pos-success text-xs">
                                  Listo: {formatDate(calculateFinishDate(item.durationValue, item.durationUnit))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeDynamicItem(item.id)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      <Button
                        onClick={() => confirmDynamicItem(item.id)}
                        disabled={disabled || !isDynamicItemValid(item)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Agregar al Pedido
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
