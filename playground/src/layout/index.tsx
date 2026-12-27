import type { ReactNode } from "react";
import { Header } from "./components/header";

export const Layout = ({ children }: { children: ReactNode }) => (
  <div className="pg">
    <Header />
    <main className="pg__main">{children}</main>
  </div>
);
