# sol-tools

Solana 生态**工具型**页面仓库。每个工具一个独立目录，供 [solskills.com](https://solskills.com) 按路径嵌入。

技能说明由商店后台配置，本仓库不附带 `SKILL.md` / 工具 README。

部分能力整理自 [cryptoloutre/solana-tools](https://github.com/cryptoloutre/solana-tools)（Apache-2.0），见 `NOTICE`。

## 结构

```text
sol-tools/
├── packages/<id>/     # 独立工具：页面、链上逻辑（UI 统一用 src/shadcn 组件）
├── src/shadcn/        # 共享 shadcn/ui 组件（packages 与商店共用）
├── src/ui/            # 工具页共用业务组件：wallet-action-button（需钱包的按钮，未连接时就近提示）、
│                      #   connect-prompt（内容区连接钱包空状态）、feedback（可关闭的结果提示 + 浏览器链接）、
│                      #   confirm-dialog（二次确认）、select-list（全选 / 整行勾选 / 骨架屏）、
│                      #   section-heading（表单分组标题）、explorer（按网络生成 Solscan 链接）
├── src/i18n/          # 中英文基础：Locale / LocaleProvider / useT；各工具词条在 packages/<id>/messages.ts
├── playground/        # 本地单页预览（不进入发布包）
└── src/pages/registry.ts
```

后台上架时路径 = **文件夹名**（如 `close-empty-accounts`）。

## 本地测试

```bash
pnpm install
pnpm gen
pnpm dev
```

打开 http://localhost:5173 ，再进入 `/<id>` 单独验证该工具。

## 嵌入商店

```ts
import { listPackagedToolIds } from "@sol-tools/tools";
import { getToolPage } from "@sol-tools/tools/pages";
import { Button } from "@sol-tools/tools/shadcn/button"; // 或 "@sol-tools/tools/shadcn" 桶文件
import "@sol-tools/tools/styles.css";
```

包内源码用 `@/*` 指向 `src/*`。商店编译包源码时需在 `tsconfig.json` 的 `paths` 里追加回退位置：

```json
"@/*": ["./src/*", "./node_modules/@sol-tools/tools/src/*"]
```

商店的 `tailwind.config` 需启用 `tailwindcss-animate` 插件（浮层动画依赖它）。挂载工具页时：

```tsx
<Page
  toolId={toolId}
  locale={locale}                 // "en" | "zh"
  onConnectWallet={openPicker}    // 提示里「连接钱包」打开商店自己的钱包弹窗
  overlayInsetTop={64}            // 吸顶头部高度 + 间距，提示气泡不会被头部遮挡
/>
```

## 新增工具

1. 新建 `packages/<slug>/`，包含 `index.ts`、页面；UI 组件从 `@/shadcn/<name>` 引用（shadcn 全量组件已内置）
2. 在 `src/pages/registry.ts` 注册
3. `pnpm gen` 后本地 `pnpm dev` 验证
4. 发版并更新 solskills.com 依赖，后台选择该路径

## 打 tag

```bash
pnpm tag
pnpm tag 0.0.3
pnpm tag --dry-run
```
