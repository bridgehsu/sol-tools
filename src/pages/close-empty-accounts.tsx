"use client";

import { ToolScaffold } from "./ToolScaffold";
import type { ToolPageProps } from "./types";

export const CloseEmptyAccountsPage = (props: ToolPageProps) => (
  <ToolScaffold {...props} headline="关闭空账户 · 回收租金">
    <div className="sol-tool-page__panel">
      <p className="sol-tool-page__hint">
        扫描钱包下空的 SPL Token 账户，勾选后关闭并回收 rent SOL。
      </p>
      <div className="sol-tool-page__actions">
        <button type="button" className="sol-tool-page__btn" disabled>
          连接钱包后可用
        </button>
      </div>
      <div className="sol-tool-page__placeholder">
        空账户列表将显示在这里
      </div>
    </div>
  </ToolScaffold>
);
