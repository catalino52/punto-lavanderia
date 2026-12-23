import { supabase, isBackendConfigured } from '@/integrations/supabase/client';

export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  role: 'staff' | 'laundry_owner';
  store_id?: string;
  is_active: boolean;
}

export interface AuthSession {
  user: User;
  token: string;
  expires_at: number;
}

class AuthService {
  private static instance: AuthService;
  private session: AuthSession | null = null;

  private constructor() {
    // Load session from localStorage on initialization
    this.loadSession();
  }

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  private saveSession(session: AuthSession): void {
    localStorage.setItem('auth_session', JSON.stringify(session));
    this.session = session;
  }

  private loadSession(): void {
    try {
      const stored = localStorage.getItem('auth_session');
      if (stored) {
        const session = JSON.parse(stored) as AuthSession;
        // Check if session is still valid
        if (Date.now() < session.expires_at) {
          this.session = session;
        } else {
          this.clearSession();
        }
      }
    } catch (error) {
      console.error('Error loading session:', error);
      this.clearSession();
    }
  }

  private clearSession(): void {
    localStorage.removeItem('auth_session');
    this.session = null;
  }

  private generateToken(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  private getLocalUsers(): Array<User & { password: string }> {
    try {
      const raw = localStorage.getItem('pl_local_users');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveLocalUsers(users: Array<User & { password: string }>): void {
    localStorage.setItem('pl_local_users', JSON.stringify(users));
  }

  private getLocalStores(): Array<Record<string, unknown>> {
    try {
      const raw = localStorage.getItem('pl_local_stores');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveLocalStores(stores: Array<Record<string, unknown>>): void {
    localStorage.setItem('pl_local_stores', JSON.stringify(stores));
  }

  async signUp(email: string, password: string, fullName?: string, phone?: string, role: 'staff' | 'laundry_owner' = 'staff', storeData?: { name: string; address?: string; phone?: string; }, setSession: boolean = true): Promise<User> {
    // Registro autónomo local cuando aún no hay backend conectado (sin Supabase).
    if (!isBackendConfigured) {
      const normalizedEmail = email.trim().toLowerCase();
      const users = this.getLocalUsers();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail) || normalizedEmail === 'demo@puntolavanderia.local') {
        throw new Error('Ya existe una cuenta registrada con ese correo electrónico.');
      }

      const now = new Date().toISOString();
      const userId = `local-user-${Date.now()}`;
      const newStoreId = storeData?.name ? `local-store-${Date.now()}` : undefined;

      const user: User = {
        id: userId,
        email: normalizedEmail,
        full_name: fullName || normalizedEmail.split('@')[0],
        phone: phone || undefined,
        role,
        store_id: newStoreId,
        is_active: true,
      };

      users.push({ ...user, password });
      this.saveLocalUsers(users);

      if (role === 'laundry_owner' && storeData?.name && newStoreId) {
        const stores = this.getLocalStores();
        stores.push({
          store_id: newStoreId,
          store_name: storeData.name,
          store_description: 'Sucursal principal',
          store_address: storeData.address || '',
          store_phone: storeData.phone || phone || '',
          store_email: normalizedEmail,
          is_active: true,
          is_owner: true,
          created_at: now,
          updated_at: now,
          owner_id: userId,
        });
        this.saveLocalStores(stores);
      }

      if (setSession) {
        this.saveSession({
          user,
          token: this.generateToken(),
          expires_at: Date.now() + 24 * 60 * 60 * 1000,
        });
      }

      return user;
    }

    try {
      const { data, error } = await supabase.rpc('create_user', {
        user_email: email,
        user_password: password,
        user_full_name: fullName || null,
        user_phone: phone || null,
        user_role: role
      });

      if (error) {
        throw new Error(error.message);
      }

      // Fetch the created user
      const { data: userData, error: fetchError } = await supabase
        .from('users')
        .select('id, email, full_name, phone, role, store_id, is_active')
        .eq('id', data)
        .single();

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      let storeId = userData.store_id;

      // If owner signup and store data provided, create store (owner_id will be set by RPC)
      // Note: For owners, we keep users.store_id NULL and track ownership via stores.owner_id
      if (role === 'laundry_owner' && storeData && storeData.name) {
        try {
          // createStoreForUser RPC will set stores.owner_id = userData.id
          const newStoreId = await this.createStoreForUser(userData.id, storeData);
          // Do NOT update users.store_id for owners - keep it null per multi-tenant design
        } catch (storeError) {
          // If store creation fails, remove the created user record to avoid orphan
          try {
            await supabase.from('users').delete().eq('id', userData.id);
          } catch (cleanupErr) {
            console.error('Cleanup failed after store creation failure:', cleanupErr);
          }
          throw new Error(storeError instanceof Error ? storeError.message : String(storeError));
        }
      }

      const user: User = {
        id: userData.id,
        email: userData.email,
        full_name: userData.full_name,
        phone: userData.phone,
        role: userData.role as 'staff' | 'laundry_owner',
        store_id: storeId,
        is_active: userData.is_active
      };

      // Create session (only if caller wants to set it)
      if (setSession) {
        const session: AuthSession = {
          user,
          token: this.generateToken(),
          expires_at: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
        };

        this.saveSession(session);
      }

      return user;
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  }

  async signIn(email: string, password: string): Promise<User> {
    const normalizedEmail = email.trim().toLowerCase();

    if (
      (import.meta.env.DEV || !isBackendConfigured) &&
      (normalizedEmail === 'clientes' ||
        normalizedEmail === 'cliente' ||
        normalizedEmail === 'clientes@puntolavanderia.local')
    ) {
      if (password !== '123456') {
        throw new Error('Contraseña incorrecta.');
      }
      const showcaseUser: User = {
        id: 'cliente-demo-001',
        email: 'clientes@puntolavanderia.local',
        full_name: 'Cliente Demo',
        phone: '(809)-560-8940',
        role: 'staff',
        store_id: 'demo-store-001',
        is_active: true,
      };
      this.saveSession({
        user: showcaseUser,
        token: 'cliente-demo-token',
        expires_at: Date.now() + 24 * 60 * 60 * 1000,
      });
      return showcaseUser;
    }

    if (
      (import.meta.env.DEV || !isBackendConfigured) &&
      normalizedEmail === 'puntolava@hotmail.com'
    ) {
      if (password !== '159123') {
        throw new Error('Contraseña incorrecta.');
      }
      const staffUser: User = {
        id: 'staff-puntolava-001',
        email: 'puntolava@hotmail.com',
        full_name: 'Usuario Lavandería',
        phone: '809-555-0159',
        role: 'staff',
        store_id: 'demo-store-001',
        is_active: true,
      };
      this.saveSession({
        user: staffUser,
        token: 'demo-staff-token',
        expires_at: Date.now() + 24 * 60 * 60 * 1000,
      });
      return staffUser;
    }

    if (
      (import.meta.env.DEV || !isBackendConfigured) &&
      normalizedEmail === 'demo@puntolavanderia.local'
    ) {
      if (password !== '123456') {
        throw new Error('Contraseña incorrecta para la cuenta demo.');
      }
      return this.signInDemo();
    }

    if (!isBackendConfigured) {
      const localUser = this.getLocalUsers().find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (!localUser || localUser.password !== password) {
        throw new Error('Correo o contraseña incorrectos.');
      }
      const { password: _ignored, ...safeUser } = localUser;
      this.saveSession({
        user: safeUser,
        token: this.generateToken(),
        expires_at: Date.now() + 24 * 60 * 60 * 1000,
      });
      return safeUser;
    }

    try {
      const { data, error } = await supabase.rpc('verify_user_credentials', {
        user_email: email,
        user_password: password
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data || data.length === 0) {
        throw new Error('Invalid email or password');
      }

      const userData = data[0];
      
      // Get store_id from users table
      const { data: userStoreData } = await supabase
        .from('users')
        .select('store_id')
        .eq('id', userData.user_id)
        .single();
      
      const user: User = {
        id: userData.user_id,
        email: userData.email,
        full_name: userData.full_name,
        phone: userData.phone,
        role: userData.role as 'staff' | 'laundry_owner',
        store_id: userStoreData?.store_id,
        is_active: userData.is_active
      };

      // Create session
      const session: AuthSession = {
        user,
        token: this.generateToken(),
        expires_at: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
      };

      this.saveSession(session);
      return user;
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  }

  // Decode a JWT payload (base64url) without verifying the signature.
  // Used to read the Google ID token claims client-side.
  private decodeJwtPayload(token: string): Record<string, unknown> {
    const payload = token.split('.')[1];
    if (!payload) {
      throw new Error('Invalid token');
    }
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  }

  async signInWithGoogle(credential: string): Promise<User> {
    try {
      const claims = this.decodeJwtPayload(credential);
      const email = claims.email as string | undefined;
      const name = (claims.name as string | undefined) ?? null;
      const sub = (claims.sub as string | undefined) ?? null;

      if (!email) {
        throw new Error('Google account did not return an email');
      }

      const { data, error } = await supabase.rpc('signin_with_google', {
        google_email: email,
        google_name: name,
        google_sub: sub,
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data || data.length === 0) {
        throw new Error('Google sign-in failed');
      }

      const userData = data[0];

      // Resolve store_id (staff have it on the user row; owners track via stores.owner_id).
      const { data: userStoreData } = await supabase
        .from('users')
        .select('store_id')
        .eq('id', userData.user_id)
        .single();

      const user: User = {
        id: userData.user_id,
        email: userData.email,
        full_name: userData.full_name,
        phone: userData.phone,
        role: userData.role as 'staff' | 'laundry_owner',
        store_id: userStoreData?.store_id,
        is_active: userData.is_active,
      };

      const session: AuthSession = {
        user,
        token: this.generateToken(),
        expires_at: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
      };

      this.saveSession(session);
      return user;
    } catch (error) {
      console.error('Google sign in error:', error);
      throw error;
    }
  }

  signOut(): void {
    this.clearSession();
  }

  getCurrentUser(): User | null {
    return this.session?.user || null;
  }

  getSession(): AuthSession | null {
    return this.session;
  }

  isAuthenticated(): boolean {
    return this.session !== null && Date.now() < this.session.expires_at;
  }

  // Store management methods
  private async createStoreForUser(userId: string, storeData: { name: string; address?: string; phone?: string; }): Promise<string> {
    const { data, error } = await supabase.rpc('create_store', {
      user_id: userId,
      store_name: storeData.name,
      store_description: `Store owned by user`,
      store_address: storeData.address ?? null,
      store_phone: storeData.phone ?? null,
      store_email: null
    });

    if (error) {
      console.error('createStoreForUser: RPC error:', error);
      throw new Error(error.message);
    }

    // RPC returns the created store UUID
    return data as string;
  }

  async createStore(storeData: {
    name: string;
    description?: string;
    address?: string;
    phone?: string;
    email?: string;
  }): Promise<string> {
    if (!this.isAuthenticated()) {
      throw new Error('Usuario no autenticado');
    }

    if (!isBackendConfigured) {
      const now = new Date().toISOString();
      const storeId = `local-store-${Date.now()}`;
      const stores = this.getLocalStores();
      stores.push({
        store_id: storeId,
        store_name: storeData.name,
        store_description: storeData.description || '',
        store_address: storeData.address || '',
        store_phone: storeData.phone || '',
        store_email: storeData.email || '',
        is_active: true,
        is_owner: true,
        created_at: now,
        updated_at: now,
        owner_id: this.session!.user.id,
      });
      this.saveLocalStores(stores);
      return storeId;
    }

    const { data, error } = await supabase.rpc('create_store', {
      user_id: this.session!.user.id,
      store_name: storeData.name,
      store_description: storeData.description,
      store_address: storeData.address,
      store_phone: storeData.phone,
      store_email: storeData.email
    });

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  async updateStore(
    storeId: string,
    storeData: { name: string; address?: string | null; phone?: string | null }
  ): Promise<void> {
    if (!this.isAuthenticated()) {
      throw new Error('Usuario no autenticado');
    }

    if (!isBackendConfigured) {
      const stores = this.getLocalStores();
      const idx = stores.findIndex((s) => s.store_id === storeId);
      if (idx >= 0) {
        stores[idx] = {
          ...stores[idx],
          store_name: storeData.name,
          store_address: storeData.address ?? '',
          store_phone: storeData.phone ?? '',
          updated_at: new Date().toISOString(),
        };
        this.saveLocalStores(stores);
      }
      return;
    }

    // Uses a SECURITY DEFINER RPC because RLS blocks direct stores updates under
    // the app's custom auth (auth.uid() is null).
    const { error } = await supabase.rpc('update_store', {
      user_id: this.session!.user.id,
      target_store_id: storeId,
      store_name: storeData.name,
      store_address: storeData.address ?? null,
      store_phone: storeData.phone ?? null,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async setStoreWaSender(storeId: string, senderId: string | null): Promise<void> {
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated');
    }

    const { error } = await supabase.rpc('set_store_wa_sender', {
      user_id: this.session!.user.id,
      target_store_id: storeId,
      p_wa_sender_id: senderId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async setStoreWaUseStoreNumber(storeId: string, enabled: boolean): Promise<void> {
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated');
    }

    const { error } = await supabase.rpc('set_store_wa_use_store_number', {
      user_id: this.session!.user.id,
      target_store_id: storeId,
      p_enabled: enabled,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async setStoreFeatureFlags(
    storeId: string,
    flags: { enableQr: boolean; enablePoints: boolean; enableOfflineMode: boolean }
  ): Promise<void> {
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated');
    }

    const { error } = await supabase.rpc('set_store_feature_flags', {
      user_id: this.session!.user.id,
      target_store_id: storeId,
      p_enable_qr: flags.enableQr,
      p_enable_points: flags.enablePoints,
      p_enable_offline_mode: flags.enableOfflineMode,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async assignStaffToStore(staffUserId: string, storeId: string): Promise<boolean> {
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated');
    }

    // Always use the current session user ID (the owner)
    const ownerUserId = this.session!.user.id;

    // Verify the user in DB is actually a laundry_owner
    try {
      const { data: ownerData, error: ownerError } = await supabase
        .from('users')
        .select('id, role')
        .eq('id', ownerUserId)
        .single();

      if (ownerError) {
        console.error('assignStaffToStore: error fetching owner from users table', ownerError);
        throw new Error(ownerError.message);
      }

      if (!ownerData || ownerData.role !== 'laundry_owner') {
        throw new Error('Current user is not a laundry owner');
      }
    } catch (err) {
      console.error('assignStaffToStore: owner verification failed', err);
      throw err;
    }

    const { data, error } = await supabase.rpc('assign_staff_to_store', {
      user_id: ownerUserId,
      staff_user_id: staffUserId,
      target_store_id: storeId
    });

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  signInDemo(): User {
    if (!import.meta.env.DEV && isBackendConfigured) {
      throw new Error('El modo demo no está disponible cuando el backend está configurado.');
    }

    const demoUser: User = {
      id: 'demo-owner-001',
      email: 'demo@puntolavanderia.local',
      full_name: 'Administrador Demo',
      phone: '809-555-0100',
      role: 'laundry_owner',
      store_id: 'demo-store-001',
      is_active: true,
    };

    this.saveSession({
      user: demoUser,
      token: 'demo-local-token',
      expires_at: Date.now() + 24 * 60 * 60 * 1000,
    });

    return demoUser;
  }

  async getUserStores() {
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated');
    }

    // Sesión local / demo (sin Supabase): devuelve sucursales del usuario desde localStorage.
    if (!isBackendConfigured || (import.meta.env.DEV && this.session?.user.id === 'demo-owner-001')) {
      const localStores = this.getLocalStores().filter(
        (s) => s.owner_id === this.session?.user.id || s.store_id === this.session?.user.store_id
      );

      if (
        this.session?.user.id === 'staff-puntolava-001' ||
        this.session?.user.id === 'cliente-demo-001'
      ) {
        return [
          {
            store_id: 'demo-store-001',
            store_name: 'Punto Lavandería - Centro',
            store_description: 'Sucursal principal de demostración',
            store_address: 'Av. Principal #100',
            store_phone: '(809)-560-8940',
            store_email: 'clientes@puntolavanderia.local',
            is_active: true,
            is_owner: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            owner_id: 'demo-owner-001',
          },
        ];
      }

      if (this.session?.user.id === 'demo-owner-001') {
        const hasDefaultDemo = localStores.some((s) => s.store_id === 'demo-store-001');
        if (!hasDefaultDemo) {
          localStores.unshift({
            store_id: 'demo-store-001',
            store_name: 'Punto Lavandería - Centro',
            store_description: 'Sucursal principal de demostración',
            store_address: 'Av. Principal #100',
            store_phone: '809-555-0100',
            store_email: 'demo@puntolavanderia.local',
            is_active: true,
            is_owner: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            owner_id: 'demo-owner-001',
          });
        }
      }

      return localStores;
    }

    const { data, error } = await supabase.rpc('get_user_stores_by_userid', {
      user_id: this.session!.user.id
    });

    if (error) {
      console.error('getUserStores: RPC error:', error);
      throw new Error(error.message);
    }

    return data;
  }

  isOwner(): boolean {
    return this.session?.user.role === 'laundry_owner';
  }

  isStaff(): boolean {
    return this.session?.user.role === 'staff';
  }

  hasStoreAccess(storeId: string): boolean {
    if (!this.session) return false;
    
    const user = this.session.user;
    if (user.role === 'laundry_owner') return true; // Owners can access all their stores
    
    return user.store_id === storeId; // Staff can only access their assigned store
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (!this.isAuthenticated()) {
      throw new Error('Pengguna tidak terautentikasi');
    }

    const userId = this.session!.user.id;

    const { data, error } = await supabase.rpc('change_user_password', {
      user_id: userId,
      current_password: currentPassword,
      new_password: newPassword
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error('Gagal mengubah password');
    }
  }
}

export const authService = AuthService.getInstance();
