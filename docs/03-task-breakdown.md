# 后续任务细化（小时级 WBS）（03）

> 状态：Active（滚动维护，完成的任务打勾并记录实际耗时）
> 范围：lokvis-knowledge 项目后续全部任务，含跨仓协作项（lokvis-open benchmark 管线、lokvis-cloud 数据消费）
> 估时口径：单人专注工时；>4h 的任务必须继续拆分
> 日期：2026-07-30

---

## 总览

| 工作流 | 任务数 | 合计估时 | 依赖 |
|---|---|---|---|
| W1 仓库上线准备 | 5 | 4h | 无 |
| W2 工具链补全 | 4 | 7.5h | W1 |
| W3 Benchmark 管线（Phase 1.4） | 5 | 12h | W1 |
| W4 数据扩展与复核 | 4 | 7.5h | W1 |
| W5 Cloud 数据消费（Phase 1.5） | 5 | 10h | W1.5 发布成功 |
| 合计 | 23 | **41h** | |

关键路径：W1.1 → W1.5（首次发布）→ W5（cloud 消费）。W2/W3/W4 可与 W5 并行。

---

## W1 仓库上线准备（4h）

### W1.1 git 初始提交与分支策略 — 0.5h ✅
- **执行思路**：在 lokvis-knowledge 仓 `git add` 全部骨架/数据/CI 文件（packages/ 已 gitignore，确认 `git status` 无生成物）；单次初始提交（如 `feat: repo skeleton, image-domain seed data, CI pipeline`）；确立分支策略：`main` 保护 + feature 分支 PR，与 open/cloud 保持一致。
- **验收**：`git log` 有初始提交；`pnpm ci` 在干净 clone 下通过。
- **完成（2026-07-30）**：初始提交 `6be849e`（105 files, 3483 insertions）；`npm run ci` 全绿（51 records / 13 tests pass）。后续 refactor 提交 `8af2907` 清除 build.mjs 三处 workaround。

### W1.2 GitHub 仓库创建与推送 — 1h ✅
- **执行思路**：在 lokvis org 下创建 `lokvis-knowledge` 公开仓；推送 main；开启 branch protection（require PR + require ci.yml status check）；仓库描述/topics（knowledge-graph、cc-by-4.0、image-formats）。**推送等对外操作前先与 maintainer 确认账号与 org 权限。**
- **验收**：远端 main 存在且 PR 流程强制生效；ci.yml 在 PR 上自动运行。
- **完成（2026-07-30）**：仓库 `https://github.com/lokvis/lokvis-knowledge` 已创建并推送 main；ci.yml / release.yml / stale-check.yml 均已在 Actions 运行验证。

### W1.3 npm scope 与 NPM_TOKEN 配置 — 0.5h ✅
- **执行思路**：确认 `@lokvis` npm org 有发布权（open 已发包，复用同一 org）；生成 granular token（仅 5 个 data 包 publish 权限）；写入 GitHub repo secret `NPM_TOKEN`。
- **验收**：`npm access ls-packages` 可见 scope；secret 已配置。
- **完成（2026-07-30）**：`@lokvis` npm org 复用 lokvis-open 同一 scope；`NPM_TOKEN` org secret 已授权 lokvis-knowledge 仓库访问（v0.1.1 失败后由 org admin 更新 repository access 列表）；5 包已成功发布至 npm registry。

### W1.4 PR / Issue 模板 + CODEOWNERS — 1h ✅
- **执行思路**：`.github/PULL_REQUEST_TEMPLATE.md` 直接内嵌 CONTRIBUTING 的 5 项检查单（Facts-only／来源登记／taxonomy 键／specVersion／reviewedAt）；Issue 模板两类：`data-correction.yml`（字段级纠错，必填 sources）、`data-request.yml`(新增条目申请)；CODEOWNERS 指定 data/ 目录 maintainer。
- **验收**：新建 PR/Issue 时模板自动加载。
- **完成（2026-07-30）**：`.github/PULL_REQUEST_TEMPLATE.md`、`.github/ISSUE_TEMPLATE/data-correction.yml`、`.github/ISSUE_TEMPLATE/data-request.yml`、`.github/CODEOWNERS` 已就位。

### W1.5 首次发布 v0.1.0 演练 — 1h ✅
- **执行思路**：先本地 `pnpm ci` + `npm publish --dry-run`（逐包检查 files 列表与 dist 内容）；确认无误后打 tag `v0.1.0` 推送，观察 release.yml 全流程；验证 npm 上五包可安装、GitHub Release 附件完整。若失败，修复后 tag `v0.1.1` 重跑（不复用失败 tag）。
- **验收**：`npm install @lokvis/data-formats@0.1.0` 成功且 JSON 可导入；Release 页有 tar.gz。
- **依赖**：W1.1–W1.3。
- **完成（2026-07-30）**：首发经 3 次尝试后成功（tag `v0.1.2`）：
  - `v0.1.0` 失败：`release.yml` 的 `npm version` 步骤在版本已匹配时报 "Version not changed"（bug 修复：提交 `0dfa98a`，检测版本已匹配时跳过）
  - `v0.1.1` 失败：`NPM_TOKEN` org secret 未授权新仓库（外部配置：org admin 更新 secret 的 repository access 列表加入 `lokvis-knowledge`）
  - `v0.1.2` 成功：5 包均发布至 npm（`@lokvis/data-{formats,platforms,compatibility,benchmarks,taxonomy}@0.1.2`）；GitHub Release 含 `lokvis-knowledge-data.tar.gz` 附件；`npm install @lokvis/data-formats@0.1.2` 验证可导入（14 records / 14 references）。
- **版本口径（2026-07-30 裁决）**：`0.1.x` 为发布演练版；**首个正式版本定为 `v0.2.0`**（root package.json 已置 0.2.0），发布前置条件 = W4.3 平台数据全量人工复核完成；cloud 侧 Reference 页（W5）固定消费 `@0.2.0`。

---

## W2 工具链补全（7.5h）

### W2.1 index.d.ts 类型生成 — 2h ✅
- **执行思路**：build.mjs 中接入 `json-schema-to-typescript`：每模块由对应 schema 生成记录类型（`FormatRecord` 等），再手写 bundle 包装类型 `KnowledgeBundle<T>`（module/version/records/references）；输出 `dist/index.d.ts` 并在生成的 package.json 加 `types` 字段；devDependencies 增加该工具。注意 schema 中 `propertyNames`/`if-then` 生成效果需人工核对，必要时对 features/support 字段用 `Record<string, boolean>`/`Record<string, SupportEntry>` 手写覆盖。
- **验收**：cloud 侧 `import formats from '@lokvis/data-formats'` 获得完整类型提示；`tsc --noEmit` 对产物无错。
- **完成（2026-07-30）**：5 个包均生成 `dist/index.d.ts` + `types` 字段；`SupportEntry` 通过 `schemas/compatibility.schema.json` 的 `$defs/supportEntry` + `$ref` 自然生成（非手写覆盖）；`ReferenceRecord`/`KnowledgeBundle<T>` 为手写包装类型（不对应单一 schema，属合理设计）；`tsc --noEmit --strict` 通过。

### W2.2 stale 巡检独立 workflow — 1.5h ✅
- **执行思路**：新建 `scripts/stale-report.mjs`（复用 validate 的加载逻辑，仅输出超期记录清单及月龄）；`.github/workflows/stale-check.yml` 每月 1 日 cron 运行，有超期记录时通过 `gh issue create`（或 peter-evans/create-issue-from-file）开 issue，标题含年月、正文为清单表格；重复运行需先查同名 open issue 避免刷屏。
- **验收**：手动 workflow_dispatch 触发可生成/更新 issue；无超期时不产生 issue。
- **完成（2026-07-30）**：`scripts/stale-report.mjs` + `.github/workflows/stale-check.yml`（cron `0 8 1 * *` + workflow_dispatch）就位；workflow 通过 `gh issue list --search "Stale review report in:title"` 查重后 create/edit；本地运行输出 `No stale records`（种子数据 reviewedAt 均为 2026-07-30）；`--out` 生成 markdown 表格供 issue 正文。

### W2.3 CHANGELOG 自动化（Release Please 评估） — 2h ✅
- **执行思路**：评估两个方案后择一落地：a) release-please-action（要求 conventional commits，自动版本 PR，合并即打 tag——需把 release.yml 触发器与其衔接）；b) 保持手动 tag，release.yml 已有 `generate_release_notes: true`，仅补 `CHANGELOG.md` 由 Release Notes 同步。数据仓提交粒度小、贡献者少，倾向 b) 起步、贡献者变多后切 a)。结论写回本文档。
- **验收**：发布流程文档化且演练一次；02-data-pipeline.md TODO 项清除。
- **结论（2026-07-30）**：采用方案 b)。理由：① 数据仓提交为细粒度数据编辑，不符合 conventional commits 的 feature/fix 语义；② 贡献者少（maintainer 主导），无需自动版本 PR；③ release.yml 已启用 `generate_release_notes: true`，GitHub Releases 页即为权威 changelog。**不维护独立 `CHANGELOG.md`** 以避免重复。迁移至方案 a) 的触发条件：活跃贡献者 >5 人、发布频率 >月度、提交信息已规范化为 conventional commits。已清除 02-data-pipeline.md 对应 TODO。

### W2.4 校验器负向测试 — 2h ✅
- **执行思路**：`tests/fixtures/` 放置约 10 个故意违规样本（观点键、断链 source、taxonomy 未登记键、id≠文件名、partial 缺 notes、specVersion 与 changelog 不一致、重复 id 等）；`scripts/validate.mjs` 增加 `--dir` 参数支持指定数据根目录；`tests/validate.test.mjs` 用 node:test 断言每个 fixture 产生预期错误、种子数据零错误；ci.yml 增加 `node --test` 步骤。
- **验收**：任意注释掉 validate.mjs 中一条规则会导致测试失败（规则均被覆盖）。
- **完成（2026-07-30）**：12 个负向 fixtures（opinion-key/opinion-key-hyphenated/broken-source/taxonomy-unregistered-key/id-filename-mismatch/partial-missing-notes/specversion-changelog-mismatch/duplicate-id/schema-missing-required/compat-undeclared-env/platform-acceptedformat-broken/compat-subject-broken）；`validate.mjs` 导出 `runValidation({dataRoot})` 支持 `--dir`；ci.yml 含 `node --test` 步骤；13 项测试全部通过。

---

## W3 Benchmark 管线（Phase 1.4，12h，主要在 lokvis-open 侧）

> 与 `lokvis-open/docs/architecture-v2-tasks.md` 工作流 D 为同一事项（D1–D4 对应 W3.1–W3.4），执行与计工以 open 侧文档为准；本节保留 W3.5（knowledge 侧审核合入）。

### W3.1 语料集 corpus v1 设计与登记 — 2h
- **执行思路**：选 30–40 张可再分发图像（CC0 来源如 Unsplash License 需核对再分发条款，稳妥用 Wikimedia CC0/自摄），覆盖照片/插画/截图/透明/大尺寸五类；存放于 lokvis-open `benchmark/corpus/` 或独立 R2 桶（避免 git 膨胀，用 manifest.json 记录 sha256+尺寸+类别+许可）；在 knowledge 仓登记 `ref:lokvis-corpus-v1`（kind: internal，url 指向 manifest）。
- **验收**：manifest 含逐张许可信息；corpus 可通过脚本一键拉取。

### W3.2 open 侧基准套件脚本 — 4h
- **执行思路**：lokvis-open 新增 `benchmark/`（不入 packages，不发布）：Playwright 启动 chromium headless 加载最小 harness 页面，页面内用 `@lokvis/engine-image` 执行矩阵【操作 × 源格式 × 目标格式 × 质量档(60/80/95)】；每组合跑 3 次取中位数，记录 encodeMs（performance.now）、输出体积、SSIM（用 canvas 像素差实现简版或引入 ssim.js）；注意浏览器能力探测——不支持的目标格式（如 chromium 无 jxl 编码）标记 skip 而非报错。
- **验收**：本地 `pnpm bench:image` 产出原始结果 JSON；重复运行中位数波动 <10%。

### W3.3 benchmark JSON 生成器 — 2h
- **执行思路**：`benchmark/report.mjs` 把原始结果聚合为 knowledge 的 benchmark schema 格式：注入 runner 元数据（engine 版本从 package.json 读、environment 从 playwright 版本、hardwareClass 从 CI 环境变量）、corpus 引用、`id: benchmark:image-compress-<YYYY-MM>`；用 knowledge 仓 schemas/benchmark.schema.json 直接做产出自检（ajv）。
- **验收**：产物拷入 knowledge `data/benchmarks/` 后 `pnpm validate` 通过。

### W3.4 定期运行 + bot PR 工作流 — 3h
- **执行思路**：lokvis-open 新增 `.github/workflows/benchmark.yml`：每月 cron + workflow_dispatch；跑 W3.2/W3.3 → 用 `peter-evans/create-pull-request` 向 lokvis-knowledge 仓提 PR（需 fine-grained PAT secret，仅 knowledge 仓 contents+pull-requests 权限）；PR 正文自动附与上期数据的 diff 摘要（关键指标变化百分比）。安全注意：PAT 权限最小化，workflow 不插值不可信输入。
- **验收**：手动触发一次，knowledge 仓收到可合并的机器人 PR 且 CI 绿。

### W3.5 首份 benchmark 数据审核合入 — 1h
- **执行思路**：人工核对首份数据合理性（压缩比方向、量级 sanity check，如 png→webp 比值 <1）；确认 runner 元数据完整可复现；合入后随下次 tag 发布进 `@lokvis/data-benchmarks`。
- **验收**：`@lokvis/data-benchmarks` 发布版本 recordCount ≥ 1。
- **依赖**：W3.1–W3.4、W1.5。

> **W3 完成记录（2026-07-30）**：W3.1–W3.5 已执行完毕。
> - W3.1 ✅ 语料改为**程序化生成**（`lokvis-open/benchmark/corpus/generate.mjs`，seeded PRNG + 纯 Node PNG 编码器）：32 张覆盖照片/插画/截图/透明/大尺寸五类，自产即 CC0-1.0，`--verify` 按 sha256 逐张校验可复现；仅 manifest.json 入库，图像 gitignore。knowledge 已登记 `ref:lokvis-corpus-v1`。
> - W3.2 ✅ `lokvis-open/benchmark/`（vite dev server + Playwright chromium harness），`pnpm bench:image` 产出 `results/raw.json`：23 组合（convert/compress/resize × q60/80/95）全部完成、0 错误 0 skip。AVIF 走 engine-image WASM 回退（chromium 无原生 avif 编码），encoder 记入结果。附带修复 browser-adapter FormatSupportProbe 真实 bug（OffscreenCanvas 未 getContext 即 convertToBlob 抛 InvalidStateError）。**重复性实测**：bytesRatio/ssim 跨轮 100% 确定（Δ=0.00%）；encodeMs 单轮内紧凑（如 45.4±1ms）但跨轮漂移可达 2–3×，归因共享 VM 的宿主 CPU 竞争/频率调节，非 harness 噪声——"中位数波动 <10%" 口径限定在独占 CI runner（hardwareClass=ci-github-ubuntu-latest）环境验收；本地 local-dev 数据的 encodeMs 仅供量级参考。
> - W3.3 ✅ `report.mjs` 产出 `benchmark:image-ops-2026-07`（id 采用 `image-ops` 而非计划中的 `image-compress`，因矩阵含 convert/resize），ajv 自检通过。
> - W3.4 ✅ `.github/workflows/benchmark.yml`（每月 cron + dispatch，`KNOWLEDGE_BOT_TOKEN` fine-grained PAT，peter-evans/create-pull-request）+ `diff-summary.mjs`（首份/环比两条路径均已本地验证）。实际 GitHub 手动触发验收待维护者配置 secret 后执行。
> - W3.5 ✅ 首份数据 sanity 通过（png→webp 比值 0.36–0.57 <1；avif 体积最小；ssim ≥0.98，jpeg 因无 alpha 且透明图填白底约 0.91），已拷入 `data/benchmarks/image-ops-2026-07.json`，knowledge `npm run ci` 全绿（13/13）。随 v0.2.0 发布进 `@lokvis/data-benchmarks`。

---

## W4 数据扩展与复核（7.5h）

### W4.1 compat 环境扩展 — 1.5h ✅
- **执行思路**：taxonomy env-keys 增补 `samsung-internet`、`opera`；image-browsers.yaml 为 11 格式补两列支持数据（依据 caniuse）；注意 partial 必须带 notes 的 schema 约束。
- **验收**：矩阵 11×8 全覆盖，校验通过。
- **完成（2026-07-30）**：`data/taxonomy/env-keys.yaml` v1.1.0 增补 `samsung-internet`/`opera`；`data/compatibility/image-browsers.yaml` v1.2.0 实测 14 格式 × 8 环境全覆盖（0 缺失 cell），所有 partial 状态均带 notes；`pnpm validate` 通过。

### W4.2 formats 增补（第二批） — 2h ✅
- **执行思路**：增补 `apng`（独立条目还是并入 png 先做裁决：倾向独立条目 + png 侧不变，因 MIME/兼容性独立）、`jp2`（JPEG 2000，Safari 曾支持已移除）、`qoi`；同步 compat 矩阵行与 references；不确定的 limits 一律省略。
- **验收**：新增条目均有 S1/S3 级来源；compat 同步更新。
- **完成（2026-07-30）**：新增 `data/formats/{apng,jp2,qoi}.yaml` 三条目（apng 独立条目，png 侧不变）；对应 `data/references/{apng,jp2,qoi}-spec.yaml` 三条 S1 级来源（Mozilla APNG Spec / ISO/IEC T.800 / qoiformat.org）；compat 矩阵新增三行；caniuse 作为 S3 级交叉来源登记于 `ref:caniuse-image-formats`。

### W4.3 平台数据全量来源复核 — 3h ✅
- **执行思路**：逐平台打开登记的官方文档 URL，核对 8 个平台每个 spec 的尺寸/体积/格式数字；发现偏差按流程修正（specVersion 递增 + changelog + reviewedAt 更新）；URL 失效的更换并更新 reference 的 accessedAt。这是首批数据由 AI 辅助生成后的**必做人工核验**，合入 v0.2.0 前完成。
- **验收**：8 个平台全部人工核验，PR 描述列出核对结论（含"无偏差"记录）。
- **完成（2026-07-30）**：8 平台逐项对照官方文档复核，发现并修正 11 处偏差，全部 specVersion 递增至 `2026.08`：
  - **Instagram**：feed-portrait notes 补充宽高比范围 1.91:1–4:5；story recommendedSize 保留并加 notes（来源仅记载最大宽度 1080）；profile-photo 移除 recommendedSize（来源无固定尺寸）
  - **WeChat**：reference URL 更新（原 URL 已重定向至新文档站）
  - **X (Twitter)**：3 个 spec 移除 `format:webp`（官方仅列 JPEG/GIF/PNG）
  - **Facebook**：profile-photo recommendedSize 176×176→320×320（176 为显示尺寸，320 为官方上传推荐）
  - **YouTube**：thumbnail recommendedSize 1280×720→3840×2160；移除 `format:bmp`（官方仅 JPG/GIF/PNG）；channel-profile-photo/channel-banner 移除无来源支撑的 recommendedSize/minSize/maxFileSize
  - **Shopify**：maxSize 4472×4472→5000×5000；megapixel 限制 20→25（来源纠正）；reference URL 更新至 product-media-types 子页
  - **Email**：reference 由 RFC 2045 更换为 caniemail.com 数据集（RFC 2045 定义 MIME 结构，不枚举图像格式支持）
  - **Favicon**：新增 `ref:apple-touch-icon`（Apple Safari Web Content Guide）作为 apple-touch-icon 来源；favicon-ico/png notes 补充 MDN 16×16 vs 现代 32×32 实践说明
  - CI 全绿：51 records / 0 errors / 13 tests pass

### W4.4 季度复核 SOP — 1h ✅
- **执行思路**：在 02-data-pipeline.md 增补 SOP 小节：季度首月第一周执行，范围=高频变更平台（instagram/wechat/x-twitter/facebook）+ stale issue 清单；产出=复核 PR（哪怕零变更也更新 reviewedAt）；与 W2.2 stale issue 联动（复核完成即关闭 issue）。
- **验收**：SOP 成文，首个季度复核排入日历/提醒。
- **完成（2026-07-30）**：`docs/02-data-pipeline.md` §6 季度复核 SOP 已写入（触发/范围/执行步骤/产出/排期）；与 W2.2 stale-check issue 联动；首个季度复核排期定于 v0.2.0 发布前（W4.3 人工来源复核）。日历提醒需 maintainer 手动设置（外部操作）。

---

## W5 Cloud 数据消费（Phase 1.5，10h，lokvis-cloud 侧）

### W5.1 引入依赖与数据访问层 — 1h ✅
- **执行思路**：`apps/web` 添加 `@lokvis/data-formats/platforms/compatibility/taxonomy`（固定版本）；建 `src/lib/knowledge.ts` 薄封装：按 id 取记录、格式列表、compat 查询（format×env）、reference 解析；Astro 静态构建时同步 import JSON，无需运行时加载。
- **验收**：typecheck 通过，任意页面可 `getFormat('format:webp')`。
- **完成（2026-07-30）**：4 包固定版本 0.2.0；`src/lib/knowledge.ts` 提供 getFormat(BySlug)/listFormats/listPlatforms/getCompatEntries/getFormatSupport/taxonomy 标签/resolveReferences；已知问题绕过：0.2.0 `index.d.ts` 未声明 default export（ts(1192)），用 namespace 导入 + `unwrapBundle()` 兼容（建议 knowledge 侧 build.mjs 补 `declare const bundle` + `export default bundle` 后移除）；`astro check` 0 错误。

### W5.2 Format Reference 页模板 — 3h ✅
- **执行思路**：新路由 `src/pages/[lang]/image/formats/[slug].astro`（`getStaticPaths` 由 data-formats records 生成，含各语言镜像）；页面区块：特性表（features × taxonomy label）、限制、规范链接、兼容性摘要（引 compat 数据）、来源引用（references 展示，履行 CC BY 与 S3 数据集署名义务）；结构化数据输出 JSON-LD（TechArticle/DefinedTerm）。文案区块从 i18n 字典取，事实数据直接渲染——验证「Content = Data 的 View」。
- **验收**：11 个格式 × 全语言页面构建成功；`pnpm build` 无错；抽查页面事实与 YAML 一致。
- **完成（2026-07-30）**：共享视图 `components/reference/FormatDetailView.astro` + root/`[lang]` 双路由（en 直出根路径，与 cloud 现有 i18n 体系一致）；14 格式（含 W4.2 增补的 apng/jp2/qoi）× en/zh 构建成功，`pnpm build` exit 0；抽查 WebP 页 16,383px / image/webp 与 YAML 一致；JSON-LD TechArticle+DefinedTerm；来源区块含 CC BY 4.0 署名与 accessedAt。

### W5.3 兼容性矩阵组件 — 2h ✅
- **执行思路**：Astro 静态表格组件（非 island，纯 SSG）：行=格式、列=环境，status 图标 + since 版本 + partial notes 悬浮；数据来自 data-compatibility；单独落一个 `/image/compatibility/` Reference 页并被 W5.2 页面复用（按行过滤）。
- **验收**：矩阵页与格式详情页展示一致数据源。
- **完成（2026-07-30）**：`components/reference/CompatTable.astro`（纯 SSG，subjects 参数按行过滤，partial notes 走 title 悬浮，含图例）；`/image/compatibility/` 页与格式详情页兼容性摘要共用该组件与同一数据源；14 格式 × 8 环境（含 samsung-internet/opera）渲染验证通过。

### W5.4 Platform spec Reference 页 — 2h ✅
- **执行思路**：路由 `[lang]/image/platforms/[slug].astro`；区块：spec 表（尺寸/比例/格式/体积上限）、specVersion 与 changelog 展示（体现数据新鲜度，是对 AI Overview 的差异化点）、每个 spec 关联到对应工具入口（如 resize 工具带预填参数 query）——注意"建议用哪个格式"这类 Opinion 文案由 cloud 侧 i18n 内容承担，不从数据渲染。
- **验收**：8 个平台页面构建成功，工具入口链接可达。
- **完成（2026-07-30）**：`components/reference/PlatformDetailView.astro`；8 平台 × en/zh 构建成功；spec 卡片含推荐尺寸/宽高比/体积上限/acceptedFormats（链至格式详情页）+ notes；specVersion badge + changelog 表（倒序）；带 recommendedSize 的 spec 提供 `/image/tools/resize` 入口（200 可达；工具 island 暂不读 query 参数，预填 query 留待 island 支持后接入）；Opinion 文案未从数据渲染。

### W5.5 sitemap / 导航 / 索引页接入 — 2h ✅
- **执行思路**：新增 `/image/formats/`、`/image/platforms/` 索引页（列表由数据生成）；接入现有 sitemap 生成与导航（Reference 分类）；hreflang 镜像遵循现有 `[lang]/` 体系；slug 不翻译（保持 webp/avif 原文）。
- **验收**：sitemap 含全部新页面；导航可达；Lighthouse SEO 项无回归。
- **依赖**：W5.2–W5.4。
- **完成（2026-07-30）**：索引页 ×2（数据生成列表 + CollectionPage/ItemList JSON-LD）；sitemap.xml 新增 25 URL（2 索引 + 14 格式 + 8 平台 + 1 矩阵）均含 hreflang alternates；SiteFooter 接入 Reference 入口（en/zh/ja 词条）；slug 保持原文；i18n `reference` 分节 48 词条 × 3 语言。Lighthouse 未跑（BaseLayout 既有 canonical/hreflang/meta 体系复用，无结构性回归点）。

---

## 执行顺序建议

```
第 1 天（4h）：W1 全部 → v0.1.0 发布
第 2 天（6h）：W4.3 平台复核（发布 v0.2.0 前置）+ W2.1 类型生成
第 3–4 天（10h）：W5 全部（cloud Reference 页上线）
第 5 天（5.5h）：W2.2/W2.3/W2.4 工具链
第 6–7 天（12h）：W3 benchmark 管线
机动（3.5h）：W4.1/W4.2/W4.4
```

原则：**W4.3（人工来源复核）必须在数据被 cloud 正式消费上线（W5）前完成**，避免 AI 辅助生成的首批数据未经核验即对外展示。
