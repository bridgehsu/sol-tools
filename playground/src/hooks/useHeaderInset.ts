import { useEffect, useState } from "react";

const GAP = 8;

/** 吸顶顶栏高度 + 间距，作为工具页浮层的顶部避让距离；顶栏随宽度换行时自动更新 */
export const useHeaderInset = (selector = ".pg__top") => {
  const [inset, setInset] = useState(GAP);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>(selector);
    if (!header) return;
    const update = () => setInset(header.offsetHeight + GAP);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, [selector]);

  return inset;
};
