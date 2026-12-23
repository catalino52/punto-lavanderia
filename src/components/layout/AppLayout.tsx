import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { StoreSelector } from '@/components/stores/StoreSelector';
import { useMobileBottomNavItems } from '@/hooks/useMobileBottomNavItems';
import { useStore } from '@/contexts/StoreContext';
import { AppSidebar } from './AppSidebar';
import { MobileBottomNav } from './MobileBottomNav';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { isOwner } = useStore();
  const navigate = useNavigate();
  const bottomNavItems = useMobileBottomNavItems();

  return (
    <SidebarProvider defaultOpen={false}>
      <AppSidebar />
      <SidebarInset className="w-full overflow-x-hidden bg-background text-foreground">
        {/* Top Header Bar with trigger */}
        <header
          className="sticky top-0 z-40 flex min-h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-4"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-6" />
          <div className="flex-1 min-w-0">
            <span className="text-sm font-bold text-foreground truncate">
              Punto Lavandería
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => navigate('/pos')}
            className="gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nuevo Pedido</span>
            <span className="sm:hidden">Pedido</span>
          </Button>
          {/* Store Selector for Owners */}
          {isOwner && (
            <div className="shrink-0">
              <StoreSelector />
            </div>
          )}
        </header>
        {/* Main Content */}
        <main className="flex-1 overflow-x-hidden bg-background text-foreground">
          <div className="mx-auto max-w-7xl px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 md:pb-6 lg:pb-8">
            {children}
          </div>
        </main>
        <MobileBottomNav items={bottomNavItems} />
      </SidebarInset>
    </SidebarProvider>
  );
};
