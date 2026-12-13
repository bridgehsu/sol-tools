#!/usr/bin/env node
/**
 * 按 package.json version（或 CLI 参数）打 git tag 并推送。
 *
 *   pnpm tag              # 用 package.json → v0.0.1
 *   pnpm tag 0.0.2        # 指定版本（同步写回 package.json）
 *   pnpm tag --dry-run    # 只打印，不执行
 *   pnpm tag --no-push    # 只本地打 tag，不 push
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkgPath = path.join(root, "package.json");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const noPush = args.includes("--no-push");
const versionArg = args.find((a) => !a.startsWith("-"));

const git = (cmd, opts = {}) =>
  execSync(cmd, { cwd: root, encoding: "utf8", ...opts });

const run = (cmd) => {
  console.log(`$ ${cmd}`);
  if (dryRun) return;
  execSync(cmd, { cwd: root, stdio: "inherit" });
};

const ensureGit = () => {
  try {
    git("git rev-parse --is-inside-work-tree", { stdio: "ignore" });
  } catch {
    console.error(
      [
        "当前目录不是 git 仓库，无法打 tag。",
        "在 sol-tools 下先执行：",
        "  git init",
        '  git add -A && git commit -m "chore: initial"',
        "  git remote add origin <你的仓库地址>   # 需要 push 时",
        "然后再运行 pnpm tag",
      ].join("\n")
    );
    process.exit(1);
  }

  try {
    git("git rev-parse --verify HEAD", { stdio: "ignore" });
  } catch {
    console.error(
      [
        "仓库还没有任何提交，无法打 tag。",
        "先执行：",
        "  git add -A",
        '  git commit -m "chore: initial"',
        "然后再运行 pnpm tag",
      ].join("\n")
    );
    process.exit(1);
  }
};

const hasOrigin = () => {
  try {
    const remotes = git("git remote");
    return remotes
      .split("\n")
      .map((s) => s.trim())
      .includes("origin");
  } catch {
    return false;
  }
};

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
let version = (versionArg || pkg.version || "").replace(/^v/, "").trim();

if (!/^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(version)) {
  console.error(
    `Invalid version: ${JSON.stringify(versionArg || pkg.version)}\n` +
      `Usage: pnpm tag [x.y.z] [--dry-run] [--no-push]`
  );
  process.exit(1);
}

if (versionArg && version !== pkg.version) {
  pkg.version = version;
  const next = `${JSON.stringify(pkg, null, 2)}\n`;
  console.log(`package.json version → ${version}`);
  if (!dryRun) fs.writeFileSync(pkgPath, next, "utf8");
}

const tag = `v${version}`;

ensureGit();

const existing = git(`git tag -l ${tag}`).trim();
if (existing) {
  console.error(`Tag already exists: ${tag}`);
  process.exit(1);
}

const status = git("git status --porcelain").trim();
if (status && versionArg) {
  run("git add package.json");
  run(`git commit -m "chore: release ${tag}"`);
} else if (status) {
  console.warn(
    "Working tree is dirty. Commit (or stash) before tagging, or pass an explicit version to auto-commit package.json bump."
  );
  process.exit(1);
}

run(`git tag -a ${tag} -m "Release ${tag}"`);
if (!noPush) {
  if (!hasOrigin()) {
    console.warn(
      `已创建本地 tag ${tag}，但没有 origin 远程，已跳过 push。\n` +
        "添加远程后再执行：git push origin HEAD && git push origin " +
        tag
    );
  } else {
    run("git push origin HEAD");
    run(`git push origin ${tag}`);
  }
}

console.log(dryRun ? `[dry-run] would create ${tag}` : `Done: ${tag}`);
