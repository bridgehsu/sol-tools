"use client";

import { ToolScaffold } from "./ToolScaffold";
import type { ToolPageProps } from "./types";

export const CreateTokenPage = (props: ToolPageProps) => (
  <ToolScaffold {...props} headline="创建 SPL Token">
    <div className="sol-tool-page__panel">
      <p className="sol-tool-page__hint">
        填写名称、符号、精度与供应量，一键创建 mint（后续接钱包签名）。
      </p>
      <div className="sol-tool-page__form">
        <label className="sol-tool-page__field">
          <span>名称</span>
          <input disabled placeholder="My Token" />
        </label>
        <label className="sol-tool-page__field">
          <span>符号</span>
          <input disabled placeholder="TKN" />
        </label>
        <label className="sol-tool-page__field">
          <span>精度</span>
          <input disabled placeholder="9" />
        </label>
      </div>
      <div className="sol-tool-page__actions">
        <button type="button" className="sol-tool-page__btn" disabled>
          连接钱包后创建
        </button>
      </div>
    </div>
  </ToolScaffold>
);
