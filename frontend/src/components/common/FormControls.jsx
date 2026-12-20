import React, { useId } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Consistent label / hint / error layout for a single form control.
 * Pass the control as children and match its id to htmlFor.
 */
export function Field({
  htmlFor,
  label,
  hint,
  error,
  required = false,
  optional = false,
  className = '',
  labelClassName = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const messageId = `${htmlFor || generatedId}-message`;

  return (
    <div className={cn('grid min-w-0 gap-2', className)} {...props}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className={cn(
            'flex items-baseline justify-between gap-2 text-[0.9375rem] font-semibold leading-5 text-foreground',
            labelClassName
          )}
        >
          <span>
            {label}
            {required ? (
              <span className="ml-0.5 text-primary-text" aria-hidden="true">
                *
              </span>
            ) : null}
          </span>
          {optional && !required ? (
            <span className="text-sm font-normal leading-5 text-muted-foreground">Optional</span>
          ) : null}
        </label>
      ) : null}

      {children}

      {error ? (
        <p
          id={messageId}
          role="alert"
          className="flex items-start gap-1.5 text-sm leading-[1.5] text-destructive"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm leading-[1.5] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Single-choice segmented control built on native radio inputs.
 * Arrow keys move between options; focus styling follows the real input.
 */
export function SegmentedControl({
  name,
  label,
  hideLabel = false,
  value,
  onChange,
  options = [],
  disabled = false,
  className = '',
  groupClassName = '',
}) {
  const generatedName = useId();
  const labelId = useId();
  const radioName = name || generatedName;

  return (
    <div
      role="radiogroup"
      aria-labelledby={label ? labelId : undefined}
      aria-disabled={disabled || undefined}
      className={cn('min-w-0', className)}
    >
      {label ? (
        <p
          id={labelId}
          className={cn(
            'mb-2 text-[0.9375rem] font-semibold leading-5 text-foreground',
            hideLabel && 'sr-only'
          )}
        >
          {label}
        </p>
      ) : null}

      <div className={cn('flex w-full flex-wrap rounded-control bg-inset p-1', groupClassName)}>
        {options.map((option) => {
          const isObject = option && typeof option === 'object';
          const optionValue = isObject ? option.value : option;
          const optionLabel = isObject ? option.label : option;
          const Icon = isObject ? option.icon : null;
          const selected = value === optionValue;
          const optionDisabled = disabled || Boolean(isObject && option.disabled);

          return (
            <label
              key={String(optionValue)}
              className={cn(
                'relative flex min-h-[44px] min-w-0 flex-1 cursor-pointer select-none items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-center text-sm font-medium leading-5 transition-[background-color,color,box-shadow] duration-150 ease-out',
                selected
                  ? 'bg-primary-tint text-primary-text ring-1 ring-inset ring-primary-tint-strong'
                  : 'text-muted-foreground hover:bg-card/70 hover:text-foreground',
                optionDisabled && 'cursor-not-allowed opacity-50'
              )}
            >
              <input
                type="radio"
                name={radioName}
                value={optionValue}
                checked={selected}
                onChange={() => onChange?.(optionValue)}
                disabled={optionDisabled}
                className="peer sr-only"
              />
              {selected ? (
                <Check aria-hidden="true" className="size-4 shrink-0" />
              ) : Icon ? (
                <Icon aria-hidden="true" className="size-4 shrink-0" />
              ) : null}
              <span className="min-w-0">{optionLabel}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[9px] peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Five-point (or any integer range) single-choice scale with real radio inputs.
 */
export function ScaleControl({
  name,
  label,
  description,
  value,
  onChange,
  min = 1,
  max = 5,
  minLabel,
  maxLabel,
  headerAction = null,
  disabled = false,
  className = '',
}) {
  const generatedName = useId();
  const labelId = useId();
  const descriptionId = useId();
  const radioName = name || generatedName;
  const steps = Array.from({ length: max - min + 1 }, (_, index) => min + index);

  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {label ? (
            <p id={labelId} className="text-[0.9375rem] font-semibold leading-5 text-foreground">
              {label}
            </p>
          ) : null}
          {description ? (
            <p id={descriptionId} className="mt-1 text-sm leading-5 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
      </div>

      <div
        role="radiogroup"
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        aria-disabled={disabled || undefined}
        className="mt-3 grid gap-2"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step) => {
          const selected = Number(value) === step;
          return (
            <label
              key={step}
              className={cn(
                'relative flex min-h-[44px] cursor-pointer select-none items-center justify-center rounded-control border text-[0.9375rem] font-semibold leading-5 tabular-nums transition-[background-color,border-color,color,box-shadow] duration-150 ease-out',
                selected
                  ? 'border-primary bg-primary-tint text-primary-text ring-1 ring-inset ring-primary/25'
                  : 'border-line-strong bg-card text-muted-foreground hover:border-[#C9B9AA] hover:bg-inset hover:text-foreground',
                disabled && 'cursor-not-allowed opacity-50'
              )}
            >
              <input
                type="radio"
                name={radioName}
                value={step}
                checked={selected}
                onChange={() => onChange?.(step)}
                disabled={disabled}
                className="peer sr-only"
              />
              {step}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-control peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
              />
            </label>
          );
        })}
      </div>

      {minLabel || maxLabel ? (
        <div className="mt-2 flex items-start justify-between gap-4 text-sm leading-5 text-muted-foreground">
          <span>{minLabel || ''}</span>
          <span className="text-right">{maxLabel || ''}</span>
        </div>
      ) : null}
    </div>
  );
}
