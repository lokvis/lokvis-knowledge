# lokvis-knowledge

> **Lokvis Product Knowledge Graph** — machine-consumable structured facts
> about file formats, platform specs, compatibility, and benchmarks.
> Data licensed under [CC BY 4.0](LICENSE).

回答 "What do we know"。本仓只存可验证的客观事实（Facts）；
观点与建议（Opinion/Recommendation）属于 lokvis-cloud。
架构背景见 [`docs/00-project-design.md`](docs/00-project-design.md)。

## 模块

| 模块 | 内容 | npm 包 |
|---|---|---|
| `data/formats/` | 文件格式的客观属性 | `@lokvis/data-formats` |
| `data/platforms/` | 平台官方规格（带 specVersion） | `@lokvis/data-platforms` |
| `data/compatibility/` | 格式 × 环境支持矩阵 | `@lokvis/data-compatibility` |
| `data/benchmarks/` | CI 自动生成的基准数据 | `@lokvis/data-benchmarks` |
| `data/taxonomy/` | 受控词表 | `@lokvis/data-taxonomy` |
| `data/references/` | 来源登记（打包进各数据包） | — |

## 使用

```bash
npm install @lokvis/data-formats
```

```js
import formats from '@lokvis/data-formats';
// { module: 'formats', version, records: [...], references: [...] }
```

## 开发

```bash
pnpm install
pnpm validate   # schema + 交叉引用 + Facts-only 校验
pnpm build      # 构建 packages/*/dist JSON bundle
```

发布：打 `v*` tag 触发 GitHub Release 与 npm 发布（五包同版本）。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。核心准入标准只有一条：
**该条目是否为可由来源验证的客观事实？**
