"use client";

import { ToolScaffold } from "./ToolScaffold";
import type { ToolPageProps } from "./types";

export const UploadArweavePage = (props: ToolPageProps) => (
  <ToolScaffold {...props} headline="上传到 Arweave">
    <div className="sol-tool-page__panel">
      <p className="sol-tool-page__hint">
        上传图片或 JSON 元数据，获取永久 URI，供 NFT / 资产引用。
      </p>
      <div className="sol-tool-page__dropzone">拖拽文件到此处（即将开放）</div>
      <div className="sol-tool-page__actions">
        <button type="button" className="sol-tool-page__btn" disabled>
          选择文件
        </button>
      </div>
    </div>
  </ToolScaffold>
);
