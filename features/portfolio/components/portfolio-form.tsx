"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { FieldDefinition } from "../resources";
import type { PortfolioPayload } from "../types";
import { ToolIcon } from "./tool-icon";

type FormValues = Record<string, string | boolean>;

function toFormValues(fields: FieldDefinition[], item: object | undefined): FormValues {
  const source = (item ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    fields.map(({ name, type }) => {
      const value = source[name];
      if (type === "switch") return [name, value === true];
      if (Array.isArray(value)) return [name, value.join("\n")];
      return [name, typeof value === "string" ? value : ""];
    })
  );
}

function toPayload(fields: FieldDefinition[], values: FormValues): PortfolioPayload {
  return Object.fromEntries(
    fields.map(({ name, type }) => {
      const value = values[name];
      if (typeof value === "boolean") return [name, value];
      if (type === "lines") {
        const lines = value.split("\n").map(line => line.trim());
        return [name, lines.filter(Boolean)];
      }
      return [name, value.trim() || null];
    })
  );
}

const CONTROL_CLASS = "bg-background font-normal text-foreground";

interface PortfolioFieldProps {
  field: FieldDefinition;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
}

function PortfolioField({ field, value, onChange }: PortfolioFieldProps) {
  const id = `portfolio-${field.name}`;
  const hintId = field.hint ? `${id}-hint` : undefined;

  if (typeof value === "boolean") {
    return (
      <div className="flex min-h-11 items-center justify-between gap-4 sm:col-span-2">
        <Label htmlFor={id}>{field.label}</Label>
        <Switch id={id} checked={value} onCheckedChange={onChange} />
      </div>
    );
  }

  const control = {
    id,
    value,
    required: field.required,
    placeholder: field.placeholder,
    "aria-describedby": hintId,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };

  return (
    <div className={cn("min-w-0 space-y-1.5", !field.half && "sm:col-span-2")}>
      <Label htmlFor={id}>
        {field.label}
        {field.required && <span className="text-muted-foreground">(wajib)</span>}
      </Label>

      {field.type === "select" ? (
        <select
          {...control}
          className={cn(
            CONTROL_CLASS,
            "h-11 w-full rounded-lg border border-input px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9 md:text-sm"
          )}
        >
          <option value="">Pilih {field.label.toLowerCase()}</option>
          {field.options?.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.type === "text" || field.type === "url" ? (
        <Input
          {...control}
          type={field.type}
          className={cn(CONTROL_CLASS, "h-11 sm:h-9")}
        />
      ) : (
        <Textarea
          {...control}
          spellCheck={field.type !== "svg"}
          className={cn(
            CONTROL_CLASS,
            "max-h-60 min-h-24",
            field.type === "svg" && "break-all font-mono"
          )}
        />
      )}

      {field.hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {field.hint}
        </p>
      )}

      {field.type === "svg" && value.trim() && (
        <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
          <span className="flex size-12 items-center justify-center rounded-lg border border-border bg-white">
            <ToolIcon svg={value} className="size-8" />
          </span>
          Pratinjau ikon
        </div>
      )}
    </div>
  );
}

interface PortfolioFormProps {
  fields: FieldDefinition[];
  item?: object;
  isPending: boolean;
  error?: string | null;
  onSubmit: (payload: PortfolioPayload) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function PortfolioForm({
  fields,
  item,
  isPending,
  error,
  onSubmit,
  onCancel,
  onDelete,
}: PortfolioFormProps) {
  const [values, setValues] = useState(() => toFormValues(fields, item));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(toPayload(fields, values));
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-5 sm:grid-cols-2 sm:p-6">
        {fields.map(field => (
          <PortfolioField
            key={field.name}
            field={field}
            value={values[field.name]}
            onChange={value => setValues(prev => ({ ...prev, [field.name]: value }))}
          />
        ))}
      </div>

      <div className="space-y-3 border-t border-border p-4 sm:px-6">
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              disabled={isPending}
              onClick={onDelete}
              className="mr-auto h-11 text-rose-700 hover:text-rose-800 sm:h-9 dark:text-rose-300 dark:hover:text-rose-200"
            >
              Hapus
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onCancel}
            className="h-11 sm:h-9"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isPending}
            className="h-11 bg-foreground text-background hover:bg-foreground/85 sm:h-9"
          >
            {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </div>
      </div>
    </form>
  );
}
