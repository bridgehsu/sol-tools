import type { ReactNode } from "react";

type SectionHeadingProps = {
  index: number;
  title: ReactNode;
  desc?: ReactNode;
};

/** 表单分组标题：圆形序号 + 标题 + 一句说明 */
export const SectionHeading = ({ index, title, desc }: SectionHeadingProps) => (
  <div className="flex items-start gap-2.5">
    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
      {index}
    </span>
    <div className="grid gap-0.5">
      <h3 className="text-sm font-semibold leading-5">{title}</h3>
      {desc ? <p className="text-xs text-muted-foreground">{desc}</p> : null}
    </div>
  </div>
);
