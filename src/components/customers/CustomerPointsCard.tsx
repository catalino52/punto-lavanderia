import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, TrendingUp, Award, Clock } from 'lucide-react';
import { useCustomerPoints, useCustomerPointTransactions } from '@/hooks/useCustomerPoints';
import { useStore } from '@/contexts/StoreContext';

interface CustomerPointsCardProps {
  customerPhone: string;
  showTransactions?: boolean;
  compact?: boolean;
}

export const CustomerPointsCard: React.FC<CustomerPointsCardProps> = ({
  customerPhone,
  showTransactions = false,
  compact = false,
}) => {
  const { currentStore } = useStore();
  const { data: points, isLoading: pointsLoading } = useCustomerPoints(customerPhone);
  const { data: transactions, isLoading: transactionsLoading } = useCustomerPointTransactions(
    customerPhone,
    5
  );

  // Don't show points card if store doesn't have points enabled
  if (!currentStore?.enable_points) {
    return null;
  }

  if (pointsLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Puntos de Lealtad
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!points) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Puntos de Lealtad
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Star className="h-12 w-12 mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-sm">Aún no tiene puntos</p>
            <p className="text-xs mt-1">Los puntos se acreditan al completar el pago</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const redeemed = points.accumulated_points - points.current_points;

  if (compact) {
    return (
      <div className="flex items-center gap-4 p-4 bg-pos-warning/10 rounded-[10px] border border-pos-warning/30">
        <div className="flex items-center justify-center w-12 h-12 bg-pos-warning rounded-full">
          <Star className="h-6 w-6 text-white fill-white" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">Puntos Disponibles</p>
          <p className="text-2xl font-bold text-pos-warning tabular-nums">{points.current_points}</p>
        </div>
        {points.accumulated_points > points.current_points && (
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Total Acumulado</p>
            <p className="text-sm font-semibold text-foreground tabular-nums">{points.accumulated_points}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5 text-pos-warning" />
          Puntos de Lealtad
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Points Display */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Current Points */}
          <div className="bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Award className="h-5 w-5" />
              <p className="text-sm font-medium opacity-90">Puntos Disponibles</p>
            </div>
            <p className="text-3xl font-bold tabular-nums">{points.current_points}</p>
            <p className="text-xs opacity-75 mt-1">Listos para usar</p>
          </div>

          {/* Accumulated Points */}
          <div className="bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-5 w-5" />
              <p className="text-sm font-medium opacity-90">Total Acumulado</p>
            </div>
            <p className="text-3xl font-bold tabular-nums">{points.accumulated_points}</p>
            <p className="text-xs opacity-75 mt-1">Histórico total</p>
          </div>

          {/* Redeemed Points */}
          <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Star className="h-5 w-5 fill-white" />
              <p className="text-sm font-medium opacity-90">Canjeados</p>
            </div>
            <p className="text-3xl font-bold tabular-nums">{redeemed}</p>
            <p className="text-xs opacity-75 mt-1">Puntos usados</p>
          </div>
        </div>

        {/* Points Info */}
        <div className="bg-accent border border-primary/20 rounded-lg p-3">
          <p className="text-sm text-foreground font-medium">Cómo ganar puntos</p>
          <ul className="text-xs text-muted-foreground mt-2 space-y-1 ml-4 list-disc">
            <li>1 punto por libra en servicios por peso</li>
            <li>1 punto por unidad en servicios por pieza</li>
            <li>Los puntos se acreditan automáticamente al pagar</li>
          </ul>
        </div>

        {/* Recent Transactions */}
        {showTransactions && transactions && transactions.length > 0 && (
          <div className="border-t border-border pt-4">
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Historial Reciente
            </h4>
            <div className="space-y-2">
              {transactions.map((transaction) => (
                <div
                  key={transaction.transaction_id}
                  className="flex items-center justify-between py-2 px-3 bg-muted/60 rounded"
                >
                  <div className="flex items-center gap-3">
                    {transaction.transaction_type === 'earning' ? (
                      <div className="w-8 h-8 rounded-full bg-pos-success/15 flex items-center justify-center">
                        <TrendingUp className="h-4 w-4 text-pos-success" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-pos-warning/15 flex items-center justify-center">
                        <Star className="h-4 w-4 text-pos-warning" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {transaction.transaction_type === 'earning' ? 'Puntos Ganados' : 'Puntos Canjeados'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(transaction.transaction_date).toLocaleDateString('es-DO', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={transaction.transaction_type === 'earning' ? 'default' : 'secondary'}
                    className={
                      transaction.transaction_type === 'earning'
                        ? 'bg-pos-success text-white'
                        : 'bg-pos-warning text-white'
                    }
                  >
                    {transaction.points_changed > 0 ? '+' : ''}
                    {transaction.points_changed}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
