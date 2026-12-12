"use client";

import { useEffect, useRef, useState } from "react";

type AddressComboboxProps = {
  id: string;
  value: string;
  options: readonly string[];
  placeholder: string;
  disabled?: boolean;
  hasError?: boolean;
  inputMode?: "text" | "numeric";
  maxLength?: number;
  onChange: (value: string) => void;
};

export function AddressCombobox({
  id,
  value,
  options,
  placeholder,
  disabled = false,
  hasError = false,
  inputMode = "text",
  maxLength,
  onChange,
}: AddressComboboxProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const query = value.trim().toLowerCase();
  const isExactMatch = options.some((opt) => opt.toLowerCase() === query);
  const filteredOptions =
    !query || isExactMatch
      ? options
      : options.filter((opt) => opt.toLowerCase().includes(query));

  return (
    <div className="relative mt-1" ref={wrapperRef}>
      <div className="relative flex items-center">
        <input
          autoComplete="off"
          className={`w-full rounded-xl border bg-cream/30 py-2 pl-3 pr-8 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
            hasError ? "border-red-500" : "border-cocoa/25"
          }`}
          disabled={disabled}
          id={id}
          inputMode={inputMode}
          maxLength={maxLength}
          onChange={(e) => {
            onChange(e.target.value);
            if (!disabled) setOpen(true);
          }}
          onFocus={() => {
            if (!disabled) setOpen(true);
          }}
          placeholder={placeholder}
          type="text"
          value={value}
        />
        <button
          aria-expanded={open}
          aria-label={`Tampilkan pilihan ${placeholder}`}
          className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[0.6875rem] text-cocoa transition-colors hover:bg-cocoa/10 hover:text-espresso disabled:cursor-not-allowed disabled:opacity-40"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          tabIndex={-1}
          type="button"
        >
          ▾
        </button>
      </div>

      {open && !disabled && filteredOptions.length > 0 ? (
        <ul
          className="absolute left-0 right-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-xl border border-cocoa/25 bg-ivory py-1 shadow-lg"
          role="listbox"
        >
          {filteredOptions.map((opt) => {
            const isSelected = opt.toLowerCase() === query;
            return (
              <li key={opt} role="option" aria-selected={isSelected}>
                <button
                  className={`flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left text-xs transition-colors ${
                    isSelected
                      ? "bg-espresso font-medium text-ivory"
                      : "text-espresso hover:bg-cream"
                  }`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(opt);
                    setOpen(false);
                  }}
                  type="button"
                >
                  <span>{opt}</span>
                  {isSelected ? <span className="text-[0.625rem]">✓</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
