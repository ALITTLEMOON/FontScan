# FontScan

FontScan 是一个 Photoshop CEP/CSXS 面板，用来扫描当前 PSD 文档中的文本图层字体，并辅助复制字体名称或导出本机可找到的字体文件。

> 注意：这是 Photoshop CEP 扩展，不是 UXP 插件。

## 功能

- 扫描当前 Photoshop 文档中的文本图层字体
- 显示字体所在图层状态：可见、隐藏、混合、缺失
- 支持点击字体名复制单个字体名
- 支持一键复制全部字体名和扫描日志
- 支持导出本机字体目录中可匹配到的字体文件
- 导出时显示进度、用时和较慢步骤提示
- 对过宽的字体匹配做保护，避免误导出大量无关字体

## 适用环境

- Windows
- Adobe Photoshop with CEP/CSXS support
- 已启用 Photoshop 扩展面板加载

导出功能依赖 Windows PowerShell，并主要扫描以下字体目录：

- `C:\Windows\Fonts`
- `%LOCALAPPDATA%\Microsoft\Windows\Fonts`

Photoshop 能使用的 Adobe Fonts、云字体或应用内部字体，不一定能在这些目录中找到可复制的字体文件。

## 测试环境

本插件已在以下环境测试：

- Windows 10 专业版 22H2（Build 19045.6216）
- Adobe Photoshop 26.0.0
- CEP/CSXS 7.0+
- Windows PowerShell 5.1

测试内容：

- 扫描 PSD 文档中的文本图层字体
- 识别可见、隐藏、混合、缺失状态
- 复制字体列表和扫描日志
- 导出本机可匹配到的字体文件

其他 Photoshop/Windows 版本未完整测试，欢迎提交 issue 反馈。

## 已知限制

- 导出功能目前主要支持 Windows。
- Adobe Fonts、云字体或 Photoshop 内部字体可能无法导出真实字体文件。
- 导出过程中请保持面板展开，收起选项卡可能导致进度暂停。
- 字体文件导出前请确认字体授权。

## 安装

1. 下载或克隆本仓库。
2. 将整个 `FontScan` 文件夹放到 Photoshop CEP 扩展目录。

常见目录：

```text
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\
```

或用户目录：

```text
%APPDATA%\Adobe\CEP\extensions\
```

3. 如果 Photoshop 没有显示未签名扩展，需要允许调试扩展。

可在注册表中创建或设置：

```text
HKEY_CURRENT_USER\Software\Adobe\CSXS.7
PlayerDebugMode = 1
```

不同 Photoshop 版本可能使用 `CSXS.8`、`CSXS.9`、`CSXS.10` 等键名。

4. 重启 Photoshop，在菜单中打开扩展面板。

## 使用

1. 在 Photoshop 中打开 PSD 文件。
2. 打开 FontScan 面板。
3. 点击“扫描字体”。
4. 查看字体列表。
5. 如需导出，选择导出目录后点击“导出字体”。

导出过程中请保持面板展开。CEP 面板在收起或切换时可能会暂停前端轮询，影响导出体验。

## 字体导出说明

FontScan 只会复制本机能找到的字体文件。以下情况可能无法导出：

- 字体来自 Adobe Fonts 或云端激活
- 字体由 Photoshop 或 Adobe 应用内部提供
- 字体文件名和 PostScript 名称差异过大
- 字体授权不允许复制或分发

请在导出和分享字体文件前确认字体授权。FontScan 不会改变字体授权状态。

## 版本命名

本项目使用语义化版本号：

```text
MAJOR.MINOR.PATCH
```

- `MAJOR`：不兼容的结构或使用方式变化
- `MINOR`：新增功能
- `PATCH`：修复问题或小优化

当前公开版本为 `v1.0.0`。

## 开发

项目结构：

```text
CSXS/manifest.xml      CEP 扩展清单
index.html             面板结构
style.css              面板样式
main.js                面板主逻辑
jsx/scanner.jsx        ExtendScript 辅助脚本
js/libs/CSInterface.js Adobe CEP 接口库
icons/                 面板图标
```

基础检查：

```bash
npm run check
```

## 许可证

本项目使用 MIT License。详见 [LICENSE](LICENSE)。

