import type { ReactNode } from "react";
import { cn } from "../shadcn/cn";
import { Label } from "../shadcn/label";

/** 输入框校验失败时的边框样式 */
export const fieldError = "border-destructive focus-visible:ring-destructive";

type FieldProps = {
  id: string;
  label: ReactNode;
  /** 标签右侧的辅助内容（快捷按钮、可选提示等） */
  aside?: ReactNode;
  /** 输入框下方的说明；invalid 时显示为错误色 */
  message?: ReactNode;
  invalid?: boolean;
  className?: string;
  children: ReactNode;
};

/** 表单项：标签 + 右侧辅助 + 控件 + 说明 / 错误；说明的 id 为 `${id}-msg` */
export const Field = ({ id, label, aside, message, invalid, className, children }: FieldProps) => (
  <div className={cn("grid min-w-0 gap-1.5", className)}>
    <div className="flex min-h-6 items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      {aside}
    </div>
    {children}
    {message ? (
      <p id={`${id}-msg`} className={cn("text-xs", invalid ? "text-destructive" : "text-muted-foreground")}>
        {message}
      </p>
    ) : null}
  </div>
);
