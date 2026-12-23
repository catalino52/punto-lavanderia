import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';

interface CashPaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  totalAmount: number;
  onSubmit: (cashReceived: number, isDownPayment?: boolean) => void;
}

export const CashPaymentDialog: React.FC<CashPaymentDialogProps> = ({
  isOpen,
  onClose,
  totalAmount,
  onSubmit,
}) => {
  const [paymentType, setPaymentType] = useState<'full' | 'down_payment'>('full');
  const [cashReceived, setCashReceived] = useState('');
  const [change, setChange] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Memoize parsed cash value to avoid repeated parsing
  const cashValue = useMemo(() => parseFloat(cashReceived) || 0, [cashReceived]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setPaymentType('full');
      setCashReceived('');
      setChange(0);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isNaN(cashValue)) {
      if (paymentType === 'full' && cashValue >= totalAmount) {
        setChange(cashValue - totalAmount);
      } else {
        setChange(0);
      }
    } else {
      setChange(0);
    }
  }, [cashValue, totalAmount, paymentType]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent duplicate submissions
    if (isSubmitting) {
      return;
    }

    // Validation based on payment type
    if (paymentType === 'full') {
      if (!isNaN(cashValue) && cashValue >= totalAmount) {
        setIsSubmitting(true);
        onSubmit(cashValue, false);
      }
    } else {
      // Down payment: must be greater than 0 and less than total
      if (!isNaN(cashValue) && cashValue > 0 && cashValue <= totalAmount) {
        setIsSubmitting(true);
        onSubmit(cashValue, true);
      }
    }
  };

  const quickCashOptions = [200, 500, 1000, 2000];

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('es-DO');
  };

  // Calculate remaining balance for down payment
  const remainingBalance = useMemo(() => 
    paymentType === 'down_payment' && cashValue > 0 
      ? totalAmount - cashValue 
      : 0,
    [paymentType, cashValue, totalAmount]
  );

  // Check if submit button should be enabled
  const isSubmitEnabled = useMemo(() => {
    if (isNaN(cashValue) || isSubmitting) return false;
    
    if (paymentType === 'full') {
      return cashValue >= totalAmount;
    } else {
      return cashValue > 0 && cashValue <= totalAmount;
    }
  }, [cashValue, isSubmitting, paymentType, totalAmount]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]" aria-describedby="cash-payment-description">
        <DialogHeader>
          <DialogTitle>Pago en Efectivo</DialogTitle>
          <DialogDescription id="cash-payment-description">
            Selecciona el tipo de pago e ingresa el monto en efectivo recibido.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleFormSubmit}>
          <div className="grid gap-4 py-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Total a Pagar</p>
              <p className="text-3xl font-bold text-primary">
                RD${formatCurrency(totalAmount)}
              </p>
            </div>

            <Separator />

            {/* Payment Type Selection */}
            <div className="space-y-3">
              <Label>Tipo de Pago</Label>
              <RadioGroup value={paymentType} onValueChange={(value) => setPaymentType(value as 'full' | 'down_payment')}>
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-muted cursor-pointer">
                  <RadioGroupItem value="full" id="full" />
                  <Label htmlFor="full" className="flex-1 cursor-pointer">
                    <div>
                      <p className="font-medium">Pago Completo</p>
                      <p className="text-xs text-muted-foreground">Pagar el monto total ahora</p>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-muted cursor-pointer">
                  <RadioGroupItem value="down_payment" id="down_payment" />
                  <Label htmlFor="down_payment" className="flex-1 cursor-pointer">
                    <div>
                      <p className="font-medium">Abono / Inicial</p>
                      <p className="text-xs text-muted-foreground">Pagar una parte y el resto al retirar</p>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="cash-received">
                {paymentType === 'full' ? 'Efectivo Recibido' : 'Monto del Abono'}
              </Label>
              <Input
                id="cash-received"
                ref={inputRef}
                type="number"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className="text-lg h-12 text-center"
                placeholder={paymentType === 'full' ? "Ejemplo: 1000" : "Ingresa el monto del abono"}
                min={paymentType === 'full' ? totalAmount : 1}
                max={paymentType === 'down_payment' ? totalAmount : undefined}
              />
            </div>

            <div className="flex justify-center gap-2 flex-wrap">
              {quickCashOptions.map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCashReceived(String(amount))}
                  disabled={paymentType === 'full' ? amount < totalAmount : amount > totalAmount}
                >
                  RD${formatCurrency(amount)}
                </Button>
              ))}
            </div>

            {/* Full Payment - Show change */}
            {paymentType === 'full' && cashValue >= totalAmount && change > 0 && (
              <div className="text-center p-4 bg-pos-success/10 rounded-lg border border-pos-success/30">
                <p className="text-sm text-pos-success font-medium">Cambio / Devuelta</p>
                <p className="text-2xl font-bold text-pos-success">
                  RD${formatCurrency(change)}
                </p>
              </div>
            )}

            {paymentType === 'full' && cashValue >= totalAmount && change === 0 && (
              <div className="text-center p-4 bg-pos-highlight/20 rounded-lg border border-pos-highlight/60">
                <p className="text-sm text-primary font-medium">Monto Exacto</p>
                <p className="text-lg font-semibold text-primary">
                  No hay devuelta
                </p>
              </div>
            )}

            {paymentType === 'full' && cashValue > 0 && cashValue < totalAmount && (
              <div className="text-center p-3 bg-destructive/10 rounded-lg border border-destructive/30">
                <p className="text-sm text-destructive font-medium">Monto Insuficiente</p>
                <p className="text-lg font-semibold text-destructive">
                  Faltan RD${formatCurrency(totalAmount - cashValue)}
                </p>
              </div>
            )}

            {/* Down Payment - Show remaining balance */}
            {paymentType === 'down_payment' && cashValue > 0 && cashValue <= totalAmount && (
              <div className="space-y-2">
                <div className="text-center p-4 bg-pos-warning/10 rounded-lg border border-pos-warning/30">
                  <p className="text-sm text-pos-warning font-medium">Abono Inicial</p>
                  <p className="text-2xl font-bold text-pos-warning">
                    RD${formatCurrency(cashValue)}
                  </p>
                </div>
                <div className="text-center p-4 bg-primary/5 rounded-lg border border-primary/20">
                  <p className="text-sm text-primary font-medium">Saldo Pendiente</p>
                  <p className="text-2xl font-bold text-primary">
                    RD${formatCurrency(remainingBalance)}
                  </p>
                  <p className="text-xs text-primary/70 mt-1">
                    Se pagará al retirar el pedido
                  </p>
                </div>
              </div>
            )}

            {paymentType === 'down_payment' && cashValue > totalAmount && (
              <div className="text-center p-3 bg-destructive/10 rounded-lg border border-destructive/30">
                <p className="text-sm text-destructive font-medium">El monto supera el total</p>
                <p className="text-sm text-destructive/80">
                  El abono no puede ser mayor que el total a pagar
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="success"
              disabled={!isSubmitEnabled}
            >
              {isSubmitting ? 'Procesando...' : paymentType === 'full' ? 'Confirmar Pago' : 'Confirmar Abono'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
