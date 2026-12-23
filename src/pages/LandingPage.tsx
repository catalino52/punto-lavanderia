import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import './LandingPage.css';

const STATUS_STEPS = ['Recibido', 'Lavando', 'Listo', 'Entregado'] as const;
const STATUS_LABELS = [
  'Recibido',
  'En lavado',
  'Listo para entrega',
  'Entregado',
] as const;

const FEATURES = [
  ['⚡', 'Registro súper rápido', 'Pesa, selecciona el servicio e imprime: la fila de la mañana deja de acumularse en caja.'],
  ['🧾', 'Recibos y e-recibos automáticos', 'Cada pedido genera un comprobante claro con peso, prendas y desglose de precios.'],
  ['💬', 'Notificaciones por WhatsApp', 'Tus clientes saben exactamente cuándo su ropa está lista para retirar, sin tener que llamar.'],
  ['📊', 'Panel de ingresos y reportes diarios', 'Ventas, gastos y rendimiento de cada sucursal en una sola pantalla.'],
  ['🏪', 'Multi-sucursal y multi-caja', 'Abre nuevas sucursales sin perder el control: todo queda centralizado en un solo sistema.'],
  ['🎁', 'Puntos para clientes frecuentes', 'Acumula puntos automáticamente en cada pedido pagado para premiar la fidelidad.'],
  ['📣', 'Difusión de promociones', 'Envía avisos y promociones a tu lista de clientes por WhatsApp en un solo clic.'],
] as const;

type MarkValue = 'y' | 'n' | 'p';

interface ComparisonCell {
  value: MarkValue;
  note?: string;
}

const COMPARISON_ROWS: { feature: string; cells: [ComparisonCell, ComparisonCell, ComparisonCell] }[] = [
  {
    feature: 'Diseñado específicamente para lavanderías',
    cells: [{ value: 'y' }, { value: 'n', note: 'POS genérico' }, { value: 'n', note: 'Manual' }],
  },
  {
    feature: 'Cobro rápido por peso (kg) o unidad',
    cells: [{ value: 'y' }, { value: 'n' }, { value: 'p', note: 'Cálculo manual' }],
  },
  {
    feature: 'Recibo impreso y recibo digital',
    cells: [{ value: 'y' }, { value: 'p', note: 'Básico' }, { value: 'n' }],
  },
  {
    feature: 'Puntos de fidelidad para clientes',
    cells: [{ value: 'y' }, { value: 'p' }, { value: 'n' }],
  },
  {
    feature: 'Notificaciones por WhatsApp',
    cells: [{ value: 'y' }, { value: 'n' }, { value: 'n' }],
  },
  {
    feature: 'Control de estado de cada prenda/pedido',
    cells: [{ value: 'y' }, { value: 'n' }, { value: 'p', note: 'Se extravía' }],
  },
  {
    feature: 'Gestión de múltiples sucursales',
    cells: [{ value: 'y' }, { value: 'p' }, { value: 'n' }],
  },
  {
    feature: 'Reportes de ingresos y gastos',
    cells: [{ value: 'y' }, { value: 'y' }, { value: 'n' }],
  },
];

const FAQS = [
  {
    question: '¿Funciona sin conexión a internet?',
    answer:
      'Sí. Punto Lavandería soporta modo sin conexión para que puedas seguir registrando pedidos incluso cuando el internet falle; los datos se sincronizan automáticamente cuando vuelve la señal.',
  },
  {
    question: '¿Soporta servicios por peso, por unidad y combinados?',
    answer:
      'Sí. Los servicios por peso se calculan por kilogramo, los de unidad por pieza (como edredones o calzado) y los combinados permiten ambos en un mismo pedido.',
  },
  {
    question: '¿Se puede usar en varias sucursales o cajas?',
    answer:
      'Sí. Punto Lavandería soporta múltiples sucursales y múltiples usuarios dentro de la misma cuenta, para que el propietario supervise todo desde un solo lugar.',
  },
  {
    question: '¿Los clientes reciben aviso cuando su ropa está lista?',
    answer:
      'Sí. Cuando el estado de un pedido cambia a listo para entrega, puedes enviar notificaciones por WhatsApp al cliente.',
  },
  {
    question: '¿Necesito instalar una app especial o funciona desde el celular?',
    answer:
      'Funciona directamente desde el navegador y puede instalarse como aplicación (PWA) en la pantalla de inicio de Android, iOS, Windows y Mac.',
  },
];

const MarkCell: React.FC<{ cell: ComparisonCell }> = ({ cell }) => {
  const meta =
    cell.value === 'y'
      ? { cls: 'pl-y', symbol: '✓', label: 'Sí' }
      : cell.value === 'n'
        ? { cls: 'pl-n', symbol: '✕', label: 'No' }
        : { cls: 'pl-p', symbol: '~', label: 'Parcial' };

  return (
    <td>
      <span className={meta.cls} title={meta.label} aria-label={meta.label}>
        {meta.symbol}
      </span>
      {cell.note && (
        <>
          <br />
          <small className="pl-note">{cell.note}</small>
        </>
      )}
    </td>
  );
};

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isInstallable, installPWA } = usePWAInstall();
  const [weightKg, setWeightKg] = useState(2.4);
  const [stepIndex, setStepIndex] = useState(2);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  usePageMeta({
    title: 'Punto Lavandería - Sistema POS de lavandería',
    description:
      'Punto Lavandería registra peso, precio y estado de cada pedido desde la recepción hasta la entrega al cliente.',
    path: '/',
  });

  const handleInstallClick = async () => {
    if (isInstallable) {
      const triggered = await installPWA();
      if (!triggered) {
        setShowInstallHelp(true);
      }
    } else {
      setShowInstallHelp(true);
    }
  };

  return (
    <div className="pl-page">
      <header className="pl-header">
        <div className="pl-wrap">
          <a className="pl-logo" href="#">
            <i />
            <span>Punto Lavandería</span>
          </a>
          <nav className="pl-nav">
            <a href="#vista">{t('landing.viewReal')}</a>
            <a href="#funciones">{t('landing.features')}</a>
            <a href="#comparar">{t('landing.compare')}</a>
            <a href="#faq">{t('landing.faq')}</a>
          </nav>
          <LanguageSelector
            compact
            className="pl-btn !border-[var(--pl-line)] !bg-[var(--pl-card)] !text-[var(--pl-txt)]"
          />
          <ThemeToggle
            showLabel
            className="pl-btn !border-[var(--pl-line)] !bg-[var(--pl-card)] !text-[var(--pl-txt)] hover:!opacity-90"
          />
          <button
            type="button"
            className="pl-btn"
            data-install
            onClick={handleInstallClick}
          >
            ⬇ {t('nav.installApp')}
          </button>
          <button
            type="button"
            className="pl-btn pri"
            onClick={() => navigate('/login')}
          >
            {t('auth.login')}
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="pl-section pl-wrap pl-hero">
          <div>
            <span className="pl-pill">Para lavanderías por peso y por unidad</span>
            <h1>Tu lavandería, rápida y ordenada desde el primer turno.</h1>
            <p className="pl-lead">
              Punto Lavandería registra peso, precio y estado de cada pedido desde la recepción
              hasta la entrega al cliente. Sin tickets de papel perdidos. Sin cuentas manuales en
              la calculadora.
            </p>
            <div className="pl-acts">
              <button
                type="button"
                className="pl-btn pri lg"
                onClick={() => navigate('/login?tab=signup')}
              >
                {t('landing.getStarted')}
              </button>
              <a className="pl-btn lg" href="#vista">
                {t('landing.howItWorks')}
              </a>
            </div>
            <p className="pl-note">
              Listo para usar en minutos · Móvil y escritorio · Soporte offline
            </p>
          </div>

          <div className="pl-box pl-calc">
            <div className="pl-nums">
              <h3>Pedido No. 00142</h3>
              <span className="pl-pill">{STATUS_LABELS[stepIndex]}</span>
            </div>
            <p className="pl-note" style={{ marginTop: 6 }}>
              Mueva el peso (ejemplo a RD$150.00 por kg)
            </p>
            <input
              type="range"
              min="0.5"
              max="15"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              aria-label="Peso en kilogramos"
            />
            <div className="pl-nums">
              <div>
                <span className="pl-note">Peso</span>
                <b>{weightKg.toFixed(1)} kg</b>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className="pl-note">Total</span>
                <b>RD${(weightKg * 150).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
              </div>
            </div>
            <div className="pl-steps">
              {STATUS_STEPS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  className={idx <= stepIndex ? 'on' : ''}
                  onClick={() => setStepIndex(idx)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Vista real */}
        <section className="pl-section pl-band" id="vista">
          <div className="pl-wrap">
            <div className="pl-center">
              <span className="pl-pill">Vista real</span>
              <h2>De la caja registradora a tu mano</h2>
              <p className="pl-lead">
                Desde el resumen diario hasta crear un pedido nuevo, todo directamente desde el
                celular o tablet.
              </p>
            </div>

            <div className="pl-phones">
              <figure>
                <div className="pl-phone">
                  <div className="top">
                    Buenos días
                    <br />
                    <b style={{ fontSize: 19 }}>John</b>
                    <br />
                    Sucursal Centro
                  </div>
                  <div className="body">
                    <div className="pl-tile">
                      <span>
                        Ingresos hoy
                        <br />
                        <b>RD$12,450.00</b>
                      </span>
                      <span>
                        Gastos hoy
                        <br />
                        <b>RD$2,350.00</b>
                      </span>
                    </div>
                    <div className="pl-fake">+ Nuevo pedido</div>
                    <div className="pl-tiles">
                      <div className="pl-tile">📋 Pedidos</div>
                      <div className="pl-tile">👥 Clientes</div>
                      <div className="pl-tile">🧺 Servicios</div>
                      <div className="pl-tile">📦 Gastos</div>
                    </div>
                  </div>
                </div>
                <figcaption>
                  <h3>Resumen de la sucursal</h3>
                  <p className="pl-note">⚡ Rápido · 📱 Táctil · 📶 Offline</p>
                </figcaption>
              </figure>

              <figure>
                <div className="pl-phone">
                  <div className="top">
                    <b style={{ fontSize: 17 }}>Crear pedido</b>
                    <br />
                    Cliente listo
                  </div>
                  <div className="body">
                    <div className="pl-tile">
                      <span>
                        <b>Lavado exprés</b>
                        <br />
                        Listo mañana
                      </span>
                      <b>RD$150.00/kg</b>
                    </div>
                    <div className="pl-tile">
                      <span>
                        <b>Lavado en seco</b>
                        <br />
                        Listo mañana
                      </span>
                      <b>RD$250.00/pza</b>
                    </div>
                    <div className="pl-tile">
                      <span>
                        <b>Lavar y doblar</b>
                        <br />
                        Listo en 2 horas
                      </span>
                      <b>RD$90.00/kg</b>
                    </div>
                    <div className="pl-tile">
                      <span>
                        {weightKg.toFixed(1)} kg · exprés
                      </span>
                      <b>RD${(weightKg * 150).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
                    </div>
                    <div className="pl-fake">Guardar e imprimir</div>
                  </div>
                </div>
                <figcaption>
                  <h3>Crear pedido</h3>
                  <p className="pl-note">
                    📊 Cálculo auto · ⚡ Fecha estimada · 🧾 Listo para imprimir
                  </p>
                </figcaption>
              </figure>
            </div>

            <p className="pl-center pl-note" style={{ margin: '36px auto 0' }}>
              Funciona en smartphones, tablets y computadoras de escritorio
              <br />
              iOS y Android / Windows y Mac / Chrome · Safari · Firefox
            </p>
          </div>
        </section>

        {/* Funciones */}
        <section className="pl-section pl-wrap" id="funciones">
          <div className="pl-center">
            <span className="pl-pill">Todo incluido</span>
            <h2>Lo que obtienes en cada transacción</h2>
            <p className="pl-lead">
              Herramientas pensadas para que ningún pedido, cobro o cliente se quede sin control.
            </p>
          </div>
          <div className="pl-grid">
            {FEATURES.map(([icon, title, description]) => (
              <article key={title} className="pl-box">
                <i>{icon}</i>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
            <div className="pl-box pl-wide">
              “No es solo una caja registradora: es el control completo de tu lavandería de
              principio a fin.”
            </div>
          </div>
        </section>

        {/* Comparativa */}
        <section className="pl-section pl-wrap" id="comparar">
          <div className="pl-center">
            <span className="pl-pill">Comparativa</span>
            <h2>¿Por qué un sistema dedicado a lavanderías?</h2>
            <p className="pl-lead">
              Diferencias frente a una caja genérica o el registro manual en cuaderno.
            </p>
          </div>
          <div className="pl-table">
            <table>
              <thead>
                <tr>
                  <th>Función</th>
                  <th>Punto Lavandería</th>
                  <th>POS genérico</th>
                  <th>Papel / cuaderno</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td>{row.feature}</td>
                    {row.cells.map((cell, i) => (
                      <MarkCell key={i} cell={cell} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pl-grid" style={{ marginTop: 16 }}>
            <div className="pl-box">
              <h3>Un POS genérico no entiende tu flujo de trabajo.</h3>
              <p>
                Pensados para tiendas o restaurantes, obligan a improvisar el control de peso,
                prendas y entregas.
              </p>
            </div>
            <div className="pl-box">
              <h3>Punto Lavandería está hecho para tu negocio.</h3>
              <p>
                Cada pantalla sigue tu operación real: pesar, registrar, notificar, entregar y
                cobrar.
              </p>
            </div>
          </div>
        </section>

        {/* Solución completa */}
        <section className="pl-section pl-band">
          <div className="pl-wrap pl-two">
            <div>
              <span className="pl-pill">Solución completa</span>
              <h2 style={{ marginTop: 12 }}>¿Por qué elegir Punto Lavandería?</h2>
              <p className="pl-lead" style={{ marginTop: 10 }}>
                Herramientas claras y directas para simplificar la operación diaria de tu
                lavandería.
              </p>
              <ul className="pl-checks">
                <li>Gestión de múltiples sucursales</li>
                <li>Seguimiento de pedidos en tiempo real</li>
                <li>Cálculo automático de precios</li>
                <li>Notificaciones a clientes</li>
                <li>Control de servicios y productos</li>
                <li>Reportes financieros</li>
                <li>Gestión de personal</li>
                <li>Soporte para modo sin conexión</li>
              </ul>
            </div>

            <div className="pl-box pl-app">
              <h2>Instálalo como App Móvil</h2>
              <p>
                Disfruta una experiencia móvil completa con soporte sin conexión y acceso inmediato
                desde tu pantalla de inicio.
              </p>
              <ul>
                <li>📶 Funciona sin conexión cuando lo necesites</li>
                <li>⚡ Rendimiento rápido y ligero</li>
                <li>🌐 Acceso desde cualquier lugar</li>
              </ul>
              <button
                type="button"
                className="pl-btn"
                onClick={handleInstallClick}
              >
                Instalar App
              </button>
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section className="pl-section pl-wrap pl-faq" id="faq">
          <div className="pl-center">
            <span className="pl-pill">Preguntas frecuentes</span>
            <h2>Dudas comunes antes de empezar</h2>
            <p className="pl-lead">Respuestas breves sobre cómo funciona Punto Lavandería.</p>
          </div>
          {FAQS.map((faq, idx) => (
            <details key={faq.question} open={idx === 0}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </section>

        {/* CTA */}
        <div className="pl-wrap pl-cta">
          <h2>¿Listo para modernizar tu lavandería?</h2>
          <p>Organiza tus pedidos, clientes y reportes con Punto Lavandería.</p>
          <button
            type="button"
            className="pl-btn lg"
            onClick={() => navigate('/login?tab=signup')}
          >
            Crear Cuenta →
          </button>
        </div>
      </main>

      <footer className="pl-footer">
        <div className="pl-wrap">
          <div>
            <div className="pl-logo">
              <i />
              <span>Punto Lavandería</span>
            </div>
            <p style={{ marginTop: 8 }}>Sistema POS de lavandería.</p>
          </div>
          <div>
            <b>Funciones</b>
            <a href="#funciones">Todo incluido</a>
            <a href="#comparar">Comparativa</a>
            <a href="#faq">Preguntas frecuentes</a>
          </div>
          <div>
            <b>Acceso</b>
            <button
              type="button"
              className="pl-foot-link"
              onClick={() => navigate('/login')}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              className="pl-foot-link"
              onClick={() => navigate('/login?tab=signup')}
            >
              Crear Cuenta
            </button>
            <button
              type="button"
              className="pl-foot-link"
              onClick={() => navigate('/install')}
            >
              Guía de Instalación
            </button>
          </div>
        </div>
      </footer>

      <Dialog open={showInstallHelp} onOpenChange={setShowInstallHelp}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Instalar la app</DialogTitle>
            <DialogDescription>
              En Chrome o Edge, abre el menú del navegador y elige &quot;Instalar aplicación&quot;.
              En iPhone o iPad, usa Compartir y luego &quot;Añadir a pantalla de inicio&quot;.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="pl-btn"
              onClick={() => navigate('/install')}
            >
              Ver guía
            </button>
            <button
              type="button"
              className="pl-btn pri"
              onClick={() => setShowInstallHelp(false)}
            >
              Entendido
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
