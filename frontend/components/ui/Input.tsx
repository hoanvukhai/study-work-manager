'use client';

import React, { forwardRef, useState } from 'react';
import styles from './Input.module.css';
import { PasswordToggle, passwordFieldClass } from './PasswordInput';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  iconLeft?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, iconLeft, className = '', id, type, ...props }, ref) => {
    const isPassword = type === 'password';
    const [shown, setShown] = useState(false);
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className={styles.container}>
        {label && (
          <label htmlFor={inputId} className={styles.label}>
            {label}
          </label>
        )}
        <div className={styles.inputWrapper}>
          {iconLeft && <span className={styles.iconLeft}>{iconLeft}</span>}
          <input
            ref={ref}
            id={inputId}
            type={isPassword && shown ? 'text' : type}
            className={`${styles.input} ${iconLeft ? styles.hasIconLeft : ''} ${isPassword ? passwordFieldClass : ''} ${error ? styles.error : ''} ${className}`}
            {...props}
          />
          {isPassword && <PasswordToggle shown={shown} onToggle={() => setShown((v) => !v)} disabled={props.disabled} />}
        </div>
        {error && <span className={styles.errorText}>{error}</span>}
      </div>
    );
  },
);

Input.displayName = 'Input';
