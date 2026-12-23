import { EnhancedLaundryPOS } from '@/components/pos/EnhancedLaundryPOS';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { History } from 'lucide-react';

const Index = () => {
  usePageTitle('Nuevo Pedido');
  const navigate = useNavigate();

  return (
    <div className="space-y-4 sm:space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[25px] font-bold leading-tight text-foreground">Nuevo Pedido</h1>
          <p className="text-[13px] text-muted-foreground">Crea un pedido de lavandería</p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate('/order-history')}
          className="flex-shrink-0 gap-2 rounded-[10px] border-border bg-card hover:border-primary"
        >
          <History className="h-4 w-4" />
          <span className="hidden sm:inline">Historial de Pedidos</span>
        </Button>
      </div>

      {/* POS Content */}
      <EnhancedLaundryPOS />
    </div>
  );
};

export default Index;
