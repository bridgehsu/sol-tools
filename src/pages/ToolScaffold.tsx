"use client";

import type { ReactNode } from "react";
import type { ToolPageProps } from "./types";

type ToolScaffoldProps = ToolPageProps & {
  headline: string;
  children?: ReactNode;
};

/** 各工具页共用的轻量壳（具体业务 UI 由各 Page 填充） */
export const ToolScaffold = ({
  toolId,
  title,
  remark,
  headline,
  children,
}: ToolScaffoldProps) => (
  <div className="sol-tool-page" data-tool-id={toolId}>
    <header className="sol-tool-page__head">
      <h2 className="sol-tool-page__headline">{headline}</h2>
      {remark || title ? (
        <p className="sol-tool-page__lead">{remark || title}</p>
      ) : null}
    </header>
    <div className="sol-tool-page__body">{children}</div>
  </div>
);
