<!-- 检查单依据 CONTRIBUTING.md §提交流程；CI 会自动校验其中阻塞项 -->

## 变更摘要

<!-- 一句话说明本 PR 改了什么数据/规则，为什么 -->

## Facts-only 检查单

- [ ] 是事实而非观点/建议（无 `recommended` / `bestFor` / `shouldUse` / `preferred` / `avoid` / `advice` 等语义键）
- [ ] `sources` 指向 S1–S4 级来源，且已在 `data/references/` 登记
- [ ] taxonomy 键均已存在（新键需先提独立 taxonomy 变更 PR）
- [ ] platform 规格变更已递增 `specVersion` 并追加 `changelog` 条目
- [ ] `reviewedAt` 已更新为当日（ISO 8601，如 `2026-07-30`）

## 来源登记

<!-- 新增/修改的来源在此列出，便于 reviewer 比对。示例：
- S2 Instagram Help — <https://help.instagram.com/...>（accessedAt: 2026-07-30）
-->

## 本地校验

- [ ] `pnpm validate` 通过（schema + 交叉引用 + Facts-only 守卫）
- [ ] `pnpm build` 通过（packages/ 生成无错）

## 备注（可选）

<!-- 关联 issue、跨仓 PR、回滚策略等 -->
