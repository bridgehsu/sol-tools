import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "../shadcn/cn";
import { explorerUrl, shortId, type ExplorerKind } from "./explorer";

/** 键值明细列表：左侧标签、右侧取值，行间分隔线 */
export const DetailList = ({ className, children }: { className?: string; children: ReactNode }) => (
  <dl className={cn("divide-y", className)}>{children}</dl>
);

export const DetailRow = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
    <dt className="shrink-0 text-muted-foreground">{label}</dt>
    <dd className="min-w-0 break-words text-right font-medium tabular-nums">{children}</dd>
  </div>
);

type AddressLinkProps = {
  endpoint: string;
  id: string;
  kind?: ExplorerKind;
  /** 显示完整地址（自动换行），默认显示短地址 */
  full?: boolean;
  className?: string;
};

/** 指向区块浏览器的地址 / 交易链接 */
export const AddressLink = ({ endpoint, id, kind = "account", full, className }: AddressLinkProps) => (
  <a
    href={explorerUrl(endpoint, kind, id)}
    target="_blank"
    rel="noreferrer"
    title={id}
    className={cn(
      "inline-flex items-center gap-1 font-mono text-xs underline-offset-4 hover:text-primary hover:underline",
      full && "break-all",
      className,
    )}
  >
    {full ? id : shortId(id)}
    <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
  </a>
);
