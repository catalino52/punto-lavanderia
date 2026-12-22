import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useRevenueSummary } from '@/hooks/useRevenue';
import { CalendarIcon, Download, TrendingUp, TrendingDown } from 'lucide-react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { es as localeEs } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { SectionLoading } from '@/components/ui/loading-spinner';

type DateRangePreset = 'today' | '7days' | '1month' | '6months' | 'custom';

const dateRangePresets = [
  { value: 'today' as DateRangePreset, label: 'Hoy' },
  { value: '7days' as DateRangePreset, label: '7 días' },
  { value: '1month' as DateRangePreset, label: '1 mes' },
  { value: '6months' as DateRangePreset, label: '6 meses' },
  { value: 'custom' as DateRangePreset, label: 'Elegir fecha' },
];

const categoryLabels: Record<string, string> = {
  detergent: 'Detergente',
  gas: 'Gas',
  electricity: 'Electricidad',
  promo: 'Promoción',
  maintenance: 'Mantenimiento',
  other: 'Otros',
};

const paymentMethodLabels: Record<string, string> = {
  cash: 'Efectivo',
  qris: 'QR',
  transfer: 'Transferencia',
};

const getDateRange = (preset: DateRangePreset, customStart?: Date, customEnd?: Date) => {
  const now = new Date();
  
  switch (preset) {
    case 'today':
      return {
        start: startOfDay(now).toISOString(),
        end: endOfDay(now).toISOString(),
      };
    case '7days':
      return {
        start: startOfDay(subDays(now, 6)).toISOString(),
        end: endOfDay(now).toISOString(),
      };
    case '1month':
      return {
        start: startOfDay(subDays(now, 29)).toISOString(),
        end: endOfDay(now).toISOString(),
      };
    case '6months':
      return {
        start: startOfDay(subDays(now, 179)).toISOString(),
        end: endOfDay(now).toISOString(),
      };
    case 'custom':
      if (customStart && customEnd) {
        return {
          start: startOfDay(customStart).toISOString(),
          end: endOfDay(customEnd).toISOString(),
        };
      }
      return {
        start: startOfDay(now).toISOString(),
        end: endOfDay(now).toISOString(),
      };
    default:
      return {
        start: startOfDay(now).toISOString(),
        end: endOfDay(now).toISOString(),
      };
  }
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const RevenueReportPage = () => {
  usePageTitle('Reporte de Ingresos');

  const [selectedPreset, setSelectedPreset] = useState<DateRangePreset>('today');
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>(undefined);
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>(undefined);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  const dateRange = getDateRange(selectedPreset, customStartDate, customEndDate);
  const { data: revenueSummary, isLoading } = useRevenueSummary(dateRange.start, dateRange.end);

  const handlePresetChange = (preset: DateRangePreset) => {
    setSelectedPreset(preset);
    if (preset !== 'custom') {
      setCustomStartDate(undefined);
      setCustomEndDate(undefined);
    }
  };

  const handleExportCSV = () => {
    if (!revenueSummary) return;

    const csvContent = [
      ['Reporte de Ingresos - Punto Lavandería'],
      [`Período: ${format(new Date(dateRange.start), 'dd/MM/yyyy', { locale: localeEs })} - ${format(new Date(dateRange.end), 'dd/MM/yyyy', { locale: localeEs })}`],
      [],
      ['Ingresos Brutos', formatCurrency(revenueSummary.grossProfit)],
      [],
      ['Pago QR', formatCurrency(revenueSummary.paymentMethods.qris)],
      ['Pago Efectivo', formatCurrency(revenueSummary.paymentMethods.cash)],
      ['Pago Transferencia', formatCurrency(revenueSummary.paymentMethods.transfer)],
      [],
      ['Deducciones'],
      ['Detergente', formatCurrency(revenueSummary.deductions.detergent)],
      ['Gas', formatCurrency(revenueSummary.deductions.gas)],
      ['Electricidad', formatCurrency(revenueSummary.deductions.electricity)],
      ['Promoción', formatCurrency(revenueSummary.deductions.promo)],
      ['Mantenimiento', formatCurrency(revenueSummary.deductions.maintenance)],
      ['Otros', formatCurrency(revenueSummary.deductions.other)],
      [],
      ['Ingresos Netos', formatCurrency(revenueSummary.netProfit)],
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reporte-ingresos-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayDateRange = () => {
    if (selectedPreset === 'custom' && customStartDate && customEndDate) {
      return `${format(customStartDate, 'dd/MM/yyyy', { locale: localeEs })} - ${format(customEndDate, 'dd/MM/yyyy', { locale: localeEs })}`;
    }
    return `${format(new Date(dateRange.start), 'dd/MM/yyyy', { locale: localeEs })} - ${format(new Date(dateRange.end), 'dd/MM/yyyy', { locale: localeEs })}`;
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reporte de Ingresos</h1>
          <p className="text-muted-foreground mt-1">Resumen de ingresos y deducciones del negocio.</p>
        </div>

        {/* Date Range Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {dateRangePresets.map((preset) => (
            <Button
              key={preset.value}
              variant={selectedPreset === preset.value ? 'default' : 'outline'}
              onClick={() => handlePresetChange(preset.value)}
              className={cn(
                'rounded-full',
                selectedPreset === preset.value
                  ? 'bg-primary hover:bg-primary/90 text-primary-foreground border-primary'
                  : 'bg-card hover:bg-muted'
              )}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        {/* Custom Date Pickers */}
        {selectedPreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-3">
            <Popover open={showStartDatePicker} onOpenChange={setShowStartDatePicker}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'justify-start text-left font-normal',
                    !customStartDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {customStartDate ? format(customStartDate, 'dd/MM/yyyy', { locale: localeEs }) : 'Fecha inicial'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customStartDate}
                  onSelect={(date) => {
                    setCustomStartDate(date);
                    setShowStartDatePicker(false);
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <span className="text-gray-500">-</span>

            <Popover open={showEndDatePicker} onOpenChange={setShowEndDatePicker}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'justify-start text-left font-normal',
                    !customEndDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {customEndDate ? format(customEndDate, 'dd/MM/yyyy', { locale: localeEs }) : 'Fecha final'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customEndDate}
                  onSelect={(date) => {
                    setCustomEndDate(date);
                    setShowEndDatePicker(false);
                  }}
                  disabled={(date) => customStartDate ? date < customStartDate : false}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Date Range Display */}
        <div className="text-center py-2">
          <p className="text-sm text-muted-foreground">Período seleccionado</p>
          <p className="text-lg font-medium text-foreground">{displayDateRange()}</p>
        </div>
      </div>

      {isLoading ? (
        <SectionLoading text="Cargando datos..." />
      ) : (
        <>
          {/* Gross Profit Section */}
          <Card className="border border-border/80 shadow-soft rounded-2xl overflow-hidden">
            <CardHeader className="bg-emerald-500/10">
              <CardTitle className="flex items-center gap-2 text-emerald-500">
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                Ingresos brutos
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {Object.entries(revenueSummary?.paymentMethods || {}).map(([method, amount]) => (
                  <div key={method} className="flex justify-between items-center">
                    <span className="text-muted-foreground">Pago {paymentMethodLabels[method]}</span>
                    <span className="font-bold text-foreground tabular-nums">{formatCurrency(amount)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Deductions Section */}
          <Card className="border border-border/80 shadow-soft rounded-2xl overflow-hidden">
            <CardHeader className="bg-rose-500/10">
              <CardTitle className="flex items-center gap-2 text-rose-500">
                <div className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center">
                  <TrendingDown className="h-5 w-5 text-white" />
                </div>
                Deducciones
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {Object.entries(revenueSummary?.deductions || {}).map(([category, amount]) => (
                  <div key={category} className="flex justify-between items-center">
                    <span className="text-muted-foreground">{categoryLabels[category]}</span>
                    <span className="font-bold text-foreground tabular-nums">{formatCurrency(amount)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Net Profit Section */}
          <Card className="border border-primary/30 shadow-medium rounded-2xl bg-primary/10">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <span className="text-xl font-bold text-foreground">Ingresos netos</span>
                <span className="text-2xl font-extrabold text-primary tabular-nums">
                  {formatCurrency(revenueSummary?.netProfit || 0)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Export Button */}
          <div className="flex justify-center">
            <Button
              onClick={handleExportCSV}
              className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8"
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
