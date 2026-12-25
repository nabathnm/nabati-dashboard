"use client";

import { useId } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SelectFieldProps<T extends string> {
  label: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  required?: boolean;
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
  error,
  placeholder = "Pilih",
  required = false,
}: SelectFieldProps<T>) {
  const id = useId();
  const note = error ?? hint;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span id={id} className="block text-sm font-medium text-foreground">
        {label}
        {required && <span className="font-normal text-muted-foreground"> (wajib)</span>}
      </span>
      <Select
        items={options}
        value={value}
        onValueChange={next => next !== null && onChange(next as T)}
      >
        <SelectTrigger
          variant="outline"
          aria-labelledby={id}
          aria-describedby={note ? `${id}-note` : undefined}
          aria-invalid={error ? true : undefined}
          className="h-11 w-full min-w-0 font-normal sm:h-9"
        >
          <SelectValue placeholder={placeholder} className="min-w-0 truncate" />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map(option => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="py-2.5 sm:py-1.5"
            >
              <span className="truncate">{option.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {note && (
        <p
          id={`${id}-note`}
          className={
            error
              ? "text-xs text-rose-700 dark:text-rose-300"
              : "truncate text-xs text-muted-foreground"
          }
        >
          {note}
        </p>
      )}
    </div>
  );
}
