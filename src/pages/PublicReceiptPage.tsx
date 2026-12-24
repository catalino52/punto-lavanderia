import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Receipt, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { WhatsAppDataHelper } from '@/integrations/whatsapp/data-helper';
import { StoreInfo } from '@/integrations/whatsapp/types';
import { CustomerPointsCard } from '@/components/customers/CustomerPointsCard';
import { PageLoading } from '@/components/ui/loading-spinner';

interface OrderData {
  id: string;
  customer_name: string;
  customer_phone: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  execution_status: string;
  payment_status: string;
  payment_method: string;
  payment_amount?: number;
  cash_received?: number;
  points_earned?: number;
  discount_amount?: number;
  points_redeemed?: number;
  order_date: string;
  estimated_completion: string;
  created_at: string;
  updated_at: string;
  order_items: Array<{
    service_name: string;
    service_price: number;
    quantity: number;
    line_total: number;
    service_type: string;
    weight_kg?: number;
    category?: string;
    item_type?: 'service' | 'product';
  }>;
}

export const PublicReceiptPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<OrderData | null>(null);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) {
        setError('No se encontró el número de pedido');
        setLoading(false);
        return;
      }

      try {
        // Use the public function to get receipt data
        const { data: receiptResponse, error: receiptError } = await supabase
          .rpc('get_receipt_data', { order_id_param: orderId });

        if (receiptError) {
          throw receiptError;
        }

        if (!receiptResponse || !receiptResponse.order) {
          setError('Pedido no encontrado');
          setLoading(false);
          return;
        }

        // Extract order data
        const orderData = {
          ...receiptResponse.order,
          order_items: receiptResponse.order_items || []
        };

        setOrder(orderData);
        
        // Set store information from the response
        if (receiptResponse.store) {
          setStoreInfo({
            name: receiptResponse.store.name || 'Punto Lavandería',
            address: receiptResponse.store.address || 'Dirección no configurada',
            phone: receiptResponse.store.phone || 'Teléfono no configurado',
            enable_qr: receiptResponse.store.enable_qr || false,
            enable_points: receiptResponse.store.enable_points || false,
          });
        } else {
          // Fallback store info if no store data found
          setStoreInfo({
            name: 'Punto Lavandería',
            address: 'Dirección no configurada',
            phone: 'Teléfono no configurado',
            enable_qr: false,
            enable_points: false,
          });
        }
      } catch (err) {
        console.error('Error fetching order:', err);
        setError('No se pudieron cargar los datos del pedido');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-DO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-DO', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const maskPhoneNumber = (phoneNumber: string) => {
    if (!phoneNumber || phoneNumber.length < 8) {
      return phoneNumber;
    }
    
    // Remove any non-digit characters for processing
    const digits = phoneNumber.replace(/\D/g, '');
    
    if (digits.length < 8) {
      return phoneNumber;
    }
    
    // Keep first 2-3 digits and last 2-3 digits, mask 4 digits in the middle
    const start = digits.slice(0, Math.ceil((digits.length - 4) / 2));
    const end = digits.slice(-(Math.floor((digits.length - 4) / 2)));
    const masked = start + '****' + end;
    
    return masked;
  };

  // Helper function to calculate price per kg safely
  // const calculatePricePerKg = (order: OrderData): number | null => {
  //   if (!order.order_items || order.order_items.length === 0) {
  //     return null;
  //   }
    
  //   const totalWeight = order.order_items.reduce(
  //     (total, item) => total + (item.weight_kg || item.quantity || 0), 
  //     0
  //   );
    
  //   if (totalWeight === 0) {
  //     return null;
  //   }
    
  //   return Math.round(order.subtotal / totalWeight);
  // };

  if (loading) {
    return <PageLoading text="Cargando recibo digital..." />;
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="w-full max-w-md mx-4 bg-card border border-border rounded-[14px] p-6">
          <div className="text-center">
            <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Recibo no encontrado</h2>
            <p className="text-muted-foreground">{error || 'No se encontró un pedido con ese número.'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground py-3 sm:py-6 flex items-start justify-center px-2">
      <div className="w-full max-w-md mx-auto">
        {/* Tarjeta del recibo */}
        <div id="receipt-content" className="bg-card border border-border rounded-[14px] overflow-hidden shadow-sm receipt-print thermal-receipt mx-auto">
          {/* Encabezado de la sucursal */}
          <div className="bg-card p-4 text-center border-b border-border receipt-section">
            <div 
              className="w-16 h-16 bg-accent rounded-full mx-auto mb-3 flex items-center justify-center no-print"
              aria-label={storeInfo?.name ? `${storeInfo.name} logo` : 'Logo de sucursal'}
              role="img"
            >
              <Receipt className="h-8 w-8 text-primary" />
            </div>
            
            <h1 className="text-lg sm:text-xl font-bold text-foreground mb-1 print-text bold center">
              {storeInfo?.name || 'Punto Lavandería'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mb-1 print-text center">
              {storeInfo?.address || 'Dirección no configurada'}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4 print-text center">
              Tel: {storeInfo?.phone || 'Teléfono no configurado'}
            </p>

            {/* Código QR de pago */}
            {storeInfo?.enable_qr && (
              <div className="mb-4">
                <img 
                  src="/qrcode.png" 
                  alt="Código QR de pago" 
                  className="w-32 h-32 mx-auto border border-border rounded qr-print center"
                  onError={(e) => {
                    const target = e.target as HTMLElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent) {
                      parent.style.display = 'none';
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground mt-2 print-text center">
                  Escanea el código QR para pago digital
                </p>
              </div>
            )}

            {/* ID del pedido */}
            <div className="bg-muted px-3 py-2 rounded-[10px] text-center mb-2">
              <p className="text-sm font-medium text-foreground">
                Pedido: #{orderId}
              </p>
            </div>

            {/* Datos del cliente */}
            <div className="text-center space-y-1">
              <p className="text-sm">
                <span className="text-muted-foreground">Cliente:</span>{' '}
                <span className="font-medium text-foreground">{order.customer_name}</span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Teléfono:</span>{' '}
                <span className="font-medium text-foreground">{maskPhoneNumber(order.customer_phone)}</span>
              </p>
            </div>

            {/* Servicio principal */}
            <div className="mt-3 sm:mt-4 text-center">
              <p className="text-base sm:text-lg font-bold text-foreground mb-1">
                {order.order_items[0]?.service_name || 'Servicio de Lavandería'}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                ({order.order_items[0]?.service_name?.toUpperCase() || 'LAVADO REGULAR'})
              </p>
            </div>
          </div>

          {/* Estado del servicio */}
          <div className="bg-card p-4 border-b border-border">
            <div className="flex justify-between items-center mb-3 sm:mb-4 gap-2">
              <h2 className="text-base sm:text-lg font-semibold text-foreground">ESTADO DEL SERVICIO</h2>
              <span className="bg-pos-success text-white px-2.5 py-1 rounded-[8px] text-xs font-medium whitespace-nowrap">
                {order.execution_status === 'completed' ? 'Entregado' : 
                 order.execution_status === 'ready_for_pickup' ? 'Listo para entregar' :
                 order.execution_status === 'in_progress' ? 'En proceso' : 'En cola'}
              </span>
            </div>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Recibido</span>
                <span className="text-foreground/80">{formatDate(order.order_date)}, {formatTime(order.order_date)}</span>
              </div>
              
              {order.updated_at && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-pos-success italic">Última actualización</span>
                  <span className="text-pos-success italic">{formatDate(order.updated_at)}, {formatTime(order.updated_at)}</span>
                </div>
              )}
              
              <div className="border-t border-dashed border-border pt-3">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-muted-foreground">{order.execution_status === 'completed' ? 'Entregado' : 'Listo estimado'}</span>
                  <span className="text-foreground/80">
                    {order.execution_status === 'completed' ? 
                      `${formatDate(order.updated_at || order.order_date)}, ${formatTime(order.updated_at || order.order_date)}` :
                      `${formatDate(order.estimated_completion || order.order_date)}, ${formatTime(order.estimated_completion || order.order_date)}`
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Detalle de transacción */}
          <div className="p-4">
            <div
              className="flex justify-between items-center cursor-pointer mb-3 sm:mb-4"
              onClick={() => setShowDetails(!showDetails)}
            >
              <h2 className="text-base sm:text-lg font-semibold text-foreground">Detalle de Transacción</h2>
              {showDetails ? (
                <ChevronUp className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Estado de pago</span>
                <span className="text-pos-success font-medium">
                  {order.payment_status === 'completed' ? 'PAGADO' : 
                   order.payment_status === 'down_payment' ? 'ABONO (PENDIENTE)' : 'PENDIENTE'}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-muted-foreground">Método de pago</span>
                <span className="text-primary font-medium">
                  {order.payment_method === 'cash' ? 'EFECTIVO' :
                   order.payment_method === 'transfer' ? 'TRANSFERENCIA' :
                   order.payment_method === 'qris' ? 'QR / TARJETA' :
                   order.payment_method?.toUpperCase() || 'EFECTIVO'}
                  {order.payment_status === 'down_payment' && ' (ABONO)'}
                </span>
              </div>

              {storeInfo?.enable_points && order.points_redeemed && order.points_redeemed > 0 && (
                <div className="flex justify-between items-center bg-accent -mx-3 px-3 py-2 rounded">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-primary fill-primary" />
                    <span className="text-foreground font-medium">Puntos canjeados</span>
                  </div>
                  <span className="text-primary font-bold tabular-nums">
                    -{order.points_redeemed} pts (RD${((order.points_redeemed || 0) * 100).toLocaleString('es-DO')})
                  </span>
                </div>
              )}

              {storeInfo?.enable_points && order.payment_status === 'completed' && order.points_earned && order.points_earned > 0 && (
                <div className="flex justify-between items-center bg-pos-warning/15 -mx-3 px-3 py-2 rounded">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-pos-warning fill-pos-warning" />
                    <span className="text-foreground font-medium">Puntos ganados</span>
                  </div>
                  <span className="text-pos-warning font-bold">
                    +{order.points_earned} pts
                  </span>
                </div>
              )}

              {order.payment_method === 'cash' && order.cash_received && order.payment_status === 'completed' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Efectivo recibido</span>
                    <span className="text-foreground font-medium tabular-nums">
                      RD${order.cash_received.toLocaleString('es-DO')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Devuelta</span>
                    <span className="text-pos-success font-medium tabular-nums">
                      RD${(order.cash_received - order.total_amount).toLocaleString('es-DO')}
                    </span>
                  </div>
                </>
              )}
            </div>

            {showDetails && (
              <div className="mt-4 space-y-4 border-t border-border pt-4">
                {order.order_items.filter(item => item.item_type !== 'product').length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-medium text-foreground mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 bg-primary rounded"></span>
                      Servicios:
                    </h3>
                    {order.order_items
                      .filter(item => item.item_type !== 'product')
                      .map((item, index) => (
                      <div key={`service-${index}`} className="border-b border-border pb-3">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">
                              {item.weight_kg ? `${item.weight_kg} lb` : `${item.quantity}x`} ({item.service_name})
                            </p>
                            <p className="text-primary text-sm tabular-nums">RD${item.service_price.toLocaleString('es-DO')}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-foreground tabular-nums">
                              RD${item.line_total.toLocaleString('es-DO')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {order.order_items.filter(item => item.item_type === 'product').length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-medium text-foreground mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 bg-primary rounded"></span>
                      Productos y Artículos:
                    </h3>
                    {order.order_items
                      .filter(item => item.item_type === 'product')
                      .map((item, index) => (
                      <div key={`product-${index}`} className="border-b border-border pb-3 bg-muted/40 p-2 rounded">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">
                              {item.quantity}x {item.service_name}
                            </p>
                            <p className="text-primary text-sm tabular-nums">RD${item.service_price.toLocaleString('es-DO')}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-foreground tabular-nums">
                              RD${item.line_total.toLocaleString('es-DO')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Resumen de precios */}
            <div className="mt-4 space-y-2 text-sm border-t border-dashed border-border pt-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="text-foreground tabular-nums">RD${order.subtotal.toLocaleString('es-DO')}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-muted-foreground">Descuento</span>
                <span className="text-foreground tabular-nums">
                  {order.discount_amount && order.discount_amount > 0
                    ? `-RD$${order.discount_amount.toLocaleString('es-DO')}`
                    : 'RD$0'}
                </span>
              </div>
              
              <div className="border-t border-dashed border-border pt-2">
                <div className="flex justify-between font-semibold">
                  <span className="text-foreground">Total</span>
                  <span className="text-foreground tabular-nums">RD${order.total_amount.toLocaleString('es-DO')}</span>
                </div>
              </div>
              
              {(order.payment_status === 'down_payment' || (order.payment_amount && order.payment_amount < order.total_amount)) && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Abono pagado</span>
                    <span className="text-pos-warning font-medium tabular-nums">
                      RD${(order.payment_amount || 0).toLocaleString('es-DO')}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Saldo pendiente</span>
                    <span className="text-destructive font-medium tabular-nums">
                      RD${((order.total_amount || 0) - (order.payment_amount || 0)).toLocaleString('es-DO')}
                    </span>
                  </div>
                </>
              )}
              
              {order.payment_method === 'cash' && order.payment_status === 'completed' && order.cash_received && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pagado</span>
                    <span className="text-foreground tabular-nums">
                      RD${order.cash_received.toLocaleString('es-DO')}
                    </span>
                  </div>
                  
                  <div className="border-t border-dashed border-border pt-2">
                    <div className="flex justify-between font-semibold text-lg">
                      <span className="text-foreground">Devuelta</span>
                      <span className="text-pos-success tabular-nums">
                        RD${Math.max(0, order.cash_received - order.total_amount).toLocaleString('es-DO')}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-dashed border-border text-sm text-muted-foreground space-y-1">
              <div className="flex justify-between items-center gap-2">
                <span className="italic">{order.payment_status === 'completed' ? 'Pagado' : 'Pendiente de pago'}</span>
                {order.payment_status === 'completed' && (
                  <span className="text-pos-success italic">
                    {formatDate(order.updated_at)}, {formatTime(order.updated_at)}
                  </span>
                )}
              </div>
              <div className="italic">
                Toca &quot;Detalle de Transacción&quot; para ver los artículos del servicio
              </div>
            </div>
          </div>

          {storeInfo?.enable_points && order.payment_status === 'completed' && (
            <div className="p-4 border-t border-border">
              <CustomerPointsCard
                customerPhone={order.customer_phone}
                showTransactions={false}
                compact={true}
              />
              <p className="text-xs text-muted-foreground text-center mt-2">
                Los puntos pueden usarse para descuentos en próximas compras
              </p>
            </div>
          )}

          {/* Notas y condiciones */}
          <div className="p-4 bg-muted/50 border-t border-border">
            <h3 className="text-sm font-semibold text-foreground mb-2">Notas y condiciones</h3>
            <div className="text-xs text-muted-foreground space-y-1.5">
              <p><strong>CONDICIONES:</strong></p>
              <p>1. Prendas que destiñan no son responsabilidad de la lavandería.</p>
              <p>2. Reclamos se atienden dentro de las 24 horas posteriores a la entrega.</p>
              <p>3. Ropa no retirada en un plazo de 30 días queda bajo responsabilidad del cliente.</p>
              <p className="mt-3 text-center italic">¡Gracias por preferirnos!</p>
            </div>
          </div>

          <div className="p-3 bg-muted text-center">
            <p className="text-xs text-muted-foreground">Powered by {storeInfo?.name || 'Punto Lavandería'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
