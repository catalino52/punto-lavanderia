import React from 'react';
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
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'USD',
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
      title: 'Pedidos',
      value: metrics.todayOrders.count.toString(),
      change: metrics.todayOrders.changeFromYesterday,
      icon: Package,
      bgColor: 'bg-primary/15',
      iconColor: 'text-primary'
    },
    {
      title: 'Ingresos',
      value: formatCurrency(metrics.todayRevenue.amount),
      change: metrics.todayRevenue.changeFromYesterday,
      icon: DollarSign,
      bgColor: 'bg-emerald-500/15',
      iconColor: 'text-emerald-500'
    },
    {
      title: 'Clientes',
      value: metrics.todayCustomers.count.toString(),
      change: metrics.todayCustomers.changeFromYesterday,
      icon: Users,
      bgColor: 'bg-sky-500/15',
      iconColor: 'text-sky-400'
    },
    {
      title: 'Pendientes',
      value: metrics.pendingOrders.count.toString(),
      change: null,
      icon: Clock,
      bgColor: 'bg-amber-500/15',
      iconColor: 'text-amber-500',
      needsAttention: metrics.pendingOrders.needsAttention
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {cards.map((card, index) => (
        <Card key={index} className="relative overflow-hidden rounded-2xl border-border/80 bg-card shadow-soft hover:shadow-medium transition-all">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-2xl ${card.bgColor}`}>
                <card.icon className={`h-6 w-6 ${card.iconColor}`} />
              </div>
              {card.needsAttention && (
                <Badge variant="destructive" className="text-xs rounded-full">
                  Requiere atención
                </Badge>
              )}
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-medium text-muted-foreground">{card.title}</h3>
              <p className="text-2xl font-extrabold text-foreground tabular-nums">{card.value}</p>
              {card.change !== null && (
                <ChangeIndicator change={card.change} />
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
