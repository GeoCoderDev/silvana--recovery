'use client';

import { forwardRef } from 'react';
import { sanitizePhoneInput } from '@/lib/phone';

type Props = {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  label: string;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  className?: string;
};

/** Input numérico de 9 dígitos + 9 puntitos que se van "encendiendo". */
export const PhoneInput = forwardRef<HTMLInputElement, Props>(function PhoneInput(
  { id, value, onChange, label, disabled, invalid, autoFocus, className = '' },
  ref,
) {
  return (
    <div className={className}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        className="field"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="send"
        placeholder="· · · · · · · · ·"
        value={value}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={invalid ? 'true' : undefined}
        onChange={(e) => onChange(sanitizePhoneInput(e.target.value))}
      />
      <div aria-hidden className="mt-3 flex justify-center gap-1.5">
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
              i < value.length ? 'scale-125 bg-gold-300 shadow-[0_0_8px_rgba(230,207,156,0.7)]' : 'bg-blush-200/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
});
