import React from 'react';
import { StoreManagement } from '@/components/stores/StoreManagement';
import { usePageTitle } from '@/hooks/usePageTitle';

export const StoreManagementPage: React.FC = () => {
  usePageTitle('Gestión de Sucursales');

  return <StoreManagement />;
};
