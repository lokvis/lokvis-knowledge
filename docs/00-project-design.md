# lokvis-knowledge 项目设计（v0 草案）

> 状态：Active（Phase 0.4 定稿；Phase 1 已落地：仓库骨架 + 首批 Image 数据 + CI 发布线）
> 上位文档：`../../docs/architecture-v2.md`（三仓五层架构基线）
> 日期：2026-07-30

---

## 1. 定位与边界

lokvis-knowledge 是 Lokvis 平台的 **Product Knowledge Graph**，回答 "What do we know"。

**只存 machine-consumable 的结构化事实（Facts）**：

- ✅ 「AVIF 支持 alpha 通道」「Instagram Feed 图建议 1080×1350」「Safari 16.4 起支持 AVIF」
- ❌ 「Shopify 商品图应该用 AVIF」（这是 Opinion → Cloud Recommendation）
- ❌ SEO 文案、教程、FAQ、Guide、营销内容（Content 只是 Data 的 View，由 Cloud 渲染）
- ❌ Task / Goal / Workflow / Planner 定义（归 Cloud，避免反向依赖 Runtime 语义）

**协议**：数据采用 CC BY 4.0；仓内校验脚本采用 MIT。

**零代码依赖**：本仓不依赖 lokvis-open / lokvis-cloud 的任何包；消费方通过 npm 数据包单向引用。

## 2. 仓库结构

```
lokvis-knowledge/
├── docs/                      # 本设计文档、贡献指南补充说明
│   ├── 00-project-design.md   # 本文
│   ├── 01-schema-spec.md      # Schema 与 ID/版本规范
│   ├── 02-data-pipeline.md    # 数据来源、审核与发布流程
│   └── 03-task-breakdown.md   # 后续任务小时级 WBS
├── schemas/                   # JSON Schema（单一事实来源，供 CI 校验与消费方使用）
│   ├── format.schema.json
│   ├── platform.schema.json
│   ├── compatibility.schema.json
│   ├── benchmark.schema.json
│   ├── taxonomy.schema.json
│   └── reference.schema.json
├── data/
│   ├── formats/               # 每个格式一个 YAML：webp.yaml、avif.yaml…
│   ├── platforms/             # 每个平台一个 YAML：instagram.yaml、shopify.yaml…
│   ├── compatibility/         # 格式×环境 支持矩阵：image-browsers.yaml…
│   ├── benchmarks/            # CI 自动生成的 JSON（人工不直接编辑）
│   ├── taxonomy/              # 受控词表：domains.yaml、feature-keys.yaml、env-keys.yaml
│   └── references/            # 引用源登记：spec/官方文档 URL + 抓取日期
├── scripts/                   # validate / build（YAML→JSON 打包）/ stale-report（超期复核巡检）
├── packages/                  # build 产物的 npm 包壳（发布时生成 dist）
│   ├── data-formats/
│   ├── data-platforms/
│   ├── data-compatibility/
│   ├── data-benchmarks/
│   └── data-taxonomy/
├── .github/workflows/         # ci.yml（校验）+ release.yml（Release→npm）
├── CONTRIBUTING.md            # 含 Facts-only 准入铁律与 PR 检查单
└── LICENSE                    # CC BY 4.0（数据）+ MIT（scripts）双声明
```

### 模块职责

| 模块 | 内容 | 主要消费方 |
|---|---|---|
| formats | 文件格式的客观属性（特性、限制、MIME、扩展名、规范链接） | Cloud Reference 页 / Explorer / Recommendation |
| platforms | 平台/渠道的官方规格（尺寸、体积上限、支持格式），带 spec 版本 | Cloud Task 页 / Planner / Recommendation |
| compatibility | 格式×环境（浏览器/OS/应用）支持矩阵 | Cloud Reference / Explorer / open 引擎能力探测参考 |
| benchmarks | 自动化基准数据（压缩比、耗时、质量指标），CI 生成 | Cloud Explorer / Reference（Original Data 护城河） |
| taxonomy | 受控词表与本体：domain、feature key、env key、平台分类 | 全部模块的枚举约束；Cloud Search |
| references | 每条事实的来源登记（URL、访问日期、许可） | CI 溯源校验；页面引用展示 |

## 3. 核心规范（详见 01-schema-spec.md）

1. **稳定 ID**：`<module>:<slug>`，如 `format:webp`、`platform:instagram`、`compat:image-browsers`。slug 全小写 kebab-case，一经发布永不更名（更名走 alias 字段）。
2. **每条记录必带**：`id`、`version`（记录级 semver）、`sources[]`（指向 references）、`reviewedAt`（复核日期）。
3. **平台规格带 spec 版本**：如 `specVersion: "2026.07"`，规格变更时递增并保留 changelog。
4. **枚举受控**：feature/env/domain 等键必须出现在 taxonomy 中，CI 强制校验。
5. **Facts-only 准入**：PR 检查单第一条——「该条目是否为可由 sources 验证的客观事实？」不满足即拒。

## 4. 发布与消费（详见 02-data-pipeline.md）

```
PR（YAML 变更）→ CI schema 校验 + taxonomy 引用校验 + 来源必填校验
  → merge main → 手动打 tag `v*`（版本聚合,W2.3 裁决:暂不引入 Release Please）
  → GitHub Release（release.yml 自动生成 Release Notes,附 JSON bundle）
  → npm publish @lokvis/data-formats / data-platforms / data-compatibility / data-benchmarks / data-taxonomy
```

- 数据包内容：`dist/*.json`（由 YAML 构建）+ `index.d.ts`（由 JSON Schema 生成的类型）+ schema 副本。
- 消费方（lokvis-cloud、可选 lokvis-open）以固定版本号依赖，升级走常规 dependency bump。
- 包版本策略：单仓统一版本（与 data 目录整体快照对应），避免跨包组合爆炸。

## 5. Phase 1 数据范围（Image 域首批）

- formats：webp、avif、jpeg、png、gif、heic、svg、bmp、tiff、ico、jxl、apng、jp2、qoi（现 14 个,W4.2 第二批已并入）
- platforms：instagram、shopify、wechat、x-twitter、facebook、youtube-thumbnail、email-attachment、web-favicon（8–10 个）
- compatibility：image-browsers（上列格式 × Chrome/Safari/Firefox/Edge + 主要移动端）
- benchmarks：由 lokvis-open runtime 在 CI 跑图像压缩基准，结果 PR 回本仓（Phase 1.4）
- taxonomy：domains（image/pdf/video/audio）、feature-keys、env-keys 首版

## 6. 非目标（明确不做）

- 不做 API 服务（Data API 属 Phase 4 的 Cloud 产品，读的是本仓发布的数据包）
- 不存任何用户数据、Analytics 实时数据（实时数据在 Cloud D1）
- 不做多语言：数据字段为英文 canonical；本地化展示由 Cloud Presentation 层负责
- 不含渲染模板 / Markdown Fragment（那是 Cloud 的 Content 层）
