# 数据来源、审核与发布流程（02）

> 状态：Draft（Phase 0.4 产出）

---

## 1. 数据来源分级

| 级别 | 来源 | 示例 | 准入要求 |
|---|---|---|---|
| S1 | 官方规范 / 标准组织 | W3C、ISO、格式规范文档 | 直接引用，登记 `kind: spec` |
| S2 | 平台官方文档 | Instagram Help、Shopify Docs | 登记 `kind: official-doc` + `specVersion` 快照 |
| S3 | 权威数据集 | caniuse、MDN BCD | 登记 `kind: dataset`，注意上游许可 |
| S4 | 自产数据 | Lokvis benchmark pipeline、实测验证 | 登记 `kind: internal`，方法论必须文档化、可复现 |

不接受：论坛帖子、博客转述、AI 生成内容作为唯一来源（可作线索，须回溯到 S1–S4 确认）。

## 2. 贡献与审核流程

```
1. Issue/自查：确认条目为「可验证客观事实」（Facts-only 铁律）
2. 编写 YAML → 本地 pnpm validate（schema + 交叉引用校验）
3. 提 PR，PR 模板检查单：
   [ ] 是事实而非观点/建议
   [ ] sources 指向 S1–S4 来源且已在 references 登记
   [ ] taxonomy 键均存在（新键需先提 taxonomy PR）
   [ ] platform 变更已更新 specVersion + changelog
   [ ] reviewedAt 已更新为当日
4. CI 自动校验（阻塞项见 01 §8）
5. 人工评审：至少 1 名 maintainer 核对来源
6. merge → 进入发布队列
```

## 3. 发布流程（Phase 1 已实现）

```
main 分支合并（PR 经 ci.yml 校验：schema + 交叉引用 + Facts-only 守卫）
  → maintainer 打 tag vX.Y.Z（推送触发 release.yml）
  → CI 校验 tag 格式并同步版本号 → pnpm validate → pnpm build
  → npm publish 五个数据包（同版本）：
      @lokvis/data-formats
      @lokvis/data-platforms
      @lokvis/data-compatibility
      @lokvis/data-benchmarks
      @lokvis/data-taxonomy
  → GitHub Release（附完整 JSON bundle：lokvis-knowledge-data.tar.gz）
```

实现说明：

- **单版本策略**：五包同版本，对应 data/ 目录整体快照；版本号以 git tag 为准（`npm version` 同步至根 package.json）
- **packages/ 目录完全由 `scripts/build.mjs` 生成**（package.json + dist JSON + schemas 副本），已 gitignore，不手工维护
- **references 随包分发**：build 时把被该模块记录引用到的 reference 记录一并打进 bundle，消费方无需额外解析来源
- `id ↔ 文件名`一致性校验对 benchmarks 豁免（其文件名含日期后缀）
- Facts-only 静态守卫禁用键：`recommended`、`bestFor`、`shouldUse`、`preferred`、`avoid`、`advice`（大小写/连字符不敏感）
- **类型定义**：`scripts/build.mjs` 通过 `json-schema-to-typescript` 为每个数据包生成 `dist/index.d.ts`（含 `FormatRecord` 等记录类型 + `KnowledgeBundle<T>` 包装类型 + `ReferenceRecord`）；`SupportEntry` 为手写判别联合以表达 schema 的 if-then（`status=partial` ⇒ `notes` 必填）。
- **CHANGELOG 策略**：采用手动 tag + GitHub Release Notes 作为权威 changelog（release.yml 已启用 `generate_release_notes: true`），**不维护独立 `CHANGELOG.md`** 以避免与 Release Notes 重复。npm 消费者通过 https://github.com/lokvis/lokvis-knowledge/releases 查看变更。当活跃贡献者 >5 人且提交信息统一为 conventional commits 后，可迁移至 release-please-action（自动版本 PR + 合并即打 tag）。

## 4. Benchmark 自动化管线（Phase 1.4）

```
lokvis-open CI（定期/手动触发）
  → chromium headless 运行 @lokvis/engine-image 基准套件（固定 corpus）
  → 产出 benchmark JSON（含 runner 环境元数据）
  → 机器人 PR 提交至本仓 data/benchmarks/
  → 走常规审核（校验方法论元数据完整）→ 随下次发布进入数据包
```

## 5. 数据维护策略

- **stale 巡检**：`.github/workflows/stale-check.yml` 每月 1 日 cron 运行 `scripts/stale-report.mjs`，对 `reviewedAt` 超期（>12 个月）的记录开 issue（标题含年月，重复运行更新同条 issue 避免刷屏）；无超期时不产生 issue
- **平台规格监控**：高频变更平台（Instagram/WeChat 等）每季度人工复核一次，变更走 specVersion 递增
- **上游许可**：S3 数据集引用需符合其许可条款（caniuse CC BY 4.0 兼容；MDN BCD CC0）
- **删除策略**：记录只弃用不删除（`deprecated: true` + 保留至少两个 major 版本），保证消费方平滑迁移

## 6. 季度复核 SOP

**触发**：每季度首月第一周（1 月 / 4 月 / 7 月 / 10 月），与 stale-check issue 联动执行。

**范围**：
1. 高频变更平台：`platform:instagram`、`platform:wechat`、`platform:x-twitter`、`platform:facebook`
2. 当月 stale-check issue 中列出的超期记录
3. 上季度合入的 data PR 抽查（确认 specVersion/changelog/reviewedAt 齐全）

**执行步骤**：
1. 逐平台打开登记的官方文档 URL（见 `data/references/`），核对 8 个平台每个 spec 的尺寸/比例/格式/体积数字
2. 发现偏差 → 修正数据 + 递增 `specVersion`（格式 `YYYY.MM`）+ 追加 `changelog` 条目 + 更新 `reviewedAt`
3. URL 失效 → 更换为有效来源 + 更新对应 reference 的 `accessedAt`
4. 无偏差 → 仅更新 `reviewedAt` 为当日（证明已核验，零变更也要留痕）
5. 关闭当月 stale-check issue（在 issue 评论中附 PR 链接）

**产出**：一个复核 PR，PR 描述列出核对结论（含"无偏差"记录），关联并关闭 stale-check issue。

**排期**：maintainer 在日历中设置季度提醒；首个季度复核应在 v0.2.0 发布前完成（W4.3 人工来源复核）。
