import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type RouterCtx = {
  /** 当前工具 id（= 路径 /<id>），首页为空串 */
  toolId: string;
  go: (id: string) => void;
};

const Ctx = createContext<RouterCtx | null>(null);

const readToolId = () => window.location.pathname.replace(/^\/+|\/+$/g, "");

export const toPath = (id: string) => (id ? `/${id}` : "/");

export const RouterProvider = ({ children }: { children: ReactNode }) => {
  const [toolId, setToolId] = useState(readToolId);

  useEffect(() => {
    const onPop = () => setToolId(readToolId());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((id: string) => {
    window.history.pushState({}, "", toPath(id));
    setToolId(id);
  }, []);

  const value = useMemo(() => ({ toolId, go }), [toolId, go]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useToolRoute = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToolRoute outside RouterProvider");
  return ctx;
};
