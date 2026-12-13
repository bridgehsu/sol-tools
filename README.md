# sol-tools

Solana 生态**工具型**技能仓库。每个工具一个目录 + `SKILL.md`，供 [solskills.com](https://solskills.com) 按路径引用。

文本型技能见 [`sol-skills`](https://github.com/bridgehsu/sol-skills)。

部分能力整理自 [cryptoloutre/solana-tools](https://github.com/cryptoloutre/solana-tools)（Apache-2.0），见 `NOTICE`。

## 结构

```text
sol-tools/
└── tools/
    └── close-empty-accounts/
        └── SKILL.md
```

后台上架工具型技能时，配置路径 = **文件夹名**（如 `close-empty-accounts`）。  
站点依赖本包后，用 id 解析文档 / 后续可执行逻辑，无需为每个新工具改前端。

## 新增工具

1. 新建 `tools/<slug>/SKILL.md`（`name` 与目录名一致，小写 + 连字符）
2. frontmatter 必填 `name`、`description`
3. 本地执行 `pnpm gen` 刷新 catalog
4. 发版 / 更新 solskills.com 依赖后，后台选该路径即可

## 打 tag

```bash
pnpm tag              # package.json → v0.0.1
pnpm tag 0.0.2
pnpm tag --dry-run
```
