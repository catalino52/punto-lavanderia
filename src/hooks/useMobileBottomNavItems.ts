import { useNavigate, useLocation } from 'react-router-dom';
import { Home as HomeIcon, Plus, TrendingUp, History, Building2 } from 'lucide-react';
import { BottomNavItem } from '@/components/layout/MobileBottomNav';
import { useStore } from '@/contexts/StoreContext';
import { useLanguage } from '@/contexts/LanguageContext';

export const useMobileBottomNavItems = (): BottomNavItem[] => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isOwner } = useStore();
  const { t } = useLanguage();

  const items: Array<BottomNavItem | null> = [
    {
      id: 'home',
      title: t('nav.home'),
      icon: HomeIcon,
      active: location.pathname === '/home',
      onClick: () => navigate('/home'),
    },
    {
      id: 'orders',
      title: t('nav.newOrder'),
      icon: Plus,
      active: location.pathname === '/pos',
      onClick: () => navigate('/pos'),
      primary: true,
    },
    isOwner
      ? {
          id: 'reports',
          title: t('nav.reportsShort'),
          icon: TrendingUp,
          active: location.pathname === '/revenue-report',
          onClick: () => navigate('/revenue-report'),
        }
      : {
          id: 'reports',
          title: t('nav.historyShort'),
          icon: History,
          active: location.pathname === '/order-history',
          onClick: () => navigate('/order-history'),
        },
    isOwner
      ? {
          id: 'stores',
          title: t('nav.stores'),
          icon: Building2,
          active: location.pathname === '/stores',
          onClick: () => navigate('/stores'),
        }
      : null,
  ];

  return items.filter((item): item is BottomNavItem => item !== null);
};
