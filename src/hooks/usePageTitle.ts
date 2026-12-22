import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const BRAND_NAME = 'Punto Lavandería';

const PAGE_TITLES: Record<string, string> = {
  '/': `Nuevo Pedido - ${BRAND_NAME}`,
  '/order-history': `Historial de Pedidos - ${BRAND_NAME}`,
  '/login': `Iniciar Sesión - ${BRAND_NAME}`,
  '/404': `Página No Encontrada - ${BRAND_NAME}`,
};

export const usePageTitle = (customTitle?: string, suffix?: string) => {
  const location = useLocation();

  useEffect(() => {
    let title = BRAND_NAME;
    
    if (customTitle) {
      title = `${customTitle} - ${BRAND_NAME}`;
    } else {
      title = PAGE_TITLES[location.pathname] || BRAND_NAME;
    }
    
    if (suffix) {
      title = title.replace(` - ${BRAND_NAME}`, ` ${suffix} - ${BRAND_NAME}`);
    }
    
    document.title = title;
  }, [location.pathname, customTitle, suffix]);
};

export const setPageTitle = (title: string) => {
  document.title = `${title} - ${BRAND_NAME}`;
};

export const updatePageTitleWithCount = (basePage: string, count?: number) => {
  const countSuffix = count !== undefined ? ` (${count})` : '';
  document.title = `${basePage}${countSuffix} - ${BRAND_NAME}`;
};
