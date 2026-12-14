"use client";

import { ToolScaffold } from "./ToolScaffold";
import type { ToolPageProps } from "./types";

export const BurnTokensPage = (props: ToolPageProps) => (
  <ToolScaffold {...props} headline="销毁代币 · 回收账户">
    <div className="sol-tool-page__panel">
      <p className="sol-tool-page__hint">
        选择要销毁的 SPL / NFT，销毁余额后可关闭 ATA 回收租金。
      </p>
      <div className="sol-tool-page__actions">
        <button type="button" className="sol-tool-page__btn" disabled>
          连接钱包后可用
        </button>
      </div>
      <div className="sol-tool-page__placeholder">持仓列表将显示在这里</div>
    </div>
  </ToolScaffold>
);
