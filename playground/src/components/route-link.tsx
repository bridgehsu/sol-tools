import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { toPath, useToolRoute } from "../provider";

type RouteLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  /** 工具 id；空串表示首页 */
  to: string;
};

/** 站内跳转：保留真实 href（可新标签打开），普通点击走 pushState */
export const RouteLink = ({ to, onClick, ...props }: RouteLinkProps) => {
  const { go } = useToolRoute();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(to);
  };

  return <a href={toPath(to)} onClick={handleClick} {...props} />;
};
