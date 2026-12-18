"use client";

import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  className = "",
  id,
  ...rest
}: InputProps) {
  const inputControl = (
    <div className={`ui-input-box ${error ? "has-error" : ""} ${className}`.trim()}>
      {leftIcon && <span className="ui-input-icon">{leftIcon}</span>}
      <input id={id} className="ui-input-field" {...rest} />
      {rightSlot && <span className="ui-input-right">{rightSlot}</span>}
    </div>
  );

  if (!label && !hint && !error) return inputControl;

  return (
    <label className="ui-field" htmlFor={id}>
      {label && <span className="ui-field-label">{label}</span>}
      {inputControl}
      {hint && !error && <small className="ui-field-hint">{hint}</small>}
      {error && <small className="ui-field-error" role="alert">{error}</small>}
    </label>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({
  label,
  hint,
  error,
  className = "",
  id,
  ...rest
}: TextareaProps) {
  const area = <textarea id={id} className={`ui-textarea ${error ? "has-error" : ""} ${className}`.trim()} {...rest} />;

  if (!label && !hint && !error) return area;

  return (
    <label className="ui-field" htmlFor={id}>
      {label && <span className="ui-field-label">{label}</span>}
      {area}
      {hint && !error && <small className="ui-field-hint">{hint}</small>}
      {error && <small className="ui-field-error" role="alert">{error}</small>}
    </label>
  );
}
