import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'es' | 'en' | 'fr';

const STORAGE_KEY = 'punto-lavanderia-lang';

export const LANGUAGE_OPTIONS: { code: Language; label: string; short: string }[] = [
  { code: 'es', label: 'Español', short: 'ES' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'fr', label: 'Français', short: 'FR' },
];

type TranslationDict = Record<string, string>;

const TRANSLATIONS: Record<Language, TranslationDict> = {
  es: {
    'nav.home': 'Inicio',
    'nav.newOrder': 'Nuevo Pedido',
    'nav.orderHistory': 'Historial de Pedidos',
    'nav.historyShort': 'Historial',
    'nav.customers': 'Clientes',
    'nav.expenses': 'Gastos',
    'nav.services': 'Servicios',
    'nav.stores': 'Sucursales',
    'nav.whatsapp': 'Difusión WhatsApp',
    'nav.revenueReport': 'Reporte de Ingresos',
    'nav.reportsShort': 'Reportes',
    'nav.installApp': 'Instalar App',
    'nav.changePassword': 'Cambiar Contraseña',
    'nav.settings': 'Configuración',
    'nav.signOut': 'Cerrar sesión',
    'nav.mainMenu': 'Menú Principal',
    'nav.quickActions': 'Acciones Rápidas',
    'nav.addCustomer': 'Agregar Cliente',
    'nav.manage': 'Gestionar',
    'nav.owner': 'Propietario',
    'nav.staff': 'Empleado',
    'theme.light': 'Claro',
    'theme.dark': 'Oscuro',
    'auth.login': 'Iniciar Sesión',
    'auth.signup': 'Registrarse',
    'auth.subtitle': 'Inicia sesión en tu cuenta o regístrate como propietario',
    'landing.viewReal': 'Vista real',
    'landing.features': 'Funciones',
    'landing.compare': 'Comparativa',
    'landing.faq': 'Preguntas',
    'landing.getStarted': 'Comenzar Ahora →',
    'landing.howItWorks': 'Ver Cómo Funciona',
  },
  en: {
    'nav.home': 'Home',
    'nav.newOrder': 'New Order',
    'nav.orderHistory': 'Order History',
    'nav.historyShort': 'History',
    'nav.customers': 'Customers',
    'nav.expenses': 'Expenses',
    'nav.services': 'Services',
    'nav.stores': 'Branches',
    'nav.whatsapp': 'WhatsApp Broadcast',
    'nav.revenueReport': 'Revenue Report',
    'nav.reportsShort': 'Reports',
    'nav.installApp': 'Install App',
    'nav.changePassword': 'Change Password',
    'nav.settings': 'Settings',
    'nav.signOut': 'Sign Out',
    'nav.mainMenu': 'Main Menu',
    'nav.quickActions': 'Quick Actions',
    'nav.addCustomer': 'Add Customer',
    'nav.manage': 'Manage',
    'nav.owner': 'Owner',
    'nav.staff': 'Staff',
    'theme.light': 'Light',
    'theme.dark': 'Dark',
    'auth.login': 'Sign In',
    'auth.signup': 'Sign Up',
    'auth.subtitle': 'Sign in to your account or register as a laundry owner',
    'landing.viewReal': 'Live View',
    'landing.features': 'Features',
    'landing.compare': 'Compare',
    'landing.faq': 'FAQ',
    'landing.getStarted': 'Get Started →',
    'landing.howItWorks': 'See How It Works',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.newOrder': 'Nouvelle Commande',
    'nav.orderHistory': 'Historique',
    'nav.historyShort': 'Historique',
    'nav.customers': 'Clients',
    'nav.expenses': 'Dépenses',
    'nav.services': 'Services',
    'nav.stores': 'Succursales',
    'nav.whatsapp': 'Diffusion WhatsApp',
    'nav.revenueReport': 'Rapport de Revenus',
    'nav.reportsShort': 'Rapports',
    'nav.installApp': 'Installer l’app',
    'nav.changePassword': 'Changer le mot de passe',
    'nav.settings': 'Paramètres',
    'nav.signOut': 'Déconnexion',
    'nav.mainMenu': 'Menu Principal',
    'nav.quickActions': 'Actions Rapides',
    'nav.addCustomer': 'Ajouter un Client',
    'nav.manage': 'Gérer',
    'nav.owner': 'Propriétaire',
    'nav.staff': 'Employé',
    'theme.light': 'Clair',
    'theme.dark': 'Sombre',
    'auth.login': 'Connexion',
    'auth.signup': 'Inscription',
    'auth.subtitle': 'Connectez-vous ou créez un compte propriétaire',
    'landing.viewReal': 'Aperçu',
    'landing.features': 'Fonctions',
    'landing.compare': 'Comparatif',
    'landing.faq': 'FAQ',
    'landing.getStarted': 'Commencer →',
    'landing.howItWorks': 'Voir le fonctionnement',
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (saved && ['es', 'en', 'fr'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignorar si localStorage no está disponible
    }
    return 'es';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignorar si localStorage no está disponible
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string, fallback?: string): string => {
    return TRANSLATIONS[language][key] ?? TRANSLATIONS.es[key] ?? fallback ?? key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: 'es',
      setLanguage: () => {},
      t: (key: string, fallback?: string) => TRANSLATIONS.es[key] ?? fallback ?? key,
    };
  }
  return ctx;
};
