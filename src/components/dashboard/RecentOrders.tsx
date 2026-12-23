import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface RecentOrder {
  id: string;
  customer_name: string;
  service_type: string;
  execution_status: string;
  created_at: string;
  total_amount: number;
}

interface RecentOrdersProps {
  orders: RecentOrder[];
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

const getStatusBadge = (status: string) => {
  const statusConfig = {
    pending: { variant: 'secondary' as const, label: 'Pendiente' },
    processing: { variant: 'default' as const, label: 'En Proceso' },
    ready: { variant: 'outline' as const, label: 'Listo' },
    completed: { variant: 'outline' as const, label: 'Completado' },
    delivered: { variant: 'outline' as const, label: 'Entregado' }
  };

  const config = statusConfig[status as keyof typeof statusConfig] || {
    variant: 'secondary' as const,
    label: status
  };

  return (
    <Badge variant={config.variant} className="text-xs rounded-full">
      {config.label}
    </Badge>
  );
};

export const RecentOrders: React.FC<RecentOrdersProps> = ({ orders, loading }) => {
  if (loading) {
    return (
      <Card className="rounded-2xl border-border/80">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Pedidos Recientes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-4 border border-border rounded-xl animate-pulse">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-muted rounded-full"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-24"></div>
                    <div className="h-3 bg-muted rounded w-16"></div>
                  </div>
                </div>
                <div className="space-y-2 text-right">
                  <div className="h-4 bg-muted rounded w-16"></div>
                  <div className="h-3 bg-muted rounded w-12"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <Card className="rounded-2xl border-border/80">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Pedidos Recientes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No hay pedidos recientes</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border-border/80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          Pedidos Recientes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex items-center justify-between p-4 border border-border/80 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-primary/15 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">{order.customer_name}</h4>
                  <p className="text-sm text-muted-foreground">{order.service_type}</p>
                </div>
              </div>
              <div className="text-right space-y-1">
                {getStatusBadge(order.execution_status)}
                <div className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
