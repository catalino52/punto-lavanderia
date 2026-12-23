import React, { useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Loader2, Eye, EyeOff, ChevronDown } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageLoading } from '@/components/ui/loading-spinner';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useLanguage } from '@/contexts/LanguageContext';
import { isBackendConfigured } from '@/integrations/supabase/client';

interface LoginForm {
  email: string;
  password: string;
}

interface SignUpForm extends LoginForm {
  fullName: string;
  phone: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
}

export const Login: React.FC = () => {
  const { user, loading, signIn, signInDemo, signUp } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const defaultTab = searchParams.get('tab') === 'signup' ? 'signup' : 'login';
  const [isLoading, setIsLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showStoreDetails, setShowStoreDetails] = useState(false);

  usePageTitle('Iniciar Sesión');
  usePageMeta({
    description:
      'Inicia sesión o regístrate como propietario de lavandería en Punto Lavandería.',
    path: '/login',
  });

  const loginForm = useForm<LoginForm>();
  const signUpForm = useForm<SignUpForm>();

  // Redirect if already authenticated
  if (user) {
    const from = location.state?.from?.pathname || '/home';
    return <Navigate to={from} replace />;
  }

  const handleLogin = async (data: LoginForm) => {
    try {
      setIsLoading(true);
      await signIn(data.email, data.password);
    } catch (error) {
      // Error is handled in the auth context
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (data: SignUpForm) => {
    try {
      setIsLoading(true);
      const role = 'laundry_owner';
      const storeData = {
        name: data.storeName,
        address: data.storeAddress || undefined,
        phone: data.storePhone || undefined
      };
      await signUp(data.email, data.password, data.fullName, data.phone, role, storeData);
    } catch (error) {
      // Error is handled in the auth context
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return <PageLoading text="Cargando..." />;
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background px-4 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <LanguageSelector />
        <ThemeToggle showLabel className="rounded-full" />
      </div>
      <Card className="relative z-10 w-full max-w-md border-border/80 shadow-strong rounded-3xl">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-3 h-14 w-14 rounded-full border-[7px] border-primary bg-primary/15 shadow-sm" />
          <CardTitle className="text-2xl font-extrabold tracking-tight">Punto Lavandería</CardTitle>
          <CardDescription>{t('auth.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={defaultTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">{t('auth.login')}</TabsTrigger>
              <TabsTrigger value="signup">{t('auth.signup')}</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Correo electrónico</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="Ingresa tu correo electrónico"
                    {...loginForm.register('email', {
                      required: 'El correo electrónico es obligatorio',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Correo electrónico no válido'
                      }
                    })}
                  />
                  {loginForm.formState.errors.email && (
                    <p className="text-sm text-destructive">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      placeholder="Ingresa tu contraseña"
                      className="pr-10"
                      {...loginForm.register('password', {
                        required: 'La contraseña es obligatoria',
                        minLength: {
                          value: 6,
                          message: 'La contraseña debe tener al menos 6 caracteres'
                        }
                      })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  {loginForm.formState.errors.password && (
                    <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Iniciar Sesión
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={signUpForm.handleSubmit(handleSignUp)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-fullname">Nombre completo</Label>
                  <Input
                    id="signup-fullname"
                    type="text"
                    placeholder="Ingresa tu nombre completo"
                    {...signUpForm.register('fullName', {
                      required: 'El nombre completo es obligatorio'
                    })}
                  />
                  {signUpForm.formState.errors.fullName && (
                    <p className="text-sm text-destructive">{signUpForm.formState.errors.fullName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-email">Correo electrónico</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="Ingresa tu correo electrónico"
                    {...signUpForm.register('email', {
                      required: 'El correo electrónico es obligatorio',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Correo electrónico no válido'
                      }
                    })}
                  />
                  {signUpForm.formState.errors.email && (
                    <p className="text-sm text-destructive">{signUpForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-phone">Número de teléfono</Label>
                  <Input
                    id="signup-phone"
                    type="tel"
                    placeholder="Ingresa tu número de teléfono"
                    {...signUpForm.register('phone', {
                      required: 'El número de teléfono es obligatorio'
                    })}
                  />
                  {signUpForm.formState.errors.phone && (
                    <p className="text-sm text-destructive">{signUpForm.formState.errors.phone.message}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showSignupPassword ? "text" : "password"}
                      placeholder="Crea una contraseña"
                      className="pr-10"
                      {...signUpForm.register('password', {
                        required: 'La contraseña es obligatoria',
                        minLength: {
                          value: 6,
                          message: 'La contraseña debe tener al menos 6 caracteres'
                        }
                      })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                    >
                      {showSignupPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  {signUpForm.formState.errors.password && (
                    <p className="text-sm text-destructive">{signUpForm.formState.errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-store-name">Nombre de la sucursal</Label>
                  <Input
                    id="signup-store-name"
                    type="text"
                    placeholder="Ingresa el nombre de tu lavandería"
                    {...signUpForm.register('storeName', {
                      required: 'El nombre de la sucursal es obligatorio'
                    })}
                  />
                  {signUpForm.formState.errors.storeName && (
                    <p className="text-sm text-destructive">{signUpForm.formState.errors.storeName.message}</p>
                  )}
                </div>

                <Collapsible open={showStoreDetails} onOpenChange={setShowStoreDetails}>
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-md py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                    >
                      <span>Detalles de la sucursal (opcional)</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${showStoreDetails ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="signup-store-address">Dirección de la sucursal</Label>
                      <Input
                        id="signup-store-address"
                        type="text"
                        placeholder="Ingresa la dirección (opcional)"
                        {...signUpForm.register('storeAddress')}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-store-phone">Teléfono de la sucursal</Label>
                      <Input
                        id="signup-store-phone"
                        type="tel"
                        placeholder="Ingresa el teléfono (opcional)"
                        {...signUpForm.register('storePhone')}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Puedes completarlo después en Configuración de la Sucursal.
                    </p>
                  </CollapsibleContent>
                </Collapsible>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Crear Cuenta
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          {/* Google sign-in (shared by both tabs; hidden when not configured) */}
          <GoogleLoginButton />

          {(import.meta.env.DEV || !isBackendConfigured) && (
            <div className="mt-4 pt-4 border-t border-border space-y-2 text-center">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={signInDemo}
                disabled={isLoading}
              >
                Entrar en Modo Demo (Sin Supabase)
              </Button>
              <p className="text-xs text-muted-foreground">
                Usuario: <code>demo@puntolavanderia.local</code> · Clave: <code>123456</code>
              </p>
            </div>
          )}
        </CardContent>
        <CardFooter className="text-center">
          <p className="text-sm text-muted-foreground">
            Acceso seguro a tu sistema de gestión de lavandería
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};
