import React from 'react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useDashboard } from '@/hooks/useDashboard';
import { useTodayExpenses } from '@/hooks/useRevenue';
import { useActivation } from '@/hooks/useActivation';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/contexts/StoreContext';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Coachmark, useCoachmark } from '@/components/ui/coachmark';
import { MobileHomeView } from '@/components/home/MobileHomeView';
import {
  Building2,
  Plus,
  Users,
  Wrench,
  Package,
  XCircle,
  ClipboardList,
  TrendingUp,
  TrendingDown,
  Home as HomeIcon,
  ShoppingCart,
  History,
  CheckCircle2,
  Circle,
  ArrowRight,
  MessageSquare
} from 'lucide-react';

const getGreeting = (hour: number) => {
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
};

export const HomePage: React.FC = () => {
  usePageTitle('Inicio');
  const { currentStore, isOwner } = useStore();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const { metrics, loading } = useDashboard();
  const { data: todayExpensesData, isLoading: loadingExpenses } = useTodayExpenses();
  const { data: activation } = useActivation();
  const navigate = useNavigate();
  const { shouldShowCoachmark, hideCoachmark } = useCoachmark();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  // Show store selection message if no store is selected
  if (!currentStore) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="text-center py-12 max-w-md">
          <CardContent>
            <Building2 className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Ninguna sucursal seleccionada
            </h2>
            <p className="text-gray-600 mb-4">
              Por favor selecciona una sucursal para ver el panel.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const userInitials = currentStore.store_name 
    ? currentStore.store_name.charAt(0).toUpperCase()
    : 'K';

  const todayIncome = metrics?.todayRevenue?.amount || 0;
  const todayExpenses = todayExpensesData || 0;
  const todayIncomeChange = metrics?.todayRevenue?.changeFromYesterday || 0;
  const isLoadingData = loading || loadingExpenses;

  // Show the getting-started checklist until the store creates its first order.
  const showOnboarding = !!activation && !activation.isActivated;
  const onboardingSteps = [
    {
      id: 'store',
      title: 'Crear sucursal',
      description: 'Tu sucursal ya está lista para usar.',
      done: true,
      onClick: () => navigate('/stores'),
    },
    {
      id: 'services',
      title: 'Configurar servicios',
      description: 'Agrega servicios de lavandería con sus precios.',
      done: !!activation?.hasServices,
      onClick: () => navigate('/services'),
    },
    {
      id: 'order',
      title: 'Crear primer pedido',
      description: 'Registra tu primer pedido de lavandería.',
      done: !!activation?.hasOrder,
      onClick: () => navigate('/pos'),
    },
    {
      id: 'customer',
      title: 'Agregar cliente',
      description: 'Guarda los datos de tus clientes para próximos pedidos.',
      done: !!activation?.hasCustomer,
      onClick: () => navigate('/customers'),
    },
  ];

  const quickActions = [
    {
      id: 'new-order',
      title: 'Nuevo Pedido',
      icon: Plus,
      color: 'text-primary',
      bgColor: 'bg-primary/15',
      onClick: () => navigate('/pos')
    },
    {
      id: 'order-list',
      title: 'Lista de Pedidos',
      icon: ClipboardList,
      color: 'text-primary',
      bgColor: 'bg-primary/15',
      onClick: () => navigate('/order-history')
    },
    {
      id: 'customers',
      title: 'Clientes',
      icon: Users,
      color: 'text-primary',
      bgColor: 'bg-primary/15',
      onClick: () => navigate('/customers')
    },
    {
      id: 'services',
      title: 'Servicios',
      icon: Wrench,
      color: 'text-primary',
      bgColor: 'bg-primary/15',
      onClick: () => navigate('/services'),
      hidden: !isOwner
    },
    {
      id: 'expenses',
      title: 'Gastos',
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/15',
      onClick: () => navigate('/expenses')
    },
    {
      id: 'cancelled-orders',
      title: 'Pedidos Cancelados',
      icon: XCircle,
      color: 'text-primary',
      bgColor: 'bg-primary/15',
      onClick: () => navigate('/order-history?status=cancelled')
    }
  ].filter(action => !action.hidden);

  // Grid excludes "new-order" - it's promoted to a full-width hero button instead.
  const gridActions = quickActions.filter((action) => action.id !== 'new-order');

  // Full app menu shown in the "Más" bottom sheet - includes items already
  // visible above (Home, grid actions) plus owner-only sections not otherwise
  // reachable from this page (mirrors the sidebar's Gestionar section).
  const moreMenuItems = [
    { id: 'home', title: 'Inicio', icon: HomeIcon, onClick: () => navigate('/home') },
    { id: 'new-order', title: 'Nuevo Pedido', icon: Plus, onClick: () => navigate('/pos') },
    ...gridActions.map((action) => ({ id: action.id, title: action.title, icon: action.icon, onClick: action.onClick })),
    ...(isOwner
      ? [
          { id: 'stores', title: 'Sucursales', icon: Building2, onClick: () => navigate('/stores') },
          { id: 'whatsapp-broadcast', title: 'Difusión WhatsApp', icon: MessageSquare, onClick: () => navigate('/whatsapp-broadcast') },
          { id: 'revenue-report', title: 'Reporte de Ingresos', icon: TrendingUp, onClick: () => navigate('/revenue-report') },
        ]
      : []),
  ];

  // Only used by the desktop fallback view below - the mobile view's bottom nav
  // now comes from AppLayout (shared across every screen, not just Home).
  const desktopBottomNavItems = [
    {
      id: 'home',
      title: 'Inicio',
      icon: HomeIcon,
      active: true,
      onClick: () => navigate('/home')
    },
    {
      id: 'orders',
      title: 'Nuevo Pedido',
      icon: Plus,
      active: false,
      onClick: () => navigate('/pos')
    },
    isOwner
      ? {
          id: 'reports',
          title: 'Reportes',
          icon: TrendingUp,
          active: false,
          onClick: () => navigate('/revenue-report')
        }
      : {
          id: 'reports',
          title: 'Historial',
          icon: History,
          active: false,
          onClick: () => navigate('/order-history')
        },
    {
      id: 'settings',
      title: 'Sucursales',
      icon: Building2,
      active: false,
      onClick: () => navigate('/stores'),
      hidden: !isOwner
    }
  ].filter(item => !item.hidden);

  if (isMobile) {
    return (
      <MobileHomeView
        greeting={getGreeting(new Date().getHours())}
        greetingName={user?.full_name?.split(' ')[0] || currentStore.store_name}
        storeName={currentStore.store_name}
        storeAddress={currentStore.store_address}
        isLoadingData={isLoadingData}
        todayIncome={todayIncome}
        todayIncomeChange={todayIncomeChange}
        todayExpenses={todayExpenses}
        formatCurrency={formatCurrency}
        showOnboarding={showOnboarding}
        onboardingSteps={onboardingSteps}
        completedSteps={activation?.completedSteps ?? 0}
        totalSteps={activation?.totalSteps ?? 1}
        onCreateOrder={() => navigate('/pos')}
        gridActions={gridActions}
        moreMenuItems={moreMenuItems}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Coachmark */}
      <Coachmark open={shouldShowCoachmark} onClose={hideCoachmark} onStart={() => navigate('/pos')} />
      
      {/* Header moderno con gradiente oceánico */}
      <div className="bg-gradient-primary text-white px-6 pt-8 pb-12 rounded-3xl shadow-medium mb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-sm text-white/75">{getGreeting(new Date().getHours())}</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {user?.full_name || currentStore.store_name}
            </h1>
          </div>
          <span className="inline-flex w-fit items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            {currentStore.store_name}
          </span>
        </div>
      </div>

      <div className="px-2 sm:px-4 -mt-8 space-y-5 pb-6">
        {/* Store Info Card */}
        <Card className="shadow-medium border border-border/80 rounded-2xl">
          <CardContent className="p-5">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-primary/15 border-2 border-primary/40 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-primary font-extrabold text-xl">{userInitials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold text-foreground mb-0.5">{currentStore.store_name}</h2>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {currentStore.store_address || 'Dirección no disponible'}
                </p>
                <p className="text-sm text-muted-foreground">{currentStore.store_phone || 'Teléfono no disponible'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Getting-started checklist (new stores) OR revenue cards (activated stores) */}
        {showOnboarding ? (
          <Card className="shadow-lg border-0">
            <CardContent className="p-5">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-base font-bold text-foreground">Inicio Rápido</h3>
                <span className="text-xs font-semibold text-primary">
                  {activation!.completedSteps}/{activation!.totalSteps} completados
                </span>
              </div>
              <p className="mb-3 text-sm text-muted-foreground">
                Completa estos pasos para empezar a recibir pedidos.
              </p>

              {/* Progress bar */}
              <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${(activation!.completedSteps / activation!.totalSteps) * 100}%` }}
                />
              </div>

              <div className="space-y-1">
                {onboardingSteps.map((step) => (
                  <button
                    key={step.id}
                    onClick={step.onClick}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted active:scale-[0.99]"
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-6 w-6 flex-shrink-0 text-green-500" />
                    ) : (
                      <Circle className="h-6 w-6 flex-shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          step.done ? 'text-muted-foreground line-through' : 'text-foreground'
                        }`}
                      >
                        {step.title}
                      </p>
                      {!step.done && (
                        <p className="text-xs text-muted-foreground">{step.description}</p>
                      )}
                    </div>
                    {!step.done && <ArrowRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />}
                  </button>
                ))}
              </div>

              <Button
                onClick={() => navigate('/pos')}
                className="mt-4 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold"
              >
                <Plus className="mr-1 h-4 w-4" />
                Crear Primer Pedido
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="shadow-soft border border-border/80 rounded-2xl">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground">Ingresos de Hoy</p>
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="text-xl font-extrabold text-foreground tabular-nums">
                  {isLoadingData ? '...' : formatCurrency(todayIncome)}
                </p>
                {todayIncomeChange !== 0 && (
                  <p className={`text-xs mt-1 font-medium ${todayIncomeChange >= 0 ? 'text-emerald-500' : 'text-destructive'}`}>
                    {todayIncomeChange >= 0 ? '↑' : '↓'} {Math.abs(todayIncomeChange)}% vs. ayer
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-soft border border-border/80 rounded-2xl">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground">Gastos de Hoy</p>
                  <TrendingDown className="h-4 w-4 text-amber-500" />
                </div>
                <p className="text-xl font-extrabold text-foreground tabular-nums">
                  {isLoadingData ? '...' : formatCurrency(todayExpenses)}
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-soft border border-border/80 rounded-2xl">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground">Pedidos Hoy</p>
                  <ShoppingCart className="h-4 w-4 text-primary" />
                </div>
                <p className="text-xl font-extrabold text-foreground tabular-nums">
                  {isLoadingData ? '...' : (metrics?.todayOrders?.count ?? 0)}
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-soft border border-border/80 rounded-2xl">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground">Pendientes</p>
                  <ClipboardList className="h-4 w-4 text-sky-400" />
                </div>
                <p className="text-xl font-extrabold text-foreground tabular-nums">
                  {isLoadingData ? '...' : (metrics?.pendingOrders?.count ?? 0)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Primary action: full-width hero button. New stores use the checklist CTA instead. */}
        {!showOnboarding && (
          <button
            onClick={() => navigate('/pos')}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 font-bold text-primary-foreground shadow-medium transition-all hover:opacity-95 active:scale-[0.99]"
          >
            <Plus className="h-5 w-5" />
            Crear Nuevo Pedido
          </button>
        )}

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          {gridActions.map((action) => (
            <button
              key={action.id}
              onClick={action.onClick}
              className="flex flex-col items-center justify-center p-4 bg-card border border-border rounded-2xl shadow-md hover:shadow-lg transition-shadow active:scale-95"
            >
              <div className={`w-12 h-12 ${action.bgColor} rounded-xl flex items-center justify-center mb-2`}>
                <action.icon className={`h-6 w-6 ${action.color}`} />
              </div>
              <p className="text-xs text-foreground text-center font-medium leading-tight">
                {action.title}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Navigation Bar (solo móvil; en escritorio se usa la barra lateral) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg">
        <div className={`flex justify-center gap-4 max-w-md mx-auto px-4`}>
          {desktopBottomNavItems.map((item) => (
            <button
              key={item.id}
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center py-3 px-4 transition-colors flex-1 max-w-[120px] ${
                item.active 
                  ? 'text-rose-500' 
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <item.icon className="h-6 w-6 mb-1" />
              <span className="text-xs font-medium">{item.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
