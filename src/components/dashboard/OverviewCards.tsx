import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  DollarSign, 
  Users, 
  Clock,
  TrendingUp,
  TrendingDown 
} from 'lucide-react';

interface DashboardMetrics {
  todayOrders: {
    count: number;
    changeFromYesterday: number;
  };
  todayRevenue: {
    amount: number;
    changeFromYesterday: number;
  };
  todayCustomers: {
    count: number;
    changeFromYesterday: number;
  };
  pendingOrders: {
    count: number;
    needsAttention: boolean;
  };
}

interface OverviewCardsProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

const ChangeIndicator: React.FC<{ change: number }> = ({ change }) => {
  const isPositive = change >= 0;
  const Icon = isPositive ? TrendingUp : TrendingDown;
  const colorClass = isPositive ? 'text-emerald-500' : 'text-destructive';

  return (
    <div className={`flex items-center text-xs font-medium ${colorClass}`}>
      <Icon className="h-3 w-3 mr-1" />
      {isPositive ? '+' : ''}{change}% vs. ayer
    </div>
  );
};

export const OverviewCards: React.FC<OverviewCardsProps> = ({ metrics, loading }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse rounded-2xl border-border/80">
            <CardContent className="p-6">
              <div className="h-4 bg-muted rounded mb-2"></div>
              <div className="h-8 bg-muted rounded mb-2"></div>
              <div className="h-3 bg-muted rounded w-3/4"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="rounded-2xl border-border/80">
          <CardContent className="p-6 text-center text-muted-foreground">
            Ninguna sucursal seleccionada
          </CardContent>
        </Card>
      </div>
    );
  }

  const cards = [
    {
      title: 'Pedidos de hoy',
      value: metrics.todayOrders.count.toString(),
      change: metrics.todayOrders.changeFromYesterday,
      icon: Package,
      to: '/order-history',
      hint: 'Ver historial →',
    },
    {
      title: 'Cobrado hoy',
      value: formatCurrency(metrics.todayRevenue.amount),
      change: metrics.todayRevenue.changeFromYesterday,
      icon: DollarSign,
      to: '/revenue-report',
      hint: 'Ver ingresos →',
    },
    {
      title: 'Clientes de hoy',
      value: metrics.todayCustomers.count.toString(),
      change: metrics.todayCustomers.changeFromYesterday,
      icon: Users,
      to: '/customers',
      hint: 'Ver clientes →',
    },
    {
      title: 'Pendientes',
      value: metrics.pendingOrders.count.toString(),
      change: null,
      icon: Clock,
      to: '/order-history',
      hint: 'Ver pendientes →',
      needsAttention: metrics.pendingOrders.needsAttention,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
      {cards.map((card, index) => (
        <button
          key={index}
          type="button"
          onClick={() => navigate(card.to)}
          className="group grid grid-cols-[1fr_auto] items-center gap-x-2.5 gap-y-1.5 rounded-[14px] border border-border bg-card p-[18px] text-left transition-all hover:-translate-y-0.5 hover:border-primary"
        >
          <span className="text-[13px] font-medium text-muted-foreground">
            {card.title}
          </span>
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-accent text-primary">
            <card.icon className="h-[18px] w-[18px]" />
          </span>
          <b className="col-span-full text-[26px] font-bold leading-tight text-foreground tabular-nums">
            {card.value}
          </b>
          <div className="col-span-full flex items-center justify-between gap-2">
            {card.change !== null ? (
              <ChangeIndicator change={card.change} />
            ) : (
              <span className="text-xs text-muted-foreground">{card.hint}</span>
            )}
            {card.needsAttention && (
              <Badge variant="destructive" className="text-[10px] rounded-full">
                Atención
              </Badge>
            )}
          </div>
        </button>
      ))}
    </div>
  );
};
