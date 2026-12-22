import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Users, 
  ShoppingCart,
  BarChart3,
  Home,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

interface CoachmarkStep {
  title: string;
  description: string;
  icon: React.ElementType;
  iconColor: string;
  iconBgColor: string;
}

interface CoachmarkProps {
  open: boolean;
  onClose: () => void;
  /** Called when the user finishes the tour via the final action CTA. */
  onStart?: () => void;
}

const coachmarkSteps: CoachmarkStep[] = [
  {
    title: '¡Bienvenido a Punto Lavandería! 🎉',
    description: 'Te guiaremos por las funciones principales. En el inicio encontrarás la lista "Inicio Rápido" para configurar tu sucursal paso a paso. ¡Empecemos!',
    icon: Home,
    iconColor: 'text-rose-500',
    iconBgColor: 'bg-rose-500/15'
  },
  {
    title: 'Crear Nuevo Pedido',
    description: 'Pulsa "Nuevo Pedido" para registrar un pedido de lavandería. Puedes agregar servicios, elegir al cliente y calcular el total automáticamente.',
    icon: Plus,
    iconColor: 'text-blue-500',
    iconBgColor: 'bg-blue-500/15'
  },
  {
    title: 'Gestionar Clientes',
    description: 'Usa el menú "Clientes" para agregar, editar o consultar tu lista de clientes. Sus datos quedan guardados para próximos pedidos.',
    icon: Users,
    iconColor: 'text-green-500',
    iconBgColor: 'bg-green-500/15'
  },
  {
    title: 'Historial de Pedidos',
    description: 'Accede a "Historial" o "Reportes" para ver todos los pedidos, estados de pago e imprimir comprobantes.',
    icon: ShoppingCart,
    iconColor: 'text-purple-500',
    iconBgColor: 'bg-purple-500/15'
  },
  {
    title: 'Análisis de Ingresos',
    description: 'Supervisa tus ingresos diarios desde el inicio. Las tarjetas muestran las ventas del día y su variación frente al día anterior.',
    icon: BarChart3,
    iconColor: 'text-orange-500',
    iconBgColor: 'bg-orange-500/15'
  },
  {
    title: '¿Listo para empezar? 🚀',
    description: 'Sigue la lista "Inicio Rápido" en el inicio para preparar tu sucursal o crea tu primer pedido ahora mismo.',
    icon: Plus,
    iconColor: 'text-rose-500',
    iconBgColor: 'bg-rose-500/15'
  }
];

const COACHMARK_STORAGE_KEY = 'punto-lavanderia-coachmark-shown';

export const Coachmark: React.FC<CoachmarkProps> = ({ open, onClose, onStart }) => {
  const [currentStep, setCurrentStep] = useState(0);

  const isLastStep = currentStep === coachmarkSteps.length - 1;
  const isFirstStep = currentStep === 0;
  const step = coachmarkSteps[currentStep];

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (!isFirstStep) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem(COACHMARK_STORAGE_KEY, 'true');
    onClose();
    setCurrentStep(0);
    // Drive the user straight into their first task instead of dead-ending.
    onStart?.();
  };

  const handleSkip = () => {
    localStorage.setItem(COACHMARK_STORAGE_KEY, 'true');
    onClose();
    setCurrentStep(0);
  };

  return (
    <Dialog open={open} onOpenChange={handleSkip}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className={`w-12 h-12 ${step.iconBgColor} rounded-xl flex items-center justify-center`}>
                <step.icon className={`h-6 w-6 ${step.iconColor}`} />
              </div>
              <span className="text-sm text-muted-foreground">
                {currentStep + 1} de {coachmarkSteps.length}
              </span>
            </div>
          </div>
          <DialogTitle className="text-xl">{step.title}</DialogTitle>
          <DialogDescription className="text-base leading-relaxed pt-2">
            {step.description}
          </DialogDescription>
        </DialogHeader>

        {/* Step indicator dots */}
        <div className="flex justify-center gap-2 py-4">
          {coachmarkSteps.map((_, index) => (
            <div
              key={index}
              className={`h-2 rounded-full transition-all ${
                index === currentStep
                  ? 'w-8 bg-primary'
                  : index < currentStep
                  ? 'w-2 bg-primary/50'
                  : 'w-2 bg-muted'
              }`}
            />
          ))}
        </div>

        <DialogFooter className="flex-row gap-2 sm:gap-2">
          <div className="flex w-full gap-2">
            {!isFirstStep && (
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                className="flex-1"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Atrás
              </Button>
            )}
            {isFirstStep && (
              <Button
                type="button"
                variant="outline"
                onClick={handleSkip}
                className="flex-1"
              >
                <X className="h-4 w-4 mr-1" />
                Omitir
              </Button>
            )}
            <Button
              type="button"
              onClick={handleNext}
              className="flex-1 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              {isLastStep && <Plus className="h-4 w-4 mr-1" />}
              {isLastStep ? 'Crear Primer Pedido' : 'Siguiente'}
              {!isLastStep && <ChevronRight className="h-4 w-4 ml-1" />}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Hook to check if coachmark should be shown
export const useCoachmark = () => {
  const [shouldShowCoachmark, setShouldShowCoachmark] = useState(false);

  useEffect(() => {
    const hasSeenCoachmark = localStorage.getItem(COACHMARK_STORAGE_KEY);
    if (!hasSeenCoachmark) {
      // Delay showing coachmark slightly to ensure page has loaded
      const timer = setTimeout(() => {
        setShouldShowCoachmark(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const hideCoachmark = () => {
    setShouldShowCoachmark(false);
  };

  const resetCoachmark = () => {
    localStorage.removeItem(COACHMARK_STORAGE_KEY);
    setShouldShowCoachmark(true);
  };

  return {
    shouldShowCoachmark,
    hideCoachmark,
    resetCoachmark
  };
};
