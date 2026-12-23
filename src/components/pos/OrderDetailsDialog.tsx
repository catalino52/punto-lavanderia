import React from 'react';
import { Calendar, User, Phone, CreditCard, AlertTriangle, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatDateLong, isDateOverdue } from '@/lib/utils';
import { POINTS_TO_CURRENCY_RATE } from '@/components/orders/PayLaterPaymentDialog';

interface OrderDetailsDialogProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderDetailsDialog: React.FC<OrderDetailsDialogProps> = ({
  order,
  isOpen,
  onClose,
}) => {
  const getExecutionStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-pos-success/15 text-pos-success border-pos-success/30';
      case 'in_progress': return 'bg-primary/15 text-primary border-primary/30';
      case 'in_queue': return 'bg-pos-warning/15 text-pos-warning border-pos-warning/30';
      case 'cancelled': return 'bg-destructive/15 text-destructive border-destructive/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getExecutionStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Completado';
      case 'in_progress': return 'En proceso';
      case 'in_queue': return 'En cola';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-pos-success/15 text-pos-success border-pos-success/30';
      case 'down_payment': return 'bg-pos-warning/15 text-pos-warning border-pos-warning/30';
      case 'pending': return 'bg-pos-warning/15 text-pos-warning border-pos-warning/30';
      case 'refunded': return 'bg-destructive/15 text-destructive border-destructive/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getPaymentStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Pagado';
      case 'down_payment': return 'Abono';
      case 'pending': return 'Pendiente';
      case 'refunded': return 'Reembolsado';
      default: return status;
    }
  };

  const getPaymentMethodDisplay = (method: string | null) => {
    if (!method) return 'No especificado';
    switch (method) {
      case 'cash': return 'Efectivo';
      case 'qris': return 'QR';
      case 'transfer': return 'Transferencia';
      default: return method;
    }
  };

  const isOrderOverdue = (order: any) => {
    return order.estimated_completion && 
           order.execution_status !== 'completed' && 
           isDateOverdue(order.estimated_completion);
  };

  if (!order) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-[90vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Detalle del Pedido</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6">
          {/* Order Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Pedido #{order.id.slice(-8).toUpperCase()}
              </h2>
              <p className="text-muted-foreground flex items-center mt-1 text-sm">
                <Calendar className="h-4 w-4 mr-2" />
                {formatDateLong(order.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className={getExecutionStatusColor(order.execution_status)}>
                <span className="hidden sm:inline">Estado: </span>{getExecutionStatusLabel(order.execution_status)}
              </Badge>
              <Badge variant="outline" className={getPaymentStatusColor(order.payment_status)}>
                <span className="hidden sm:inline">Pago: </span>{getPaymentStatusLabel(order.payment_status)}
              </Badge>
              {isOrderOverdue(order) && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Atrasado
                </Badge>
              )}
            </div>
          </div>

          <Separator />

          {/* Customer Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center text-base sm:text-lg text-foreground">
                <User className="h-4 w-4 mr-2" />
                Información del Cliente
              </h3>
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm sm:text-base">{order.customer_name}</p>
                <p className="text-muted-foreground flex items-center text-sm sm:text-base">
                  <Phone className="h-4 w-4 mr-2" />
                  {order.customer_phone}
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center text-base sm:text-lg text-foreground">
                <Calendar className="h-4 w-4 mr-2" />
                Fechas
              </h3>
              <div className="space-y-2">
                <div className="text-sm sm:text-base">
                  <span className="font-medium text-muted-foreground">Recibido: </span>
                  <span>
                    {order.order_date ? formatDateLong(order.order_date) : formatDateLong(order.created_at)}
                  </span>
                </div>
                <div className="text-sm sm:text-base">
                  <span className="font-medium text-muted-foreground">Entrega Est.: </span>
                  <span className={`${isOrderOverdue(order) ? 'text-destructive font-medium' : ''}`}>
                    {order.estimated_completion ? formatDateLong(order.estimated_completion) : 'No especificado'}
                  </span>
                  {isOrderOverdue(order) && (
                    <AlertTriangle className="h-3 w-3 inline ml-1 text-destructive" />
                  )}
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Payment Information */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="font-semibold flex items-center text-base sm:text-lg text-foreground">
              <CreditCard className="h-4 w-4 mr-2" />
              Información de Pago
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Estado: </span>
                  <Badge variant="outline" className={getPaymentStatusColor(order.payment_status)}>
                    {getPaymentStatusLabel(order.payment_status)}
                  </Badge>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Método: </span>
                  <span className="text-sm sm:text-base">{getPaymentMethodDisplay(order.payment_method)}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Total: </span>
                  <div className="text-lg sm:text-xl font-bold text-primary">
                    RD${order.total_amount.toLocaleString('es-DO')}
                  </div>
                </div>
                {order.payment_amount && order.payment_amount !== order.total_amount && (
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Pagado: </span>
                    <div className="text-lg sm:text-xl font-semibold text-pos-success">
                      RD${order.payment_amount.toLocaleString('es-DO')}
                    </div>
                  </div>
                )}
              </div>
            </div>
            {order.payment_notes && (
              <div className="mt-3">
                <span className="text-sm font-medium text-muted-foreground">Notas: </span>
                <p className="text-sm sm:text-base mt-1">{order.payment_notes}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Order Items */}
          <div>
            <h3 className="font-semibold mb-3 sm:mb-4 text-base sm:text-lg text-foreground">Artículos del Pedido</h3>
            <div className="space-y-3 sm:space-y-4">
              {order.order_items?.map((item: any, index: number) => (
                <div key={index} className="p-3 sm:p-4 bg-muted/50 rounded-lg border border-border/60">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-2">
                        <h4 className="font-medium text-sm sm:text-base text-foreground">{item.service_name}</h4>
                        {item.service_type && (
                          <Badge variant="outline" className="text-xs w-fit">
                            {item.service_type}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs sm:text-sm text-muted-foreground space-y-1">
                        {/* Basic pricing info */}
                        <p>RD${item.service_price.toLocaleString('es-DO')} × {item.quantity}</p>

                        {/* Service type specific details */}
                        {item.service_type === 'kilo' && item.weight_kg && (
                          <p>Peso: {item.weight_kg} kg</p>
                        )}

                        {item.service_type === 'combined' && (
                          <div className="space-y-1">
                            {item.weight_kg && <p>Peso: {item.weight_kg} kg</p>}
                            {item.unit_items && item.unit_items.length > 0 && (
                              <div>
                                <p className="font-medium">Artículos por unidad:</p>
                                <div className="ml-2 space-y-1">
                                  {item.unit_items.map((unitItem: any, unitIndex: number) => (
                                    <p key={unitIndex} className="text-xs">
                                      • {unitItem.item_name}: {unitItem.quantity} × RD${unitItem.price_per_unit.toLocaleString('es-DO')}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {item.service_type === 'unit' && item.unit_items && item.unit_items.length > 0 && (
                          <div>
                            <p className="font-medium">Artículos por unidad:</p>
                            <div className="ml-2 space-y-1">
                              {item.unit_items.map((unitItem: any, unitIndex: number) => (
                                <p key={unitIndex} className="text-xs">
                                  • {unitItem.item_name}: {unitItem.quantity} × RD${unitItem.price_per_unit.toLocaleString('es-DO')}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {item.estimated_completion && (
                          <p className="text-xs">
                            Listo: {formatDateLong(item.estimated_completion)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right sm:text-left sm:min-w-0">
                      <p className="font-semibold text-sm sm:text-base text-foreground">RD${item.line_total.toLocaleString('es-DO')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Order Summary */}
          <div className="space-y-2 sm:space-y-3 bg-muted/40 p-3 sm:p-4 rounded-lg border border-border/60">
            <div className="flex justify-between text-sm sm:text-base">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>RD${(order.subtotal || order.total_amount).toLocaleString('es-DO')}</span>
            </div>
            
            {/* Points Redeemed */}
            {order.points_redeemed && order.points_redeemed > 0 && (
              <div className="flex justify-between items-center text-sm sm:text-base bg-pos-highlight/20 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 rounded">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-primary fill-primary" />
                  <span className="text-primary font-medium">Puntos Canjeados:</span>
                </div>
                <span className="text-primary font-semibold">
                  -{order.points_redeemed} pts (-RD${(order.discount_amount || order.points_redeemed * POINTS_TO_CURRENCY_RATE).toLocaleString('es-DO')})
                </span>
              </div>
            )}
            
            {/* Discount if any (without points) */}
            {order.discount_amount && order.discount_amount > 0 && !order.points_redeemed && (
              <div className="flex justify-between text-sm sm:text-base">
                <span className="text-muted-foreground">Descuento:</span>
                <span className="text-pos-success">-RD${order.discount_amount.toLocaleString('es-DO')}</span>
              </div>
            )}
            
            <div className="flex justify-between text-lg sm:text-xl font-bold border-t border-border pt-2 text-foreground">
              <span>Total:</span>
              <span>RD${order.total_amount.toLocaleString('es-DO')}</span>
            </div>
            
            {/* Points Earned */}
            {order.points_earned && order.points_earned > 0 && (
              <div className="flex justify-between items-center text-sm sm:text-base bg-accent/15 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 rounded mt-2">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-accent-foreground fill-accent-foreground" />
                  <span className="text-accent-foreground font-medium">Puntos Ganados:</span>
                </div>
                <span className="text-accent-foreground font-semibold">
                  +{order.points_earned} pts
                </span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
