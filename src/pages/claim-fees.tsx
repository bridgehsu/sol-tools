"use client";

import { ToolScaffold } from "./ToolScaffold";
import type { ToolPageProps } from "./types";

export const ClaimFeesPage = (props: ToolPageProps) => (
  <ToolScaffold {...props} headline="领取预扣费用">
    <div className="sol-tool-page__panel">
      <p className="sol-tool-page__hint">
        查找 Token-2022 等账户中的 withheld 金额并领取回钱包。
      </p>
      <div className="sol-tool-page__actions">
        <button type="button" className="sol-tool-page__btn" disabled>
          连接钱包后扫描
        </button>
      </div>
      <div className="sol-tool-page__placeholder">可领取账户将显示在这里</div>
    </div>
  </ToolScaffold>
);
