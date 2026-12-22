import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import './LandingPage.css';

/**
 * Pantalla de bienvenida previa al inicio de sesión dentro de la app instalada / PWA.
 * Comparte la identidad visual (.pl-page) de la página principal y el botón Claro/Oscuro.
 */
export const AppWelcomeScreen: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div
      className="pl-page relative min-h-screen flex flex-col items-center justify-center text-center"
      style={{
        paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
      }}
    >
      <div className="absolute top-4 right-4">
        <ThemeToggle
          showLabel
          className="pl-btn !border-[var(--pl-line)] !bg-[var(--pl-card)] !text-[var(--pl-txt)]"
        />
      </div>

      <div className="pl-logo" style={{ marginRight: 0, flexDirection: 'column', gap: 14 }}>
        <i style={{ width: 64, height: 64, borderWidth: 8 }} />
        <span style={{ fontSize: 28 }}>Punto Lavandería</span>
      </div>
      <p className="pl-pill" style={{ marginTop: 10 }}>
        Sistema POS de lavandería
      </p>

      <p className="pl-lead" style={{ maxWidth: 320, marginTop: 20, fontSize: 16 }}>
        Tu lavandería, rápida y ordenada desde el primer turno.
      </p>

      <div className="w-full max-w-xs mt-10 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="pl-btn pri lg w-full"
        >
          Iniciar Sesión
        </button>
        <button
          type="button"
          onClick={() => navigate('/login?tab=signup')}
          className="pl-btn lg w-full"
        >
          Crear Cuenta
        </button>
      </div>
    </div>
  );
};
