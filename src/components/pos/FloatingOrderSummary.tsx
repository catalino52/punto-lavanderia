import React, { useState, useEffect } from 'react';
import { Clock, ShoppingCart, CreditCard, X, Minus, Plus, Banknote, QrCode, Smartphone, Gift, Percent, ChevronUp, ChevronDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCustomerPoints } from '@/hooks/useCustomerPoints';
import { useStore } from '@/contexts/StoreContext';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { toast } from 'sonner';
import { DynamicOrderItemData } from './orderTypes';

interface OrderItem {
  service: {
    id: string;
    name: string;
    price: number;
    duration: string;
    durationValue: number;
    durationUnit: 'hours' | 'days';
    category: string;
  };
  quantity: number;
  serviceType: 'unit' | 'kilo' | 'combined';
  weight?: number;
  totalPrice: number;
}

interface FloatingOrderSummaryProps {
  currentOrder: OrderItem[];
  dynamicItems?: DynamicOrderItemData[];
  getTotalPrice: () => number;
  getOrderCompletionTime: () => Date | null;
  formatDate: (date: Date) => string;
  dropOffDate: Date;
  onProcessPayment: (paymentMethod?: string) => void;
  onCreateDraft: () => void;
  onOpenServicePopup?: () => void;
  isProcessing: boolean;
  customerName: string;
  customerPhone: string;
  calculateFinishDate: (service: any, dropOffDate?: Date) => Date;
  calculateDynamicItemFinishDate?: (item: DynamicOrderItemData, dropOffDate?: Date) => Date;
  updateQuantity?: (serviceId: string, quantity: number, serviceType: 'unit' | 'kilo' | 'combined') => void;
  updatePrice?: (serviceId: string, price: number, serviceType: 'unit' | 'kilo' | 'combined') => void;
  updateDynamicPrice?: (index: number, price: number) => void;
  removeFromOrder?: (serviceId: string, serviceType: 'unit' | 'kilo' | 'combined') => void;
  removeDynamicItem?: (index: number) => void;
  discountAmount: number;
  pointsRedeemed: number;
  onDiscountChange: (amount: number) => void;
  onPointsRedeemedChange: (points: number) => void;
  onClearOrder?: () => void;
  layout?: 'floating' | 'sidebar';
}

export const FloatingOrderSummary: React.FC<FloatingOrderSummaryProps> = ({
  currentOrder,
  dynamicItems = [],
  getTotalPrice,
  getOrderCompletionTime,
  formatDate,
  dropOffDate,
  onProcessPayment,
  onCreateDraft,
  onOpenServicePopup,
  isProcessing,
  customerName,
  customerPhone,
  calculateFinishDate,
  calculateDynamicItemFinishDate,
  updateQuantity,
  updatePrice,
  updateDynamicPrice,
  removeFromOrder,
  removeDynamicItem,
  discountAmount,
  pointsRedeemed,
  onDiscountChange,
  onPointsRedeemedChange,
  onClearOrder,
  layout = 'floating',
}) => {
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('cash');
  const [discountType, setDiscountType] = useState<'custom' | 'points'>('custom');
  const [customDiscount, setCustomDiscount] = useState('');
  const [pointsToRedeem, setPointsToRedeem] = useState('');
  const [isPaymentStarted, setIsPaymentStarted] = useState(false);
  // Collapsed by default so the cart/checkout panel doesn't sit on top of the
  // service list - it only covers the page once the user asks to see it.
  const [isExpanded, setIsExpanded] = useState(false);
  // Divulgación progresiva: descuento/abono ocultos en el estado vacío hasta que se pidan.
  const [showExtras, setShowExtras] = useState(false);
  // Briefly highlights the collapsed bar when an item lands, since the cart
  // is easy to miss otherwise while it's collapsed.
  const [justAdded, setJustAdded] = useState(false);

  const { currentStore } = useStore();
  const isOnline = useOnlineStatus();
  const { data: customerPoints } = useCustomerPoints(customerPhone);

  const itemCount = currentOrder.reduce((sum, item) => sum + item.quantity, 0) + dynamicItems.length;
  const prevItemCountRef = React.useRef(itemCount);

  useEffect(() => {
    if (itemCount > prevItemCountRef.current) {
      setJustAdded(true);
      const timer = setTimeout(() => setJustAdded(false), 500);
      prevItemCountRef.current = itemCount;
      return () => clearTimeout(timer);
    }
    prevItemCountRef.current = itemCount;
  }, [itemCount]);

  const paymentMethods = [
    { id: 'cash', name: 'Efectivo', icon: Banknote, color: 'bg-green-500' },
    { id: 'qris', name: 'QR', icon: QrCode, color: 'bg-blue-500' },
    { id: 'transfer', name: 'Transferencia', icon: Smartphone, color: 'bg-purple-500' },
  ];

  // Handle discount changes
  const handleCustomDiscountChange = (value: string) => {
    setCustomDiscount(value);
    const amount = parseFloat(value) || 0;
    onDiscountChange(amount);
    onPointsRedeemedChange(0);
  };

  const handlePointsToRedeemChange = (value: string) => {
    setPointsToRedeem(value);
    const points = parseFloat(value) || 0;
    const amount = points * 100;
    onDiscountChange(amount);
    onPointsRedeemedChange(points);
  };

  const handleDiscountTypeChange = (type: 'custom' | 'points') => {
    setDiscountType(type);
    if (type === 'custom') {
      setPointsToRedeem('');
      const amount = parseFloat(customDiscount) || 0;
      onDiscountChange(amount);
      onPointsRedeemedChange(0);
    } else {
      setCustomDiscount('');
      const points = parseFloat(pointsToRedeem) || 0;
      onDiscountChange(points * 100);
      onPointsRedeemedChange(points);
    }
  };

  // Points redemption can't be validated against a live balance offline
  // (see docs on offline order creation) - if connectivity drops while the
  // points tab is active, fall back to no discount rather than let a
  // redemption amount linger that offline order submission will silently
  // strip anyway.
  useEffect(() => {
    if (!isOnline && discountType === 'points') {
      setDiscountType('custom');
      setPointsToRedeem('');
      setCustomDiscount('');
      onDiscountChange(0);
      onPointsRedeemedChange(0);
    }
  }, [isOnline, discountType, onDiscountChange, onPointsRedeemedChange]);

  // Reset payment started state when processing completes or fails
  useEffect(() => {
    if (!isProcessing && isPaymentStarted) {
      setIsPaymentStarted(false);
    }
  }, [isProcessing, isPaymentStarted]);

  // Handle payment button click with duplicate prevention
  const handlePaymentClick = (paymentMethod: string) => {
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Completa primero el nombre y teléfono del cliente');
      return;
    }
    if (isPaymentStarted || isProcessing) {
      return;
    }
    setIsPaymentStarted(true);
    onProcessPayment(paymentMethod);
  };

  // Handle draft order button click with duplicate prevention
  const handleDraftClick = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Completa primero el nombre y teléfono del cliente');
      return;
    }
    if (isPaymentStarted || isProcessing) {
      return;
    }
    setIsPaymentStarted(true);
    onCreateDraft();
  };

  // Points available check
  const hasPoints = customerPoints && customerPoints.current_points > 0;
  const pointsAvailable = customerPoints?.current_points || 0;

  // Validate points input
  const pointsError = discountType === 'points' && parseFloat(pointsToRedeem) > pointsAvailable;
  const discountError = discountAmount > getTotalPrice();

  if (currentOrder.length === 0 && dynamicItems.length === 0) {
    if (layout === 'sidebar') {
      return (
        <Card className="sticky top-6 rounded-[14px] border border-border bg-card">
          <CardContent className="p-[18px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-foreground">Resumen del pedido</h2>
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">
                Paso 3
              </span>
            </div>
            <p className="text-[13px] text-muted-foreground">
              Toca <b>+ Unidad</b> o <b>+ Lb</b> en un servicio para empezar.
            </p>
            <div className="space-y-1.5 rounded-[10px] border border-border bg-background/60 p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <b className="text-foreground tabular-nums">RD$0</b>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-1.5">
                <b className="text-foreground">Total</b>
                <b className="text-[22px] text-primary tabular-nums">RD$0</b>
              </div>
            </div>
            {/* Divulgación progresiva: opciones secundarias desplegables bajo demanda */}
            <button
              type="button"
              onClick={() => setShowExtras((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-[10px] border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            >
              <span>{showExtras ? 'Ocultar descuento y abono' : '+ Descuento o abono'}</span>
              {showExtras ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showExtras && (
              <div className="space-y-2.5 pt-0.5">
                <div>
                  <label className="mb-1 block text-[13px] text-muted-foreground">Descuento (RD$)</label>
                  <Input
                    type="number"
                    min="0"
                    value={customDiscount}
                    onChange={(e) => handleCustomDiscountChange(e.target.value)}
                    placeholder="0"
                    className="rounded-[10px] bg-background tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] text-muted-foreground">Abono ahora (RD$)</label>
                  <Input
                    type="number"
                    min="0"
                    disabled
                    placeholder="Agrega un artículo primero"
                    className="rounded-[10px] bg-background tabular-nums"
                  />
                </div>
              </div>
            )}
            <div>
              <label className="mb-1 block text-[13px] text-muted-foreground">Método de pago</label>
              <select
                value={selectedPaymentMethod}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="w-full rounded-[10px] border border-border bg-background px-3 py-2.5 text-sm text-foreground"
              >
                <option value="cash">Efectivo</option>
                <option value="qris">Tarjeta</option>
                <option value="transfer">Transferencia</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCustomDiscount('');
                  setPointsToRedeem('');
                  onClearOrder?.();
                }}
                className="rounded-[10px]"
              >
                Limpiar
              </Button>
              <Button
                type="button"
                onClick={() => toast.error('Agrega al menos un artículo para crear el pedido')}
                className="flex-1 rounded-[10px] font-semibold"
              >
                Crear pedido
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }
    return null;
  }

  const subtotal = getTotalPrice();
  const totalAmount = subtotal - discountAmount;
  const completionTime = getOrderCompletionTime();

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('es-DO');
  };

  // En desktop (layout="sidebar"), el resumen permanece fijo en la columna derecha.
  // En celular flota por encima de la barra inferior para que no se solapen.
  if (layout === 'floating' && !isExpanded) {
    return (
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-2 right-2 z-40 mx-auto max-w-lg md:bottom-4 md:left-4 md:right-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl bg-primary px-4 py-3 text-primary-foreground shadow-2xl transition-colors animate-slide-up ${
              justAdded ? 'animate-button-success brightness-110' : ''
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <ShoppingCart className="h-5 w-5 flex-shrink-0 text-primary-foreground" />
              <span className="truncate text-sm font-semibold text-primary-foreground sm:text-base">
                {itemCount} art. · <span className="font-bold text-primary-foreground">RD${formatCurrency(totalAmount)}</span>
              </span>
            </div>
            <ChevronUp className="h-5 w-5 flex-shrink-0 text-primary-foreground" />
          </button>
        </div>
      </div>
    );
  }

  const isSidebar = layout === 'sidebar';

  return (
    <div
      className={
        isSidebar
          ? 'sticky top-6'
          : 'fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-2 right-2 z-40 mx-auto max-w-lg md:bottom-4 md:left-4 md:right-4'
      }
    >
      <div className="relative">
        <Card
          className={
            isSidebar
              ? 'rounded-[14px] border border-border bg-card'
              : 'max-h-[75dvh] overflow-y-auto rounded-2xl border border-primary/40 bg-card shadow-2xl animate-slide-up'
          }
        >
        <CardContent className="p-3 sm:p-4">
          {/* Order Count Badge */}
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              <span className="font-semibold text-foreground text-sm sm:text-base">Resumen del pedido</span>
              <Badge
                variant="secondary"
                className={`text-xs sm:text-sm transition-colors ${
                  justAdded ? 'animate-button-success bg-pos-success/20 text-pos-success' : 'bg-pos-highlight/40 text-primary'
                }`}
              >
                {itemCount} art.
              </Badge>
            </div>
            {!isSidebar && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsExpanded(false);
                  onOpenServicePopup?.();
                }}
                className="h-7 w-7 p-0 text-muted-foreground hover:bg-muted flex-shrink-0"
                title="Ocultar para agregar otro servicio"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Estimated Completion */}
          {completionTime && (
            <div className="mb-2 sm:mb-3 p-2 bg-pos-highlight/20 border border-pos-highlight/60 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
                <span className="text-xs sm:text-sm font-medium text-primary">Entrega Estimada</span>
              </div>
              <p className="text-xs sm:text-sm text-primary/90 font-semibold">
                {formatDate(completionTime)}
              </p>
              <p className="text-xs text-primary/70">
                Recibido: {formatDate(dropOffDate)}
              </p>
            </div>
          )}

          {/* Order Items List */}
          <div className="mb-2 sm:mb-3">
            <h4 className="text-sm font-medium text-foreground mb-1 sm:mb-2">Artículos del Pedido</h4>
            <div className="space-y-1 sm:space-y-2 max-h-40 overflow-y-auto">
              {currentOrder.map((item, index) => (
                <div key={`${item.service.id}-${item.serviceType}-${index}`} className="flex items-center justify-between p-1.5 sm:p-2 bg-muted/50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-medium text-foreground truncate">{item.service.name}</h5>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span>{item.serviceType === 'kilo' ? `${item.quantity.toFixed(1)} lb` : `${item.quantity} ud.`} × RD$</span>
                      {updatePrice ? (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.service.price}
                          onChange={(e) => {
                            const parsed = parseFloat(e.target.value);
                            updatePrice(item.service.id, Number.isNaN(parsed) ? 0 : Math.max(0, parsed), item.serviceType);
                          }}
                          aria-label={`Precio de ${item.service.name}`}
                          className="h-7 w-24 rounded-[8px] border-primary bg-background px-2 text-xs font-medium text-foreground"
                        />
                      ) : (
                        <span>{item.service.price.toLocaleString('es-DO')}</span>
                      )}
                      <span className="ml-auto font-semibold text-foreground">
                        RD${(item.service.price * item.quantity).toLocaleString('es-DO')}
                      </span>
                    </div>
                    <p className="text-[11px] text-pos-success mt-0.5">
                      Listo: {formatDate(calculateFinishDate(item.service, dropOffDate))}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (updateQuantity) {
                          const decrement = item.serviceType === 'kilo' ? 0.1 : 1;
                          const newValue = Math.max(item.serviceType === 'kilo' ? 0.1 : 1, item.quantity - decrement);
                          // Round to 1 decimal place to avoid floating point precision issues
                          const roundedValue = Math.round(newValue * 10) / 10;
                          updateQuantity(item.service.id, roundedValue, item.serviceType);
                        }
                      }}
                      className="h-6 w-6 p-0"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    {item.serviceType === 'kilo' ? (
                      <Input
                        type="number"
                        step="0.1"
                        value={item.quantity}
                        onChange={(e) => {
                          if (updateQuantity) {
                            const inputValue = parseFloat(e.target.value);
                            if (!isNaN(inputValue)) {
                              // Round to 1 decimal place and ensure minimum 0.1
                              const value = Math.max(0.1, Math.round(inputValue * 10) / 10);
                              updateQuantity(item.service.id, value, item.serviceType);
                            }
                          }
                        }}
                        className="w-14 h-6 text-xs text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        min="0.1"
                      />
                    ) : (
                      <span className="w-6 text-center text-xs">{item.quantity}</span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (updateQuantity) {
                          const increment = item.serviceType === 'kilo' ? 0.1 : 1;
                          const newValue = item.quantity + increment;
                          // Round to 1 decimal place to avoid floating point precision issues
                          const roundedValue = Math.round(newValue * 10) / 10;
                          updateQuantity(item.service.id, roundedValue, item.serviceType);
                        }
                      }}
                      className="h-6 w-6 p-0"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (removeFromOrder) {
                          removeFromOrder(item.service.id, item.serviceType);
                        }
                      }}
                      className="h-6 w-6 p-0 text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}

              {/* Dynamic Items */}
              {dynamicItems.map((item, index) => (
                <div key={`dynamic-${item.id}-${index}`} className="flex items-center justify-between p-1.5 sm:p-2 bg-accent/10 border border-accent/30 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-medium text-foreground truncate">{item.itemName}</h5>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span>{item.unitType === 'kilo' ? `${item.quantity.toFixed(1)} lb` : `${item.quantity} ud.`} × RD$</span>
                      {updateDynamicPrice ? (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) => {
                            const parsed = parseFloat(e.target.value);
                            updateDynamicPrice(index, Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
                          }}
                          aria-label={`Precio de ${item.itemName}`}
                          className="h-7 w-24 rounded-[8px] border-primary bg-background px-2 text-xs font-medium text-foreground"
                        />
                      ) : (
                        <span>{item.price.toLocaleString('es-DO')}</span>
                      )}
                      <span className="ml-auto font-semibold text-foreground">
                        RD${(item.price * item.quantity).toLocaleString('es-DO')}
                      </span>
                    </div>
                    <p className="text-[11px] text-pos-success mt-0.5">
                      Listo: {calculateDynamicItemFinishDate ? formatDate(calculateDynamicItemFinishDate(item, dropOffDate)) : '-'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <Badge variant="outline" className="text-xs bg-accent/20 text-accent-foreground border-accent/40">
                      Personalizado
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (removeDynamicItem) {
                          removeDynamicItem(index);
                        }
                      }}
                      className="h-6 w-6 p-0 text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator className="mb-2 sm:mb-3" />

          {/* Discount Section */}
          {currentStore?.enable_points && (
            <div className="space-y-2 mb-3">
              <Label className="text-xs sm:text-sm font-medium">Descuento (Opcional)</Label>
              <Tabs value={discountType} onValueChange={(v) => handleDiscountTypeChange(v as 'custom' | 'points')}>
                <TabsList className="grid w-full grid-cols-2 h-8">
                  <TabsTrigger value="custom" className="flex items-center gap-1 text-xs">
                    <Percent className="h-3 w-3" />
                    Personalizado
                  </TabsTrigger>
                  <TabsTrigger value="points" className="flex items-center gap-1 text-xs" disabled={!hasPoints || !isOnline}>
                    <Gift className="h-3 w-3" />
                    Puntos {hasPoints && `(${pointsAvailable})`}
                  </TabsTrigger>
                </TabsList>
                {!isOnline && (
                  <p className="mt-1 text-xs text-muted-foreground">El canje de puntos no está disponible sin conexión</p>
                )}
                <TabsContent value="custom" className="space-y-1 mt-2">
                  <Input
                    type="number"
                    value={customDiscount}
                    onChange={(e) => handleCustomDiscountChange(e.target.value)}
                    placeholder="Ingresa el descuento (RD$)"
                    className="text-center h-8 text-sm"
                    min={0}
                    max={subtotal}
                  />
                  {discountError && (
                    <p className="text-xs text-destructive">El descuento no puede superar el total a pagar</p>
                  )}
                </TabsContent>
                <TabsContent value="points" className="space-y-1 mt-2">
                  {hasPoints ? (
                    <>
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span>Puntos disponibles: {pointsAvailable}</span>
                        <span>1 punto = RD$100</span>
                      </div>
                      <Input
                        type="number"
                        value={pointsToRedeem}
                        onChange={(e) => handlePointsToRedeemChange(e.target.value)}
                        placeholder="Cantidad de puntos"
                        className="text-center h-8 text-sm"
                        min={0}
                        max={pointsAvailable}
                      />
                      {pointsError && (
                        <p className="text-xs text-destructive">¡Puntos insuficientes! Máximo: {pointsAvailable} puntos</p>
                      )}
                      {parseFloat(pointsToRedeem) > 0 && !pointsError && (
                        <p className="text-xs text-pos-success text-center">
                          Descuento: RD${formatCurrency(parseFloat(pointsToRedeem) * 100)}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs sm:text-sm text-muted-foreground text-center py-2">
                      El cliente aún no tiene puntos
                    </p>
                  )}
                </TabsContent>
              </Tabs>
              <Separator />
            </div>
          )}

          {/* Price Summary */}
          <div className="space-y-1.5 rounded-[10px] border border-border bg-background/60 p-3 mb-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span className="font-medium text-foreground tabular-nums">RD${subtotal.toLocaleString('es-DO')}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Descuento:</span>
                <span className="font-medium text-pos-success tabular-nums">-RD${formatCurrency(discountAmount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-lg font-bold text-foreground">
              <span>Total:</span>
              <span className="text-primary tabular-nums">RD${totalAmount.toLocaleString('es-DO')}</span>
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="space-y-1 sm:space-y-2">
            <label className="text-sm font-medium text-foreground">Método de Pago</label>
            <div className="grid grid-cols-3 gap-1 sm:gap-2">
              {paymentMethods.map((method) => {
                const IconComponent = method.icon;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedPaymentMethod(method.id)}
                    className={`flex flex-col items-center p-2 sm:p-3 rounded-lg border-2 transition-all ${
                      selectedPaymentMethod === method.id
                        ? `border-primary ${method.color} text-white`
                        : 'border-border bg-card text-foreground hover:border-primary/40'
                    }`}
                  >
                    <IconComponent className="h-4 w-4 sm:h-5 sm:w-5 mb-1" />
                    <span className="text-xs font-medium">{method.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            {onClearOrder && (
              <Button
                type="button"
                variant="outline"
                className="rounded-[10px]"
                onClick={() => {
                  setCustomDiscount('');
                  setPointsToRedeem('');
                  onClearOrder();
                }}
                disabled={isProcessing || isPaymentStarted}
              >
                Limpiar
              </Button>
            )}
            <Button
              type="button"
              className="flex-1 rounded-[10px] font-semibold"
              onClick={() => handlePaymentClick(selectedPaymentMethod)}
              disabled={isProcessing || isPaymentStarted || pointsError || discountError}
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {isProcessing || isPaymentStarted ? 'Procesando...' : 'Crear pedido'}
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full mt-2 rounded-[10px] text-primary border-primary/40 hover:bg-pos-highlight/20 text-sm"
            onClick={handleDraftClick}
            disabled={isProcessing || isPaymentStarted || pointsError || discountError}
          >
            <Clock className="h-4 w-4 mr-2" />
            Pagar Después
          </Button>
        </CardContent>
        </Card>
      </div>
    </div>
  );
};
