import React from 'react';
import { Globe, Check } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage, LANGUAGE_OPTIONS } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface LanguageSelectorProps {
  className?: string;
  compact?: boolean;
}

/**
 * Selector compacto de idioma (Español / English / Français) persistido en localStorage.
 */
export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className,
  compact = false,
}) => {
  const { language, setLanguage } = useLanguage();
  const current = LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Cambiar idioma"
          title="Cambiar idioma"
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted',
            compact && 'h-8 px-2.5',
            className
          )}
        >
          <Globe className="h-3.5 w-3.5 text-primary" />
          <span>{current.short}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[140px]">
        {LANGUAGE_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.code}
            onClick={() => setLanguage(option.code)}
            className="flex items-center justify-between cursor-pointer"
          >
            <span>{option.label}</span>
            {language === option.code && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
