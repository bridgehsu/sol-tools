"use client";

import type { ReactNode } from "react";
import { cn } from "../shadcn/cn";
import { ToggleGroup, ToggleGroupItem } from "../shadcn/toggle-group";

type SegmentedProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
};

/** 分段切换：等宽单选，用于模式 / 币种切换 */
export const Segmented = <T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  disabled,
  className,
}: SegmentedProps<T>) => (
  <ToggleGroup
    type="single"
    value={value}
    disabled={disabled}
    onValueChange={(next) => next && onChange(next as T)}
    aria-label={ariaLabel}
    className={cn("grid gap-1 rounded-lg bg-muted p-1", className)}
    style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
  >
    {options.map((option) => (
      <ToggleGroupItem
        key={option.value}
        value={option.value}
        className="h-8 hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
      >
        {option.label}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
