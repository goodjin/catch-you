# Changelog - 20260101-08-fix-resource-tabs-rendering

## 任务描述
修复点击历史记录或链接时，资源列表内容不显示的问题（白屏但背景色正常）。

## 修改内容
### client
- `client/src/components/resources/ResourceTabs.tsx`:
  - 修复了 `filteredResources` 变量未定义就使用的引用错误。
  - 添加了 `filteredResources` 的 `useMemo` 定义，根据当前激活的标签页（links/images/videos）返回对应的过滤后的资源列表。

## 验证结果
- 修复后，`ResourceTabs` 组件能够正确获取并渲染资源列表。
- 点击历史记录时，由于 `pageInfo` 被正确设置且 `ResourceTabs` 逻辑修复，内容能够正常展示。
- 地址栏同步逻辑保持正常。
