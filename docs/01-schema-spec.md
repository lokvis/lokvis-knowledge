# Schema 与 ID / 版本规范（01）

> 状态：Draft（Phase 0.4 产出）
> 本文定义六个模块的字段级 Schema 草案。正式 JSON Schema 落在 `schemas/*.schema.json`，本文为其设计说明与示例。

---

## 1. 通用规范

### 1.1 稳定 ID

```
<module>:<slug>
```

- `module` ∈ `format | platform | compat | benchmark | taxonomy | ref`
- `slug`：`[a-z0-9]+(-[a-z0-9]+)*`（kebab-case），一经发布**永不更名**
- 更名需求通过 `aliases: []` 字段兼容旧 ID，旧 ID 至少保留两个 major 版本
- 示例：`format:webp`、`platform:instagram`、`compat:image-browsers`、`ref:caniuse-avif`

### 1.2 公共必填字段（所有记录）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 稳定 ID，见 1.1 |
| `version` | string | 记录级 semver。字段增删=minor，事实修正=patch，语义变更=major |
| `sources` | string[] | 至少 1 个 `ref:*` ID，指向 references 模块 |
| `reviewedAt` | string | ISO 日期，最近一次人工复核日期 |
| `aliases` | string[]? | 历史 ID 别名，可选 |

### 1.3 受控枚举

以下键值必须存在于 taxonomy 中，CI 校验引用完整性：

- `domain` → `taxonomy:domains`（image / pdf / video / audio / …）
- feature 键 → `taxonomy:feature-keys`（如 `alpha`、`animation`、`lossless`、`hdr`、`exif`、`icc-profile`、`progressive`）
- 环境键 → `taxonomy:env-keys`（如 `chrome`、`safari`、`firefox`、`edge`、`ios-safari`、`android-chrome`）

### 1.4 数据格式约定

- 人工维护数据：YAML（带注释、diff 友好）；CI 生成数据（benchmarks）：JSON
- 所有文本字段为英文 canonical，禁止多语言字段（本地化属 Cloud）
- 日期一律 ISO 8601（`2026-07-30`）；尺寸单位 px；体积单位 bytes

---

## 2. formats（`schemas/format.schema.json`）

每个格式一个文件：`data/formats/<slug>.yaml`。

```yaml
id: format:webp
version: 1.0.0
domain: image
name: WebP
extensions: [.webp]
mimeTypes: [image/webp]
spec:
  organization: Google
  url: https://developers.google.com/speed/webp/docs/riff_container
  status: de-facto            # standard | de-facto | proprietary | deprecated
features:                     # 键必须 ∈ taxonomy:feature-keys，值为客观事实
  alpha: true
  animation: true
  lossless: true
  lossy: true
  hdr: false
  exif: true
  icc-profile: true
  progressive: false
limits:
  maxWidth: 16383
  maxHeight: 16383
  maxBitDepth: 8
compression:
  lossy: { algorithm: VP8 }
  lossless: { algorithm: WebP-Lossless }
releasedAt: "2010-09-30"
sources: [ref:webp-spec, ref:caniuse-webp]
reviewedAt: "2026-07-30"
```

要点：

- `features` 只允许布尔/数值等可验证值，禁止 `recommended: true` 这类观点字段
- `status: deprecated` 表示规范层面弃用（如某些 legacy 格式），不代表「不建议使用」（那是 Opinion）

---

## 3. platforms（`schemas/platform.schema.json`）

每个平台一个文件：`data/platforms/<slug>.yaml`。**必须带 specVersion 与 changelog**。

```yaml
id: platform:instagram
version: 1.0.0
name: Instagram
category: social-media        # ∈ taxonomy:platform-categories
specVersion: "2026.07"        # 平台官方规格快照版本（年.月）
specs:
  - key: feed-portrait        # 平台内规格项的稳定 key
    kind: image
    recommendedSize: { width: 1080, height: 1350 }
    aspectRatio: "4:5"
    acceptedFormats: [format:jpeg, format:png]   # 平台官方声明接受的格式
    maxFileSize: 8388608      # bytes
    notes: null               # 仅允许客观限制说明，禁止建议性文案
  - key: story
    kind: image
    recommendedSize: { width: 1080, height: 1920 }
    aspectRatio: "9:16"
    acceptedFormats: [format:jpeg, format:png]
    maxFileSize: 8388608
changelog:
  - specVersion: "2026.07"
    date: "2026-07-15"
    changes: "Initial snapshot."
sources: [ref:instagram-help-image-specs]
reviewedAt: "2026-07-30"
```

要点：

- `acceptedFormats` 引用 `format:*` ID，CI 校验存在性
- 平台规格变更：`specVersion` 递增 + changelog 追加 + `version` minor bump
- `notes` 只写客观限制（如 "server re-encodes all uploads"），推荐语一律不进

---

## 4. compatibility（`schemas/compatibility.schema.json`）

按「域×环境类型」组织矩阵文件：`data/compatibility/image-browsers.yaml`。

```yaml
id: compat:image-browsers
version: 1.0.0
domain: image
environments:                 # 键 ∈ taxonomy:env-keys
  - env: chrome
  - env: safari
  - env: firefox
  - env: edge
  - env: ios-safari
  - env: android-chrome
entries:
  - subject: format:avif
    support:
      chrome:  { status: supported, since: "85", notes: null }
      safari:  { status: supported, since: "16.4", notes: "macOS 13+ full support" }
      firefox: { status: supported, since: "93" }
      edge:    { status: supported, since: "121" }
      ios-safari: { status: supported, since: "16.4" }
      android-chrome: { status: supported, since: "85" }
  - subject: format:jxl
    support:
      chrome:  { status: unsupported, notes: "removed in 110, behind flag before" }
      safari:  { status: supported, since: "17.0" }
      firefox: { status: partial, notes: "behind flag" }
sources: [ref:caniuse-avif, ref:caniuse-jxl]
reviewedAt: "2026-07-30"
```

- `status` ∈ `supported | partial | unsupported | unknown`
- `since` 为环境版本字符串；`partial` 必须写 `notes` 说明范围
- `support[env].encode`（可选）记录**编码**支持，与顶层 `status`（**解码/显示**）语义分离：
  浏览器能解码某格式不代表 canvas 能编码它（如 chrome 可解码 AVIF，但 `canvas.toBlob('image/avif')`
  会静默回退为 PNG）。`encode` 与 `status` 同形（`status` 枚举 + 可选 `since`/`notes`，`partial` 必须写 `notes`），
  但不再嵌套 `encode`。目前仅对运行时探测覆盖的 5 个格式（jpeg/png/webp/avif/gif）填写 encode 列，
  作为 open 侧 `FormatSupportProbe` 的同语义双向守卫；其余格式保持解码-only。

```yaml
  - subject: format:avif
    support:
      chrome: { status: supported, since: "85", encode: { status: unsupported, notes: "canvas 无 AVIF 编码器；toBlob('image/avif') 回退为 PNG。" } }
```

---

## 5. benchmarks（`schemas/benchmark.schema.json`）

**CI 自动生成，人工不编辑**。文件：`data/benchmarks/<suite>-<date>.json`。

```json
{
  "id": "benchmark:image-compress-2026-07",
  "version": "1.0.0",
  "suite": "image-compress",
  "runner": {
    "engine": "@lokvis/engine-image",
    "engineVersion": "0.8.1",
    "environment": "chromium-headless-138",
    "hardwareClass": "github-actions-ubuntu-24"
  },
  "corpus": { "name": "lokvis-corpus-v1", "imageCount": 40, "sourceRef": "ref:lokvis-corpus-v1" },
  "results": [
    {
      "operation": "convert",
      "from": "format:png",
      "to": "format:webp",
      "quality": 80,
      "metrics": {
        "avgCompressionRatio": 0.34,
        "avgEncodeMs": 118,
        "p95EncodeMs": 240,
        "avgSsim": 0.982
      }
    }
  ],
  "generatedAt": "2026-07-28T03:00:00Z",
  "sources": ["ref:lokvis-benchmark-pipeline"],
  "reviewedAt": "2026-07-28"
}
```

- 必须完整记录 runner 环境，保证可复现与可对比
- 语料集（corpus）版本化并在 references 登记

---

## 6. taxonomy（`schemas/taxonomy.schema.json`）

受控词表，每表一个文件：`data/taxonomy/<slug>.yaml`。

```yaml
id: taxonomy:feature-keys
version: 1.0.0
terms:
  - key: alpha
    label: Alpha channel
    definition: "Per-pixel transparency support."
  - key: animation
    label: Animation
    definition: "Multiple frames in a single file."
sources: [ref:lokvis-editorial]
reviewedAt: "2026-07-30"
```

首版词表：`domains`、`feature-keys`、`env-keys`、`platform-categories`。
词条只增不删；废弃走 `deprecated: true` 标记。

---

## 7. references（`schemas/reference.schema.json`）

来源登记表：`data/references/<slug>.yaml`。

```yaml
id: ref:caniuse-avif
title: "Can I use — AVIF image format"
url: https://caniuse.com/avif
publisher: caniuse.com
license: CC BY 4.0
accessedAt: "2026-07-30"
kind: dataset                 # spec | official-doc | dataset | internal
```

- 所有模块的 `sources` 必须指向此处登记的 ID，CI 校验
- `kind: internal` 仅限自产数据（benchmark pipeline、编辑部定义）

---

## 8. CI 校验规则清单

1. 每个 YAML/JSON 通过对应 JSON Schema 校验
2. `id` 与文件路径一致（`data/formats/webp.yaml` ↔ `format:webp`）
3. 所有交叉引用（`format:*`、`ref:*`、taxonomy 键）存在性校验
4. `sources` 非空且全部可解析
5. `reviewedAt` 距今超过 12 个月的记录产出 stale 报告（warning，不阻塞）
6. 禁止字段黑名单：`recommended`、`bestFor`、`shouldUse` 等观点性键名（Facts-only 静态守卫）
