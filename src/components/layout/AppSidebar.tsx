import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import {
  LogOut,
  ClipboardList,
  Home,
  Settings,
  UserPlus,
  Store,
  Sparkles,
  PlusCircle,
  Smartphone,
  Users,
  MessageCircle,
  BarChart3,
  KeyRound,
  Receipt,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  WashingMachine,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AddCustomerDialog } from '@/components/pos/AddCustomerDialog';
import { ChangePasswordDialog } from '@/components/auth/ChangePasswordDialog';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useLanguage } from '@/contexts/LanguageContext';

// Constants for display truncation
const USER_INITIALS_MAX_LENGTH = 2;
const STORE_NAME_MAX_LENGTH = 10;

export const AppSidebar: React.FC = () => {
  const { user, signOut } = useAuth();
  const { currentStore, isOwner } = useStore();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { setOpenMobile, isMobile, state, toggleSidebar } = useSidebar();
  const { isInstalled } = usePWAInstall();
  const isCollapsed = state === 'collapsed' && !isMobile;

  const handleSignOut = async () => {
    await signOut();
  };

  const handleNavigation = (path: string) => {
    if (location.pathname !== path) {
      navigate(path);
    }
    // Close mobile sidebar after navigation
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  if (!user) return null;

  // Safely extract user initials, filtering out empty strings from split
  const userInitials = user.full_name
    ? user.full_name
        .split(' ')
        .filter((n) => n.length > 0)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, USER_INITIALS_MAX_LENGTH)
    : user.email?.substring(0, USER_INITIALS_MAX_LENGTH).toUpperCase() || 'U';

  // Main navigation items
  const mainMenuItems = [
    {
      title: t('nav.home'),
      icon: Home,
      path: '/home',
    },
    {
      title: t('nav.newOrder'),
      icon: PlusCircle,
      path: '/pos',
    },
    {
      title: t('nav.orderHistory'),
      icon: ClipboardList,
      path: '/order-history',
    },
    {
      title: t('nav.customers'),
      icon: Users,
      path: '/customers',
    },
    {
      title: t('nav.expenses'),
      icon: Receipt,
      path: '/expenses',
    },
  ];

  // Owner-only menu items
  const ownerMenuItems = [
    {
      title: t('nav.stores'),
      icon: Store,
      path: '/stores',
    },
    {
      title: t('nav.whatsapp'),
      icon: MessageCircle,
      path: '/whatsapp-broadcast',
    },
    {
      title: t('nav.revenueReport'),
      icon: BarChart3,
      path: '/revenue-report',
    },
  ];

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border transition-all duration-300">
      {/* Botón flotante creativo para plegar / expandir el menú en desktop */}
      {!isMobile && (
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? 'Expandir menú' : 'Plegar menú'}
          title={isCollapsed ? 'Expandir menú' : 'Plegar menú'}
          className="absolute -right-3.5 top-5 z-30 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-all duration-200 hover:scale-110 hover:border-primary hover:bg-primary hover:text-primary-foreground"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      )}

      {/* Header with Logo */}
      <SidebarHeader className="border-b border-sidebar-border">
        <div className={`flex items-center gap-2.5 px-2 py-2.5 ${isCollapsed ? 'justify-center px-0' : ''}`}>
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-200 hover:scale-105">
            <WashingMachine className="h-5 w-5" />
          </div>
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <h1 className="text-[15px] font-extrabold tracking-tight text-sidebar-foreground truncate">Punto Lavandería</h1>
                <p className="text-[11px] font-medium text-muted-foreground truncate">Sistema POS</p>
              </div>
              <LanguageSelector compact />
            </>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>{t('nav.mainMenu')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton
                    onClick={() => handleNavigation(item.path)}
                    isActive={location.pathname === item.path}
                    tooltip={item.title}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Quick Actions */}
        <SidebarGroup>
          <SidebarGroupLabel>{t('nav.quickActions')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <AddCustomerDialog
                  trigger={
                    <SidebarMenuButton tooltip={t('nav.addCustomer')}>
                      <UserPlus className="h-4 w-4" />
                      <span>{t('nav.addCustomer')}</span>
                    </SidebarMenuButton>
                  }
                />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Owner-only Management Section */}
        {isOwner && (
          <SidebarGroup>
            <Collapsible defaultOpen className="group/collapsible">
              <SidebarGroupLabel asChild>
                <CollapsibleTrigger className="flex w-full items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    {t('nav.manage')}
                  </span>
                  <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                </CollapsibleTrigger>
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {ownerMenuItems.map((item) => (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          onClick={() => handleNavigation(item.path)}
                          isActive={location.pathname === item.path}
                          tooltip={item.title}
                        >
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </Collapsible>
          </SidebarGroup>
        )}

        {/* Settings Section */}
        <SidebarGroup>
          <SidebarGroupLabel>{t('nav.settings')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => handleNavigation('/services')}
                  isActive={location.pathname === '/services'}
                  tooltip="Servicios y precios"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Servicios y precios</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {!isInstalled && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => handleNavigation('/install')}
                    isActive={location.pathname === '/install'}
                    tooltip={t('nav.installApp')}
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>{t('nav.installApp')}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                <ChangePasswordDialog
                  trigger={
                    <SidebarMenuButton tooltip={t('nav.changePassword')}>
                      <KeyRound className="h-4 w-4" />
                      <span>{t('nav.changePassword')}</span>
                    </SidebarMenuButton>
                  }
                />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer with compact theme icon + User Profile */}
      <SidebarFooter className={`border-t border-sidebar-border space-y-2 ${isCollapsed ? 'p-2 items-center' : 'p-2.5'}`}>
        {isCollapsed && (
          <ThemeToggle variant="menu" className="h-9 w-9" />
        )}
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="w-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start flex-1 min-w-0">
                    <span className="text-sm font-medium truncate w-full">
                      {user.full_name || user.email?.split('@')[0] || 'Usuario'}
                    </span>
                    <span className="text-xs text-muted-foreground truncate w-full">
                      {user.role === 'laundry_owner' ? t('nav.owner') : t('nav.staff')}
                    </span>
                  </div>
                  {currentStore && (
                    <Badge variant="secondary" className="text-xs ml-auto flex-shrink-0">
                      {currentStore.store_name.substring(0, STORE_NAME_MAX_LENGTH)}
                      {currentStore.store_name.length > STORE_NAME_MAX_LENGTH ? '...' : ''}
                    </Badge>
                  )}
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56"
              >
                <div className="px-3 py-2">
                  <p className="text-sm font-medium">{user.full_name || user.email?.split('@')[0]}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  {currentStore && (
                    <Badge variant="secondary" className="mt-2 text-xs">
                      {currentStore.store_name}
                    </Badge>
                  )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="h-4 w-4 mr-2" />
                  {t('nav.signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
        {isCollapsed ? (
          <button
            type="button"
            onClick={handleSignOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary hover:bg-accent"
          >
            <LogOut className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex flex-1 items-center justify-center gap-2 rounded-[10px] border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-accent"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
            <ThemeToggle variant="menu" className="h-9 w-9 flex-shrink-0 rounded-[10px]" />
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
};
