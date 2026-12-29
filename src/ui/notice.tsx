import type { ReactNode } from "react";
import { Info, TriangleAlert } from "lucide-react";
import { cn } from "../shadcn/cn";

type NoticeProps = {
  /** warning：需要用户留意的风险或前置条件；info：补充说明 */
  tone?: "warning" | "info";
  className?: string;
  children: ReactNode;
};

/** 内联提示条：比 Feedback 轻，用于常驻的风险提醒与说明 */
export const Notice = ({ tone = "warning", className, children }: NoticeProps) => {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <p
      className={cn(
        "flex items-start gap-1.5 rounded-md px-2.5 py-2 text-xs",
        tone === "warning"
          ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
          : "bg-muted text-muted-foreground",
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
};
