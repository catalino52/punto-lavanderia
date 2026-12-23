import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { supabase, isBackendConfigured } from '@/integrations/supabase/client';
import { useStore } from '@/contexts/StoreContext';
import { useToast } from './use-toast';
import { offlineDb } from '@/lib/offlineDb';

// Service data interface matching the database schema
export interface ServiceData {
  id: string;
  store_id: string;
  name: string;
  description?: string;
  category: 'wash' | 'dry' | 'special' | 'ironing' | 'folding' | 'detergent' | 'perfume' | 'softener' | 'other_goods';
  item_type?: 'service' | 'product';
  unit_price?: number;
  kilo_price?: number;
  supports_unit: boolean;
  supports_kilo: boolean;
  duration_value: number;
  duration_unit: 'hours' | 'days';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Form data interface for creating/updating services
export interface ServiceFormData {
  name: string;
  description?: string;
  category: 'wash' | 'dry' | 'special' | 'ironing' | 'folding' | 'detergent' | 'perfume' | 'softener' | 'other_goods';
  item_type?: 'service' | 'product';
  unit_price?: number;
  kilo_price?: number;
  supports_unit: boolean;
  supports_kilo: boolean;
  duration_value: number;
  duration_unit: 'hours' | 'days';
  is_active?: boolean;
}

// Default starter services seeded for a new store so the POS is usable
// immediately. Keep in sync with the create_store() SQL function
// (supabase/migrations/20260621000000_seed_default_services_on_store_create.sql).
export const DEFAULT_SERVICES: ServiceFormData[] = [
  {
    name: 'Lavado Exprés',
    description: 'Lavado rápido en 24 horas',
    category: 'wash',
    unit_price: 300,
    kilo_price: 150,
    supports_unit: true,
    supports_kilo: true,
    duration_value: 1,
    duration_unit: 'days',
  },
  {
    name: 'Lavado Regular',
    description: 'Lavado y secado completo',
    category: 'wash',
    unit_price: 200,
    kilo_price: 100,
    supports_unit: true,
    supports_kilo: true,
    duration_value: 3,
    duration_unit: 'days',
  },
  {
    name: 'Planchado',
    description: 'Servicio de planchado y prensado',
    category: 'ironing',
    unit_price: 75,
    kilo_price: 120,
    supports_unit: true,
    supports_kilo: true,
    duration_value: 2,
    duration_unit: 'days',
  },
  {
    name: 'Lavado en Seco',
    description: 'Limpieza delicada en seco',
    category: 'dry',
    unit_price: 350,
    kilo_price: 0,
    supports_unit: true,
    supports_kilo: false,
    duration_value: 4,
    duration_unit: 'days',
  },
];

const getLocalServicesKey = (storeId: string) => `pl_local_services_v2_${storeId}`;

const readLocalServices = (storeId: string): ServiceData[] => {
  try {
    const raw = localStorage.getItem(getLocalServicesKey(storeId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignorar error de lectura local
  }
  const now = new Date().toISOString();
  const initial: ServiceData[] = DEFAULT_SERVICES.map((svc, i) => ({
    ...svc,
    id: `demo-service-${i + 1}`,
    store_id: storeId,
    is_active: true,
    created_at: now,
    updated_at: now,
  }));
  try {
    localStorage.setItem(getLocalServicesKey(storeId), JSON.stringify(initial));
  } catch {
    // ignorar error de escritura local
  }
  return initial;
};

const writeLocalServices = (storeId: string, services: ServiceData[]) => {
  try {
    localStorage.setItem(getLocalServicesKey(storeId), JSON.stringify(services));
  } catch {
    // ignorar error de escritura local
  }
};

// Hook to fetch services for the current store
export const useServices = (category?: string) => {
  const { currentStore } = useStore();
  
  return useQuery({
    queryKey: ['services', currentStore?.store_id, category],
    queryFn: async (): Promise<ServiceData[]> => {
      const storeId = currentStore?.store_id;
      if (!storeId) {
        throw new Error('No store selected');
      }

      if (!isBackendConfigured) {
        const localServices = readLocalServices(storeId).filter((s) => s.is_active !== false);
        return category ? localServices.filter((s) => s.category === category) : localServices;
      }

      const readCachedServices = async (): Promise<ServiceData[]> => {
        const cached = await offlineDb.cachedServices.get(storeId);
        const services = cached?.services ?? [];
        return category ? services.filter((s) => s.category === category) : services;
      };

      if (!navigator.onLine) {
        return readCachedServices();
      }

      try {
        let query = supabase
          .from('services')
          .select('*')
          .eq('store_id', storeId)
          .eq('is_active', true)
          .order('name', { ascending: true });

        if (category) {
          query = query.eq('category', category);
        }

        const { data, error } = await query;

        if (error) {
          console.error('Error fetching services:', error);
          throw error;
        }

        const services = data || [];
        // Write-through the full-catalog fetch into the offline cache so
        // order creation still has last-known prices when connectivity
        // drops. Skipped for category-scoped queries so the cache always
        // holds the complete catalog, not a partial slice.
        if (!category) {
          offlineDb.cachedServices.put({ storeId, services, cachedAt: Date.now() }).catch(() => {});
        }
        return services;
      } catch (error) {
        console.error('Error in useServices:', error);
        return readCachedServices();
      }
    },
    enabled: !!currentStore?.store_id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Reads when the current store's service catalog was last cached for
// offline use, so the UI can show "prices as of [time]" while offline.
export const useCachedServicesMeta = (storeId?: string) => {
  const cached = useLiveQuery(
    () => (storeId ? offlineDb.cachedServices.get(storeId) : undefined),
    [storeId]
  );
  return cached?.cachedAt ?? null;
};

// Hook to fetch services by category
export const useServicesByCategory = (category: string) => {
  const servicesQuery = useServices(category);
  return {
    ...servicesQuery,
    services: servicesQuery.data || [],
  };
};

// Hook to create a new service
export const useCreateService = () => {
  const queryClient = useQueryClient();
  const { currentStore } = useStore();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (serviceData: ServiceFormData): Promise<ServiceData> => {
      if (!currentStore?.store_id) {
        throw new Error('No store selected');
      }

      if (!isBackendConfigured) {
        const now = new Date().toISOString();
        const newService: ServiceData = {
          ...serviceData,
          id: `local-service-${Date.now()}`,
          store_id: currentStore.store_id,
          is_active: serviceData.is_active ?? true,
          created_at: now,
          updated_at: now,
        };
        const current = readLocalServices(currentStore.store_id);
        writeLocalServices(currentStore.store_id, [...current, newService]);
        return newService;
      }

      const { data, error } = await supabase
        .from('services')
        .insert([{
          ...serviceData,
          store_id: currentStore.store_id,
          is_active: serviceData.is_active ?? true,
        }])
        .select()
        .single();

      if (error) {
        console.error('Error creating service:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({
        title: 'Listo',
        description: 'Servicio creado correctamente',
      });
    },
    onError: (error) => {
      console.error('Error creating service:', error);
      toast({
        title: 'Error',
        description: 'No se pudo crear el servicio',
        variant: 'destructive',
      });
    },
  });
};

// Hook to seed the default starter services for the current store in one batch.
// Used by empty-state CTAs (POS notice, Service Management) so a new owner can
// get a working catalog with a single tap.
export const useSeedDefaultServices = () => {
  const queryClient = useQueryClient();
  const { currentStore } = useStore();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (): Promise<void> => {
      if (!currentStore?.store_id) {
        throw new Error('No store selected');
      }

      if (!isBackendConfigured) {
        const now = new Date().toISOString();
        const seeded: ServiceData[] = DEFAULT_SERVICES.map((service, i) => ({
          ...service,
          id: `demo-service-${i + 1}`,
          store_id: currentStore.store_id,
          is_active: true,
          created_at: now,
          updated_at: now,
        }));
        writeLocalServices(currentStore.store_id, seeded);
        return;
      }

      const { error } = await supabase
        .from('services')
        .insert(
          DEFAULT_SERVICES.map((service) => ({
            ...service,
            store_id: currentStore.store_id,
            is_active: true,
          }))
        );

      if (error) {
        console.error('Error seeding default services:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({
        title: 'Listo',
        description: 'Servicios iniciales cargados correctamente',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los servicios iniciales',
        variant: 'destructive',
      });
    },
  });
};

// Hook to update a service
export const useUpdateService = () => {
  const queryClient = useQueryClient();
  const { currentStore } = useStore();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ServiceFormData> }): Promise<ServiceData> => {
      if (!isBackendConfigured) {
        const storeId = currentStore?.store_id;
        if (!storeId) throw new Error('No store selected');
        const current = readLocalServices(storeId);
        let updated: ServiceData | null = null;
        const next = current.map((svc) => {
          if (svc.id === id) {
            updated = { ...svc, ...data, updated_at: new Date().toISOString() };
            return updated;
          }
          return svc;
        });
        writeLocalServices(storeId, next);
        if (!updated) throw new Error('Service not found');
        return updated;
      }

      const { data: updatedService, error } = await supabase
        .from('services')
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating service:', error);
        throw error;
      }

      return updatedService;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({
        title: 'Listo',
        description: 'Servicio actualizado correctamente',
      });
    },
    onError: (error) => {
      console.error('Error updating service:', error);
      toast({
        title: 'Error',
        description: 'No se pudo actualizar el servicio',
        variant: 'destructive',
      });
    },
  });
};

/**
 * Indica si un servicio pertenece a los 4 servicios base de Punto Lavandería.
 * Los servicios base se pueden editar, pero no eliminar.
 */
export const isBaseService = (id: string): boolean => {
  return (
    id === 'demo-service-1' ||
    id === 'demo-service-2' ||
    id === 'demo-service-3' ||
    id === 'demo-service-4'
  );
};

// Hook to delete a service
export const useDeleteService = () => {
  const queryClient = useQueryClient();
  const { currentStore } = useStore();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      if (isBaseService(id)) {
        throw new Error('Los 4 servicios base no se pueden eliminar, solo editar.');
      }

      if (!isBackendConfigured) {
        const storeId = currentStore?.store_id;
        if (!storeId) throw new Error('No store selected');
        const current = readLocalServices(storeId);
        writeLocalServices(
          storeId,
          current.map((svc) =>
            svc.id === id ? { ...svc, is_active: false, updated_at: new Date().toISOString() } : svc
          )
        );
        return;
      }

      // Soft delete by setting is_active to false
      const { error } = await supabase
        .from('services')
        .update({ 
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) {
        console.error('Error deleting service:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({
        title: 'Listo',
        description: 'Servicio eliminado correctamente',
      });
    },
    onError: (error: Error) => {
      console.error('Error deleting service:', error);
      toast({
        title: 'No permitido',
        description: error?.message || 'No se pudo eliminar el servicio',
        variant: 'destructive',
      });
    },
  });
};
