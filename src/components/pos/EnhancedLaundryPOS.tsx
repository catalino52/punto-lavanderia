import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Clock, CreditCard, User, ShoppingCart, CheckCircle, X, CheckCircle2, ArrowDown, ChevronDown, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatPhoneRD, capitalizeWords } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useCustomers } from '@/hooks/useCustomers';
import { useCreateOrderWithNotifications as useCreateOrder, UnitItem, CreateOrderData } from '@/hooks/useOrdersWithNotifications';
import { toast } from 'sonner';
import { useServices, useSeedDefaultServices } from '@/hooks/useServices';
import { useStore } from '@/contexts/StoreContext';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { queueOfflineOrder, OfflineSessionExpiredError, usePendingOrders } from '@/hooks/useOfflineOrderQueue';
import { buildReceiptDataFromLocalOrder, type LocalReceiptData } from '@/lib/printUtils';
import { EnhancedOrderItem, DynamicOrderItemData } from './orderTypes';
import { getJakartaNow, buildOrderItems, validateOrderReadiness, ORDER_ERROR_TOAST_STYLE } from './orderPayload';
import { InlineServiceSelector, Service as CatalogService, DynamicItem } from './InlineServiceSelector';
import { FloatingOrderSummary } from './FloatingOrderSummary';
import { CashPaymentDialog } from './CashPaymentDialog';
import { OrderSuccessDialog } from './OrderSuccessDialog';
import { ThermalPrintDialog } from '@/components/thermal/ThermalPrintDialog';
import { SectionLoading } from '@/components/ui/loading-spinner';

export const EnhancedLaundryPOS = () => {
  const [currentOrder, setCurrentOrder] = useState<EnhancedOrderItem[]>([]);
  const [dynamicItems, setDynamicItems] = useState<DynamicOrderItemData[]>([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isSelectingCustomer, setIsSelectingCustomer] = useState(false);
  const [showCashPaymentDialog, setShowCashPaymentDialog] = useState(false);
  const [showOrderSuccessDialog, setShowOrderSuccessDialog] = useState(false);
  const [showThermalPrintDialog, setShowThermalPrintDialog] = useState(false);
  const [lastCreatedOrder, setLastCreatedOrder] = useState<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    paymentMethod: string;
    customerName: string;
    whatsAppSent: boolean;
    pointsEarned?: number;
    pointsRedeemed?: number;
    discountAmount?: number;
  } | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [pointsRedeemed, setPointsRedeemed] = useState(0);
  const [dropOffDate, setDropOffDate] = useState(getJakartaNow);
  // Collapsed until customer info is complete, then auto-expands - no point
  // showing the service list before there's a customer to attach it to.
  const [isServiceSectionExpanded, setIsServiceSectionExpanded] = useState(false);
  const [isQueuingOffline, setIsQueuingOffline] = useState(false);
  const [offlineReceiptData, setOfflineReceiptData] = useState<LocalReceiptData | null>(null);

  const navigate = useNavigate();
  const { customers, searchCustomers, getCustomerByPhone, loading: customersLoading } = useCustomers();
  const createOrderMutation = useCreateOrder();
  const { currentStore } = useStore();
  const isOnline = useOnlineStatus();
  const pendingOfflineOrders = usePendingOrders(currentStore?.store_id);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const serviceSectionRef = useRef<HTMLDivElement>(null);

  // Queues an order locally to sync automatically once connectivity
  // returns. Points redemption is never part of the offline path (see docs
  // on offline order creation): the field is stripped here, not just
  // zeroed, so an offline order can never carry a stale redemption the
  // sync worker would otherwise have to reconcile against a balance it has
  // no live read on.
  const queueOrderOffline = async (orderData: CreateOrderData): Promise<{ id: string; points_earned?: number }> => {
    if (!currentStore?.enable_offline_mode) {
      toast.error('❌ La sucursal no tiene activado el modo sin conexión. Conéctate a internet para crear el pedido.', {
        style: ORDER_ERROR_TOAST_STYLE,
      });
      throw new Error('OFFLINE_MODE_DISABLED');
    }

    setIsQueuingOffline(true);
    try {
      const { points_redeemed, ...offlinePayload } = orderData;
      const localId = await queueOfflineOrder(currentStore.store_id, offlinePayload);

      setOfflineReceiptData(
        buildReceiptDataFromLocalOrder(localId, offlinePayload, {
          name: currentStore.store_name,
          address: currentStore.store_address,
          phone: currentStore.store_phone,
          enable_qr: currentStore.enable_qr,
        })
      );

      toast.success('Pedido guardado sin conexión: se sincronizará automáticamente al recuperar internet', {
        duration: 4000,
      });

      return { id: localId, points_earned: 0 };
    } catch (error) {
      if (error instanceof OfflineSessionExpiredError) {
        toast.error(`❌ ${error.message}`, { style: ORDER_ERROR_TOAST_STYLE });
      } else {
        // Any other failure (e.g. an IndexedDB write/quota error) means the
        // order was neither queued nor created - staff must be told, not
        // just left with a dialog that quietly closes.
        toast.error('❌ No se pudo guardar el pedido sin conexión. Inténtalo de nuevo.', {
          style: ORDER_ERROR_TOAST_STYLE,
        });
      }
      throw error;
    } finally {
      setIsQueuingOffline(false);
    }
  };

  // Routes an order through the normal online mutation, or - only when this
  // store has opted in - queues it locally instead. `navigator.onLine` can
  // report true while the device has no real route to the internet, so a
  // failed online attempt still falls back to the offline queue rather
  // than surfacing a lost order.
  const submitOrder = async (orderData: CreateOrderData): Promise<{ id: string; points_earned?: number }> => {
    if (isOnline) {
      try {
        return await createOrderMutation.mutateAsync(orderData);
      } catch (error) {
        if (!currentStore?.enable_offline_mode) {
          throw error;
        }
        return queueOrderOffline(orderData);
      }
    }

    return queueOrderOffline(orderData);
  };

  // Load services from our service management system
  const { data: servicesData, isLoading: servicesLoading, error: servicesError } = useServices();
  const seedDefaultServices = useSeedDefaultServices();

  // Helper function to calculate finish date based on service duration
  const calculateFinishDate = (service: any, startDate: Date = dropOffDate) => {
    const finishDate = new Date(startDate);
    
    if (service.durationUnit === 'hours') {
      finishDate.setHours(finishDate.getHours() + service.durationValue);
    } else if (service.durationUnit === 'days') {
      finishDate.setDate(finishDate.getDate() + service.durationValue);
    }
    
    return finishDate;
  };

  // Calculate finish date for dynamic items
  const calculateDynamicItemFinishDate = (item: DynamicOrderItemData, startDate: Date = dropOffDate) => {
    const finishDate = new Date(startDate);
    
    if (item.durationUnit === 'hours') {
      finishDate.setHours(finishDate.getHours() + item.durationValue);
    } else if (item.durationUnit === 'days') {
      finishDate.setDate(finishDate.getDate() + item.durationValue);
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

  // Live lookup of "what's already in the cart" for the service cards' steppers,
  // keyed the same way as the card's own quantity request.
  const quantities = React.useMemo(() => {
    const map: Record<string, number> = {};
    currentOrder.forEach(item => {
      if (item.serviceType === 'unit' || item.serviceType === 'kilo') {
        map[`${item.service.id}-${item.serviceType}`] = item.quantity;
      }
    });
    return map;
  }, [currentOrder]);

  // Get total price including both regular and dynamic items
  const getTotalPrice = () => {
    const regularItemsTotal = currentOrder.reduce((sum, item) => sum + item.totalPrice, 0);
    const dynamicItemsTotal = dynamicItems.reduce((sum, item) => sum + item.totalPrice, 0);
    return regularItemsTotal + dynamicItemsTotal;
  };

  // Get the estimated completion time for the entire order
  const getOrderCompletionTime = () => {
    if (currentOrder.length === 0 && dynamicItems.length === 0) return null;
    
    let longestDate = new Date();

    // Check regular service items
    if (currentOrder.length > 0) {
      const longestService = currentOrder.reduce((longest, item) => {
        const currentFinish = calculateFinishDate(item.service);
        const longestFinish = longest ? calculateFinishDate(longest.service) : new Date();
        return currentFinish > longestFinish ? item : longest;
      }, currentOrder[0]);
      longestDate = calculateFinishDate(longestService.service);
    }

    // Check dynamic items
    if (dynamicItems.length > 0) {
      const longestDynamicDate = dynamicItems.reduce((longest, item) => {
        const currentFinish = calculateDynamicItemFinishDate(item);
        return currentFinish > longest ? currentFinish : longest;
      }, longestDate);
      
      if (longestDynamicDate > longestDate) {
        longestDate = longestDynamicDate;
      }
    }
    
    return longestDate;
  };

  // Search for customers when phone number changes
  useEffect(() => {
    const searchCustomer = async () => {
      const isFormFilled = customerPhone.length >= 3 && customerName.trim().length > 0;
      
      if (customerPhone.length >= 3 && !isSelectingCustomer && !isFormFilled) {
        await searchCustomers(customerPhone);
        setShowResults(true);
      } else if (!isSelectingCustomer) {
        setSearchResults([]);
        setShowResults(false);
      }
    };

    const debounceTimer = setTimeout(searchCustomer, 300);
    return () => clearTimeout(debounceTimer);
  }, [customerPhone, customerName, searchCustomers, isSelectingCustomer]);

  // Update search results when customers data changes
  useEffect(() => {
    const isFormFilled = customerPhone.length >= 3 && customerName.trim().length > 0;
    
    if (showResults && customerPhone.length >= 3 && !isSelectingCustomer && !isFormFilled && customers.length > 0) {
      setSearchResults(customers);
    } else if (isSelectingCustomer || isFormFilled) {
      setSearchResults([]);
    }
  }, [customers, showResults, customerPhone, customerName, isSelectingCustomer]);

  // Auto-expand the service section the moment customer info becomes
  // complete, and collapse it again if the form is cleared. Only reacts to
  // the readiness transition, so the user can still manually toggle it in
  // between without this fighting their choice.
  const isCustomerReady = Boolean(customerName && customerPhone);
  useEffect(() => {
    setIsServiceSectionExpanded(isCustomerReady);
  }, [isCustomerReady]);

  // Handle customer selection from search
  const handleCustomerSelect = (customer: any) => {
    setIsSelectingCustomer(true);
    setShowResults(false);
    setSearchResults([]);
    setCustomerPhone(customer.phone);
    setCustomerName(customer.name);
    
    setTimeout(() => {
      setIsSelectingCustomer(false);
    }, 500);
  };

  // Clear customer form - also clears the cart, since items added so far were
  // being built up for the customer that's now being cleared.
  const clearCustomerForm = () => {
    setCustomerPhone('');
    setCustomerName('');
    setSearchResults([]);
    setShowResults(false);
    setDropOffDate(getJakartaNow());
    setCurrentOrder([]);
    setDynamicItems([]);
    setDiscountAmount(0);
    setPointsRedeemed(0);
  };

  // Handle phone input blur
  const handlePhoneInputBlur = () => {
    setTimeout(() => {
      setShowResults(false);
      setSearchResults([]);
    }, 200);
  };

  // Confirm an add-to-cart with a short toast - the cart panel itself is
  // collapsed by default, so a silent state update is easy to miss.
  const notifyItemAdded = (itemName: string) => {
    toast.success(`${itemName} agregado al pedido`, {
      duration: 1600,
      className: 'border border-pos-success/30 bg-pos-success/10 text-foreground',
    });
  };

  // Set a service line to an absolute quantity, straight on the real cart -
  // the service card's stepper already computed the target value, including
  // add (0 -> positive) and remove (-> 0). No staging cart in between, and no
  // toast here: the live number on the card is its own feedback.
  const setServiceQuantity = (rawService: CatalogService, type: 'unit' | 'kilo', quantity: number) => {
    if (quantity <= 0) {
      removeServiceFromOrder(rawService.id, type);
      return;
    }

    const price = type === 'unit' ? rawService.price : (rawService.kiloPrice || 0);
    const service = {
      id: rawService.id,
      name: rawService.name,
      price,
      duration: rawService.duration,
      durationValue: rawService.durationValue,
      durationUnit: rawService.durationUnit,
      category: rawService.category,
      supportsKilo: rawService.supportsKilo,
      kiloPrice: rawService.kiloPrice,
    };

    setCurrentOrder(prev => {
      const existingItem = prev.find(item =>
        item.service.id === service.id &&
        item.serviceType === type
      );

      if (existingItem) {
        return prev.map(item =>
          item.service.id === service.id && item.serviceType === type
            ? {
                ...item,
                quantity,
                totalPrice: quantity * service.price,
                weight: type === 'kilo' ? quantity : item.weight
              }
            : item
        );
      } else {
        return [...prev, {
          service,
          quantity,
          serviceType: type,
          weight: type === 'kilo' ? quantity : undefined,
          totalPrice: quantity * service.price
        }];
      }
    });
  };

  // Add a composed custom item straight to the real cart
  const addCustomItemToOrder = (dynamicItem: DynamicItem) => {
    const newDynamicItem: DynamicOrderItemData = {
      id: dynamicItem.id,
      itemName: dynamicItem.itemName,
      duration: `${dynamicItem.durationValue} ${dynamicItem.durationUnit}`,
      durationValue: dynamicItem.durationValue,
      durationUnit: dynamicItem.durationUnit,
      price: dynamicItem.price,
      quantity: dynamicItem.quantity,
      totalPrice: dynamicItem.price * dynamicItem.quantity,
      unitType: dynamicItem.unitType,
    };

    setDynamicItems(prev => [...prev, newDynamicItem]);
    notifyItemAdded(dynamicItem.itemName);
  };

  // Remove item from order
  const removeFromOrder = (index: number) => {
    setCurrentOrder(prev => prev.filter((_, i) => i !== index));
  };

  // Remove dynamic item
  const removeDynamicItem = (index: number) => {
    setDynamicItems(prev => prev.filter((_, i) => i !== index));
  };

  // Update quantity for service item
  const updateQuantity = (serviceId: string, quantity: number, serviceType: 'unit' | 'kilo' | 'combined') => {
    setCurrentOrder(prev => prev.map(item => {
      if (item.service.id === serviceId && item.serviceType === serviceType) {
        const updatedItem = { ...item, quantity };
        updatedItem.totalPrice = item.service.price * quantity;
        return updatedItem;
      }
      return item;
    }));
  };

  // Update unit price directly from the order summary (cart)
  const updateServicePrice = (serviceId: string, price: number, serviceType: 'unit' | 'kilo' | 'combined') => {
    const safePrice = Math.max(0, Number.isFinite(price) ? price : 0);
    setCurrentOrder(prev => prev.map(item => {
      if (item.service.id === serviceId && item.serviceType === serviceType) {
        return {
          ...item,
          service: { ...item.service, price: safePrice },
          totalPrice: Math.round(safePrice * item.quantity * 100) / 100,
        };
      }
      return item;
    }));
  };

  // Update custom item price directly from the order summary (cart)
  const updateDynamicItemPrice = (index: number, price: number) => {
    const safePrice = Math.max(0, Number.isFinite(price) ? price : 0);
    setDynamicItems(prev => prev.map((item, i) => (
      i === index ? { ...item, price: safePrice } : item
    )));
  };

  // Remove service item from order
  const removeServiceFromOrder = (serviceId: string, serviceType: 'unit' | 'kilo' | 'combined') => {
    setCurrentOrder(prev => prev.filter(item => 
      !(item.service.id === serviceId && item.serviceType === serviceType)
    ));
  };

  // Process payment
  const processPayment = async (paymentMethod: string = 'cash') => {
    const validationError = validateOrderReadiness({ currentOrder, dynamicItems, customerName, customerPhone });
    if (validationError) {
      toast.error(`❌ ${validationError}`, { style: ORDER_ERROR_TOAST_STYLE });
      return;
    }

    // Show cash payment dialog for cash payments, otherwise process directly
    if (paymentMethod === 'cash') {
      setShowCashPaymentDialog(true);
    } else {
      // For other payment methods, process directly without cash dialog
      await processNonCashPayment(paymentMethod);
    }
  };

  const processCashPayment = async (cashReceived: number, isDownPayment?: boolean) => {
    try {
      const subtotal = getTotalPrice();
      const totalAmount = subtotal - discountAmount;
      const completionDate = getOrderCompletionTime();
      const { items, allItemsAreProducts } = buildOrderItems({
        currentOrder,
        dynamicItems,
        dropOffDate,
        calculateFinishDate,
        calculateDynamicItemFinishDate,
      });

      // Determine payment status based on whether it's a down payment
      const paymentStatus = isDownPayment ? 'down_payment' : 'completed';
      const paymentAmount = isDownPayment ? cashReceived : totalAmount;

      const orderData = {
        customer_name: customerName,
        customer_phone: customerPhone,
        items,
        subtotal,
        tax_amount: 0,
        total_amount: totalAmount,
        discount_amount: discountAmount,
        points_redeemed: pointsRedeemed,
        execution_status: allItemsAreProducts ? 'completed' : 'in_queue',
        payment_status: paymentStatus,
        payment_method: 'cash',
        payment_amount: paymentAmount,
        cash_received: cashReceived, // Add the cash received amount
        order_date: dropOffDate.toISOString(),
        estimated_completion: completionDate?.toISOString(),
      };

      const createdOrder = await submitOrder(orderData);

      // Close cash payment dialog
      setShowCashPaymentDialog(false);
      
      // Show order success dialog
      showOrderSuccess(createdOrder, totalAmount, paymentStatus === 'down_payment' ? 'cash_dp' : 'cash');
    } catch (error) {
      // Error is already handled in the hook
      setShowCashPaymentDialog(false);
    }
  };

  const processNonCashPayment = async (paymentMethod: string) => {
    try {
      const subtotal = getTotalPrice();
      const totalAmount = subtotal - discountAmount;
      const completionDate = getOrderCompletionTime();
      const { items, allItemsAreProducts } = buildOrderItems({
        currentOrder,
        dynamicItems,
        dropOffDate,
        calculateFinishDate,
        calculateDynamicItemFinishDate,
      });

      const orderData = {
        customer_name: customerName,
        customer_phone: customerPhone,
        items,
        subtotal,
        tax_amount: 0,
        total_amount: totalAmount,
        discount_amount: discountAmount,
        points_redeemed: pointsRedeemed,
        execution_status: allItemsAreProducts ? 'completed' : 'in_queue',
        payment_status: 'completed',
        payment_method: paymentMethod,
        payment_amount: totalAmount,
        order_date: dropOffDate.toISOString(),
        estimated_completion: completionDate?.toISOString(),
      };

      const createdOrder = await submitOrder(orderData);

      // Show order success dialog
      showOrderSuccess(createdOrder, totalAmount, paymentMethod);
    } catch (error) {
      // Error is already handled in the hook
    }
  };

  // Create draft order
  const createDraftOrder = async () => {
    const validationError = validateOrderReadiness({ currentOrder, dynamicItems, customerName, customerPhone });
    if (validationError) {
      toast.error(`❌ ${validationError}`, { style: ORDER_ERROR_TOAST_STYLE });
      return;
    }

    try {
      const subtotal = getTotalPrice();
      const totalAmount = subtotal - discountAmount;
      const completionDate = getOrderCompletionTime();
      const { items, allItemsAreProducts } = buildOrderItems({
        currentOrder,
        dynamicItems,
        dropOffDate,
        calculateFinishDate,
        calculateDynamicItemFinishDate,
      });

      const orderData = {
        customer_name: customerName,
        customer_phone: customerPhone,
        items,
        subtotal,
        tax_amount: 0,
        total_amount: totalAmount,
        discount_amount: discountAmount,
        points_redeemed: pointsRedeemed,
        execution_status: allItemsAreProducts ? 'completed' : 'in_queue',
        payment_status: 'pending',
        order_date: dropOffDate.toISOString(),
        estimated_completion: completionDate?.toISOString(),
      };

      const createdOrder = await submitOrder(orderData);

      // Show order success dialog for draft order (same as paid orders)
      showOrderSuccess(createdOrder, totalAmount, 'pending');
    } catch (error) {
      // Error is already handled in the hook
    }
  };

  // Helper function to store order info and show success dialog
  const showOrderSuccess = (createdOrder: any, totalAmount: number, paymentMethod: string) => {
    // Store order info for success dialog
    setLastCreatedOrder({
      id: createdOrder.id,
      orderNumber: createdOrder.id,
      totalAmount: totalAmount,
      paymentMethod: paymentMethod,
      customerName: customerName,
      whatsAppSent: true, // WhatsApp notification is sent asynchronously
      pointsEarned: createdOrder.points_earned || 0,
      pointsRedeemed: pointsRedeemed > 0 ? pointsRedeemed : undefined,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
    });

    // Show toast notification for points earned if applicable
    if (createdOrder.points_earned && createdOrder.points_earned > 0) {
      toast.success(`🎉 ¡El cliente ganó +${createdOrder.points_earned} puntos!`, {
        style: {
          minWidth: '320px',
          maxWidth: '500px',
          width: '90vw',
          padding: '16px',
          fontSize: '16px',
          borderRadius: '12px',
          border: '2px solid #f59e0b',
          backgroundColor: '#fffbeb',
          color: '#92400e',
        },
        duration: 5000,
      });
    }

    // Clear the current order and discount
    setCurrentOrder([]);
    setDynamicItems([]);
    setDiscountAmount(0);
    setPointsRedeemed(0);

    // Show success dialog
    setShowOrderSuccessDialog(true);
  };

  // Handle print receipt from success dialog
  const handlePrintReceipt = () => {
    if (lastCreatedOrder) {
      setShowThermalPrintDialog(true);
    }
  };

  // Handle new transaction from success dialog
  const handleNewTransaction = () => {
    // Close success dialog
    setShowOrderSuccessDialog(false);
    
    // Clear customer information for new transaction
    setCustomerName('');
    setCustomerPhone('');
    
    // Reset last created order
    setLastCreatedOrder(null);
    setOfflineReceiptData(null);

    // Reset drop off date to current time
    setDropOffDate(getJakartaNow());
  };

  // Handle dialog close - clear customer info
  const handleDialogClose = () => {
    setShowOrderSuccessDialog(false);
    // Clear customer info when closing dialog
    setCustomerName('');
    setCustomerPhone('');
    setLastCreatedOrder(null);
    setOfflineReceiptData(null);
  };

  if (servicesLoading) {
    return <SectionLoading text="Cargando servicios..." />;
  }

  if (servicesError) {
    return (
      <Card className="border-destructive/30 bg-destructive/5 rounded-2xl">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-destructive">Error al cargar servicios</h3>
              <p className="text-sm text-destructive/80">
                Intenta recargar la página o contacta a soporte.
              </p>
            </div>
            <Button
              variant="destructive"
              className="rounded-full"
              onClick={() => window.location.reload()}
            >
              Recargar
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const pendingSyncCount = pendingOfflineOrders.filter(
    (o) => o.status === 'queued' || o.status === 'syncing' || o.status === 'error_retryable'
  ).length;
  const failedSyncCount = pendingOfflineOrders.filter((o) => o.status === 'error_permanent').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Offline / Sync Status Banner */}
      {(!isOnline || pendingSyncCount > 0 || failedSyncCount > 0) && (
        <Card className={failedSyncCount > 0 ? 'border-destructive/40 bg-destructive/5 rounded-2xl' : 'border-pos-warning/40 bg-pos-warning/10 rounded-2xl'}>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-start gap-2 text-sm">
              <WifiOff className={`mt-0.5 h-4 w-4 flex-shrink-0 ${failedSyncCount > 0 ? 'text-destructive' : 'text-pos-warning'}`} />
              <div className="space-y-1">
                {!isOnline && (
                  <p className={failedSyncCount > 0 ? 'text-destructive' : 'text-pos-warning'}>
                    {currentStore?.enable_offline_mode
                      ? 'Estás sin conexión: los nuevos pedidos se guardan en este dispositivo y se sincronizan al regresar internet.'
                      : 'Estás sin conexión: esta sucursal no tiene activado el modo offline.'}
                  </p>
                )}
                {pendingSyncCount > 0 && (
                  <p className="text-muted-foreground">{pendingSyncCount} pedidos pendientes de sincronización</p>
                )}
                {failedSyncCount > 0 && (
                  <p className="font-medium text-destructive">{failedSyncCount} pedidos fallaron al sincronizar — revísalos en Historial de Pedidos</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Service Management Notice */}
      {servicesData && servicesData.length === 0 && (
        <Card className="border-pos-warning/40 bg-pos-warning/10 rounded-2xl">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-medium text-pos-warning">Aún no hay servicios configurados</h3>
                <p className="text-sm text-pos-warning/80">
                  Agrega servicios para comenzar a recibir pedidos o carga los ejemplos.
                </p>
              </div>
              <div className="flex flex-shrink-0 gap-2">
                <Button
                  onClick={() => seedDefaultServices.mutate()}
                  disabled={seedDefaultServices.isPending}
                  className="bg-pos-warning text-white hover:bg-pos-warning/90 rounded-full"
                >
                  {seedDefaultServices.isPending ? 'Cargando...' : 'Cargar Ejemplos'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate('/services')}
                  className="border-pos-warning/40 text-pos-warning hover:bg-pos-warning/10 rounded-full"
                >
                  Gestionar Servicios
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-4 items-start">
      <div className="space-y-4 min-w-0">
      {/* Customer Information */}
      <Card className="rounded-[14px] border border-border bg-card animate-fade-in">
        <CardHeader className="p-3 pb-2 sm:p-6 sm:pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-1.5 text-base sm:gap-2 sm:text-lg">
              <User className="h-4 w-4 flex-shrink-0 text-primary sm:h-5 sm:w-5" />
              Información del Cliente
            </CardTitle>
            <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">
              Paso 1
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-3 pt-0 sm:space-y-4 sm:p-6 sm:pt-0">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[13px] font-medium text-muted-foreground">
                  Teléfono
                </label>
                {customerPhone && customerName && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCustomerForm}
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3 mr-1" />
                    Limpiar
                  </Button>
                )}
              </div>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                {customerPhone && customerName && (
                  <CheckCircle className="h-4 w-4 absolute right-3 top-3 text-pos-success" />
                )}
                <Input
                  placeholder="(809)-560-8940"
                  maxLength={14}
                  type="tel"
                  autoFocus
                  value={customerPhone}
                  onChange={(e) => {
                    const newValue = formatPhoneRD(e.target.value);
                    setCustomerPhone(newValue);

                    if (customerName.trim().length > 0 && newValue !== customerPhone) {
                      setCustomerName('');
                    }
                  }}
                  onBlur={handlePhoneInputBlur}
                  onFocus={() => {
                    const isFormFilled = customerPhone.length >= 3 && customerName.trim().length > 0;
                    if (!isSelectingCustomer && customerPhone.length >= 3 && !isFormFilled && searchResults.length > 0) {
                      setShowResults(true);
                    }
                  }}
                  className="pl-10 pr-10 rounded-[10px] bg-background"
                />
                {showResults && searchResults.length > 0 && (
                  <div ref={dropdownRef} className="absolute z-10 w-full mt-1 bg-card border border-border rounded-[10px] shadow-strong max-h-60 overflow-y-auto">
                    {searchResults.map((customer) => (
                      <div
                        key={customer.id}
                        className="p-3 hover:bg-secondary cursor-pointer border-b border-border last:border-b-0"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleCustomerSelect(customer)}
                      >
                        <div className="font-medium text-foreground">{customer.name}</div>
                        <div className="text-sm text-muted-foreground">{customer.phone}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-muted-foreground">
                Nombre del cliente
              </label>
              <Input
                placeholder="Nombre y Apellido"
                value={customerName}
                onChange={(e) => setCustomerName(capitalizeWords(e.target.value))}
                className="rounded-[10px] bg-background"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-muted-foreground">
                Fecha y hora de recepción
              </label>
              <Input
                type="datetime-local"
                value={(() => {
                  const year = dropOffDate.getFullYear();
                  const month = String(dropOffDate.getMonth() + 1).padStart(2, '0');
                  const day = String(dropOffDate.getDate()).padStart(2, '0');
                  const hours = String(dropOffDate.getHours()).padStart(2, '0');
                  const minutes = String(dropOffDate.getMinutes()).padStart(2, '0');
                  return `${year}-${month}-${day}T${hours}:${minutes}`;
                })()}
                onChange={(e) => {
                  const inputValue = e.target.value;
                  if (inputValue) {
                    const localDate = new Date(inputValue);
                    setDropOffDate(localDate);
                  }
                }}
                className="w-full rounded-[10px] bg-background"
              />
            </div>
          </div>

          {customerPhone && customerName && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-pos-success/30 bg-pos-success/10 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-pos-success sm:text-sm">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                Cliente listo
              </div>
              <Button
                type="button"
                variant="pos"
                size="sm"
                onClick={() => serviceSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="gap-1.5 rounded-full"
              >
                Elegir Servicios
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Servicios disponibles + Artículo personalizado (siempre activos) */}
      <div ref={serviceSectionRef}>
        <InlineServiceSelector
          quantities={quantities}
          onQuantityChange={setServiceQuantity}
          onAddCustomItem={addCustomItemToOrder}
          disabled={false}
          dropOffDate={dropOffDate}
        />
      </div>
      </div>

      {/* Desktop sticky order summary column */}
      <div className="hidden lg:block">
        <FloatingOrderSummary
          layout="sidebar"
          currentOrder={currentOrder.map(item => ({
            service: item.service,
            quantity: item.quantity,
            serviceType: item.serviceType,
            weight: item.weight,
            totalPrice: item.totalPrice,
          }))}
          dynamicItems={dynamicItems}
          getTotalPrice={getTotalPrice}
          getOrderCompletionTime={getOrderCompletionTime}
          formatDate={formatDate}
          dropOffDate={dropOffDate}
          onProcessPayment={processPayment}
          onCreateDraft={createDraftOrder}
          onOpenServicePopup={() => serviceSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          isProcessing={createOrderMutation.isPending || isQueuingOffline}
          customerName={customerName}
          customerPhone={customerPhone}
          calculateFinishDate={calculateFinishDate}
          calculateDynamicItemFinishDate={calculateDynamicItemFinishDate}
          updateQuantity={updateQuantity}
          updatePrice={updateServicePrice}
          updateDynamicPrice={updateDynamicItemPrice}
          removeFromOrder={removeServiceFromOrder}
          removeDynamicItem={removeDynamicItem}
          discountAmount={discountAmount}
          pointsRedeemed={pointsRedeemed}
          onDiscountChange={setDiscountAmount}
          onPointsRedeemedChange={setPointsRedeemed}
          onClearOrder={() => {
            setCurrentOrder([]);
            setDynamicItems([]);
            setDiscountAmount(0);
            setPointsRedeemed(0);
            clearCustomerForm();
          }}
        />
      </div>
      </div>

      {/* Mobile floating summary */}
      <div className="lg:hidden">
      <FloatingOrderSummary
        currentOrder={currentOrder.map(item => ({
          service: item.service,
          quantity: item.quantity,
          serviceType: item.serviceType,
          weight: item.weight,
          totalPrice: item.totalPrice,
        }))}
        dynamicItems={dynamicItems}
        getTotalPrice={getTotalPrice}
        getOrderCompletionTime={getOrderCompletionTime}
        formatDate={formatDate}
        dropOffDate={dropOffDate}
        onProcessPayment={processPayment}
        onCreateDraft={createDraftOrder}
        onOpenServicePopup={() => serviceSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        isProcessing={createOrderMutation.isPending || isQueuingOffline}
        customerName={customerName}
        customerPhone={customerPhone}
        calculateFinishDate={calculateFinishDate}
        calculateDynamicItemFinishDate={calculateDynamicItemFinishDate}
        updateQuantity={updateQuantity}
        updatePrice={updateServicePrice}
        updateDynamicPrice={updateDynamicItemPrice}
        removeFromOrder={removeServiceFromOrder}
        removeDynamicItem={removeDynamicItem}
        discountAmount={discountAmount}
        pointsRedeemed={pointsRedeemed}
        onDiscountChange={setDiscountAmount}
        onPointsRedeemedChange={setPointsRedeemed}
        onClearOrder={() => {
          setCurrentOrder([]);
          setDynamicItems([]);
          setDiscountAmount(0);
          setPointsRedeemed(0);
          clearCustomerForm();
        }}
      />
      </div>

      {/* Cash Payment Dialog */}
      <CashPaymentDialog
        isOpen={showCashPaymentDialog}
        onClose={() => setShowCashPaymentDialog(false)}
        totalAmount={getTotalPrice() - discountAmount}
        onSubmit={processCashPayment}
      />

      {/* Order Success Dialog */}
      {lastCreatedOrder && (
        <OrderSuccessDialog
          isOpen={showOrderSuccessDialog}
          onClose={handleDialogClose}
          orderId={lastCreatedOrder.id}
          orderNumber={lastCreatedOrder.orderNumber}
          totalAmount={lastCreatedOrder.totalAmount}
          paymentMethod={lastCreatedOrder.paymentMethod}
          customerName={lastCreatedOrder.customerName}
          whatsAppSent={lastCreatedOrder.whatsAppSent}
          pointsEarned={lastCreatedOrder.pointsEarned}
          pointsRedeemed={lastCreatedOrder.pointsRedeemed}
          discountAmount={lastCreatedOrder.discountAmount}
          onPrintReceipt={handlePrintReceipt}
          onNewTransaction={handleNewTransaction}
        />
      )}

      {/* Thermal Print Dialog */}
      {lastCreatedOrder && (
        <ThermalPrintDialog
          isOpen={showThermalPrintDialog}
          onClose={() => setShowThermalPrintDialog(false)}
          orderId={offlineReceiptData ? null : lastCreatedOrder.id}
          customerName={lastCreatedOrder.customerName}
          localReceiptData={offlineReceiptData}
        />
      )}
    </div>
  );
};
