import type { ReactNode } from "react";
import { LocaleProvider } from "./Locale";
import { RouterProvider } from "./Router";
import { SolanaProvider } from "./Solana";

export const Providers = ({ children }: { children: ReactNode }) => (
  <LocaleProvider>
    <SolanaProvider>
      <RouterProvider>{children}</RouterProvider>
    </SolanaProvider>
  </LocaleProvider>
);

export { useAppLocale } from "./Locale";
export { useNetwork } from "./Solana";
export { toPath, useToolRoute } from "./Router";
