"use client";

import { useId, type ReactNode } from "react";
import { defineMessages, useT } from "../i18n";
import { Checkbox } from "../shadcn/checkbox";
import { cn } from "../shadcn/cn";
import { Skeleton } from "../shadcn/skeleton";

const messages = defineMessages({
  en: { selectAll: "Select all", selectedCount: "{count} / {total} selected" },
  zh: { selectAll: "全选", selectedCount: "已选 {count} / {total}" },
});

type SelectListProps<T> = {
  items: T[];
  getId: (item: T) => string;
  selected: string[];
  onSelectedChange: (next: string[]) => void;
  /** 首次加载（无数据）时显示骨架行 */
  loading?: boolean;
  disabled?: boolean;
  empty: ReactNode;
  renderItem: (item: T) => ReactNode;
  /** 行右侧内容（如浏览器链接），点击不会切换勾选 */
  renderAside?: (item: T) => ReactNode;
};

/** 可勾选列表：整行可点、全选、已选计数、加载骨架与空状态 */
export const SelectList = <T,>({
  items,
  getId,
  selected,
  onSelectedChange,
  loading,
  disabled,
  empty,
  renderItem,
  renderAside,
}: SelectListProps<T>) => {
  const t = useT(messages);
  const baseId = useId();

  if (loading && items.length === 0) {
    return (
      <div className="grid gap-2" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[3.25rem] w-full" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }

  const ids = items.map(getId);
  const allSelected = ids.every((id) => selected.includes(id));

  const toggle = (id: string) =>
    onSelectedChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div className="grid gap-2" aria-busy={loading || undefined}>
      <div className="flex items-center justify-between gap-3 px-3 text-xs text-muted-foreground">
        <label className="inline-flex cursor-pointer items-center gap-2 select-none">
          <Checkbox
            checked={allSelected}
            disabled={disabled}
            onCheckedChange={() => onSelectedChange(allSelected ? [] : ids)}
          />
          {t("selectAll")}
        </label>
        <span aria-live="polite">{t("selectedCount", { count: selected.length, total: items.length })}</span>
      </div>
      {items.map((item) => {
        const id = getId(item);
        const checked = selected.includes(id);
        const inputId = `${baseId}-${id}`;
        return (
          <div
            key={id}
            className={cn(
              "flex items-center gap-3 rounded-lg border bg-card p-3 transition-colors",
              checked ? "border-primary/40 bg-primary/5" : "hover:bg-foreground/[0.02]",
            )}
          >
            <label
              htmlFor={inputId}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-3 select-none",
                disabled ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <Checkbox
                id={inputId}
                checked={checked}
                disabled={disabled}
                onCheckedChange={() => toggle(id)}
              />
              <div className="min-w-0 flex-1">{renderItem(item)}</div>
            </label>
            {renderAside ? <div className="shrink-0">{renderAside(item)}</div> : null}
          </div>
        );
      })}
    </div>
  );
};
