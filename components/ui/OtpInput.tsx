'use client';

import { useRef, useState } from 'react';
import { sanitizePhoneInput } from '@/lib/phone';

type Props = {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  label: string;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
};

/**
 * Input tipo OTP: 9 casilleros visuales sobre UN solo <input> real (invisible).
 * Así funcionan pegar, borrar, autocompletar y el teclado numérico del celular
 * sin lógica de foco entre casilleros.
 */
export function OtpInput({
  id,
  value,
  onChange,
  label,
  length = 9,
  disabled,
  invalid,
  autoFocus,
}: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const caret = Math.min(value.length, length - 1);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <div aria-hidden className="flex gap-1 sm:gap-1.5">
        {Array.from({ length }, (_, i) => {
          const char = value[i];
          const active = focused && !disabled && i === caret;
          const state = invalid
            ? 'border-blush-400/70 bg-black/30'
            : active
              ? 'border-gold-300/80 bg-black/40 shadow-[0_0_0_3px_rgba(214,184,120,0.13)]'
              : char
                ? 'border-gold-400/45 bg-black/35'
                : 'border-gold-400/20 bg-black/25';
          return (
            <div
              key={i}
              className={`flex h-12 min-w-0 flex-1 items-center justify-center rounded-xl border text-xl font-medium tabular-nums text-blush-50 transition-all duration-200 ${state} ${
                char ? 'scale-[1.03]' : ''
              } ${i > 0 && i % 3 === 0 ? 'ml-1.5 sm:ml-2' : ''}`}
            >
              {char ?? (active ? <span className="h-5 w-px animate-pulse bg-gold-300" /> : null)}
            </div>
          );
        })}
      </div>

      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="go"
        value={value}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={invalid ? 'true' : undefined}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0 outline-none"
        onChange={(e) => onChange(sanitizePhoneInput(e.target.value))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // El cursor siempre al final: no se puede "editar a la mitad".
        onSelect={(e) => {
          const el = e.currentTarget;
          const end = el.value.length;
          if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
        }}
      />
    </div>
  );
}
