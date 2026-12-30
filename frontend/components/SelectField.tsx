'use client';

import React, { useId, useState } from 'react';
import { AlertCircle, ChevronDown, Search, X } from 'lucide-react';

export interface SelectFieldOption {
  label: string;
  value: string;
}

export interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  icon?: React.ReactNode;
  error?: string | null;
  options?: readonly (SelectFieldOption | string)[] | (SelectFieldOption | string)[];
}

export function SelectField({
  label,
  icon,
  error,
  options,
  children,
  className = '',
  ...props
}: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-2 w-full">
      {label && (
        <label className="text-sm font-bold text-slate-900">
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-4 text-slate-400 pointer-events-none flex items-center justify-center">
            {icon}
          </div>
        )}

        <select
          className={`w-full py-3 bg-white border rounded-xl text-slate-900 font-medium text-sm focus:outline-none transition-all appearance-none cursor-pointer ${
            icon ? 'pl-11' : 'pl-4'
          } pr-10 ${
            error
              ? 'border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-200 focus:border-red-500'
              : 'border-slate-200 focus:ring-2 focus:ring-(--pine)/20 focus:border-(--pine)'
          } ${className}`}
          {...props}
        >
          {options
            ? options.map((opt) => {
                if (typeof opt === 'string') {
                  return (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  );
                }
                return (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                );
              })
            : children}
        </select>

        <div className="absolute right-3.5 text-slate-400 pointer-events-none flex items-center justify-center">
          <ChevronDown size={18} />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-red-600 text-xs font-medium mt-1">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export interface SearchableSelectFieldProps {
  label?: string;
  value: string;
  options: readonly string[];
  optionLabel?: (option: string) => string;
  emptyLabel?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function SearchableSelectField({
  label,
  value,
  options,
  optionLabel = option => option,
  emptyLabel = 'No subjects found',
  onChange,
  placeholder = 'Search...',
  className = '',
  disabled = false,
}: SearchableSelectFieldProps) {
  const inputId = useId();
  const listId = `${inputId}-list`;
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = options.filter((option) =>
    option.toLowerCase().includes(normalizedQuery) || optionLabel(option).toLowerCase().includes(normalizedQuery),
  );
  const safeActiveIndex = filteredOptions.length === 0
    ? 0
    : Math.min(activeIndex, filteredOptions.length - 1);
  const displayValue = isOpen ? query : optionLabel(value);

  const openChoices = () => {
    // A saved subject is the selection, not a search filter.
    setQuery('');
    setActiveIndex(Math.max(options.indexOf(value), 0));
    setIsOpen(true);
  };

  const handleSelect = (option: string) => {
    setQuery(optionLabel(option));
    onChange(option);
    setIsOpen(false);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    setQuery(nextValue);
    setActiveIndex(0);

    // An unfinished replacement must never submit the previous subject or grade.
    const exact = options.find(option => option === nextValue || optionLabel(option) === nextValue);
    if (exact) onChange(exact);
    else if (value) onChange('');
    if (!isOpen) setIsOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && filteredOptions.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, filteredOptions.length - 1));
      return;
    }

    if (event.key === 'ArrowUp' && filteredOptions.length > 0) {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      const option = filteredOptions[safeActiveIndex];
      if (option) handleSelect(option);
      return;
    }

    if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold text-slate-900">
          {label}
        </label>
      )}

      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
          <Search size={17} />
        </div>
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={
            isOpen && filteredOptions.length > 0
              ? `${listId}-option-${safeActiveIndex}`
              : undefined
          }
          value={displayValue}
          onChange={handleInputChange}
          onFocus={openChoices}
          onClick={() => { if (!isOpen) openChoices(); }}
          onBlur={() => setIsOpen(false)}
          onKeyDown={handleKeyDown}
          placeholder={isOpen && value ? optionLabel(value) : placeholder}
          autoComplete="off"
          disabled={disabled}
          className={`w-full py-3 pl-11 pr-10 bg-slate-50/75 hover:bg-slate-100/80 focus:bg-white border-0 rounded-xl text-slate-900 font-medium text-sm focus:outline-none transition-all placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60 focus:ring-2 focus:ring-(--pine)/20 ${className}`}
        />

        {value && !disabled ? (
          <button
            type="button"
            aria-label="Clear selection"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              document.getElementById(inputId)?.focus();
              setQuery('');
              onChange('');
              setActiveIndex(0);
              setIsOpen(true);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
          >
            <X size={16} />
          </button>
        ) : (
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <ChevronDown size={18} />
          </div>
        )}

        {isOpen && (
          <div
            id={listId}
            role="listbox"
            aria-label={label || placeholder}
            onMouseDown={(event) => event.preventDefault()}
            className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => (
                <button
                  key={option}
                  id={`${listId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={option === value}
                  data-active={index === safeActiveIndex}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => handleSelect(option)}
                  className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    index === safeActiveIndex
                      ? 'bg-deep-blue/10 text-deep-blue'
                      : 'text-slate-700 hover:bg-slate-50'
                  } ${option === value ? 'font-semibold' : ''}`}
                >
                  {optionLabel(option)}
                </button>
              ))
            ) : (
              <div className="px-3 py-3 text-sm text-slate-400">{emptyLabel}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
