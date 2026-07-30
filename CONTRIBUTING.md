# Contributing to lokvis-knowledge

lokvis-knowledge 只存 **machine-consumable 的结构化事实（Facts）**。
铁律：**Knowledge 存 Facts，Cloud 出 Opinion。**

- ✅ "AVIF supports an alpha channel"（可验证事实）
- ❌ "Shopify should use AVIF"（观点/建议 → 属于 lokvis-cloud Recommendation）
- ❌ SEO 文案、教程、FAQ、Guide、营销内容

完整设计见 [`docs/00-project-design.md`](docs/00-project-design.md)，
字段规范见 [`docs/01-schema-spec.md`](docs/01-schema-spec.md)，
来源分级与流程见 [`docs/02-data-pipeline.md`](docs/02-data-pipeline.md)。

## 提交流程

1. 确认条目为「可由来源验证的客观事实」。
2. 编写/修改 `data/**/*.yaml`，本地运行：

   ```bash
   pnpm install
   pnpm validate
   ```

3. 提交 PR，完成以下检查单（PR 模板）：

   - [ ] 是事实而非观点/建议（无 recommended/bestFor/shouldUse 等语义）
   - [ ] `sources` 指向 S1–S4 级来源，且已在 `data/references/` 登记
   - [ ] taxonomy 键均已存在（新键需先提 taxonomy 变更）
   - [ ] platform 规格变更已递增 `specVersion` 并追加 `changelog`
   - [ ] `reviewedAt` 已更新为当日

4. CI 自动校验（schema、ID↔文件名一致性、交叉引用、禁用观点键）。
5. 至少 1 名 maintainer 核对来源后合并。

## 数据来源分级

| 级别 | 来源 | kind |
|---|---|---|
| S1 | 官方规范/标准组织（W3C、ISO、ITU） | `spec` |
| S2 | 平台官方文档 | `official-doc` |
| S3 | 权威数据集（caniuse、MDN BCD） | `dataset` |
| S4 | Lokvis 自产（benchmark pipeline） | `internal` |

不接受论坛帖子、博客转述、AI 生成内容作为唯一来源。

## 记录维护规则

- ID 一经发布永不更名；更名走 `aliases` 字段。
- 记录只弃用不删除（taxonomy 词条用 `deprecated: true`）。
- `data/benchmarks/` 由 CI 机器人 PR 生成，请勿手工编辑。
