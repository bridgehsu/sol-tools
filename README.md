# sol-tools

Solana 生态**工具型**技能仓库。每个工具一个目录 + `SKILL.md`，供 [solskills.com](https://solskills.com) 按路径引用。

文本型技能见 [`sol-skills`](https://github.com/bridgehsu/sol-skills)。

部分能力整理自 [cryptoloutre/solana-tools](https://github.com/cryptoloutre/solana-tools)（Apache-2.0），见 `NOTICE`。

## 结构

```text
sol-tools/
├── tools/<id>/SKILL.md     # 文档（catalog）
└── src/pages/<id>.tsx      # 独立工具页（各工具布局不同）
```

后台上架时路径 = **文件夹名**（如 `close-empty-accounts`）。  
solskills.com 详情：顶栏技能信息 → 全宽挂载本包工具页 → 底部折叠说明 / Meta。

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
