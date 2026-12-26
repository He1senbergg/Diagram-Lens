# Diagram Lens for GitHub

在 GitHub 上原地放大流程图。阅读长图时可以拖动和缩放，按 Esc 就回到正文。适用于 github.com 上的公开和私有仓库。

[下载 Chrome 扩展 ZIP](https://github.com/He1senbergg/Diagram-Lens/releases/latest/download/Diagram-Lens.zip) · [版本记录](https://github.com/He1senbergg/Diagram-Lens/releases) · [English](#english)

## 安装

1. 将上方 ZIP 解压到固定目录，确认里面有 `manifest.json` 和 `lens.js`。
2. 在 Chrome 133 或更高版本打开 `chrome://extensions/`，开启「开发者模式」，点「加载未打包的扩展程序」，选择解压目录。
3. 刷新已经打开的 GitHub 标签页。保留解压目录，升级时覆盖该目录，再点扩展卡片的重新加载按钮。

也可以克隆本仓，直接加载 [extension/](extension/)。无需构建或登录其他服务。[Chrome 官方安装说明](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)

## 试一试

点击下面的 SVG。试着将鼠标移到分支节点上，滚动滚轮，然后按住鼠标拖动。双击可重新显示整张图。

<p align="center"><picture><img src="example.svg" width="640" alt="示例图 · 从草稿到发布"></picture></p>

GitHub 原生 Mermaid 图使用图旁的「⤢ 放大」按钮。展开下面的示例即可体验。

<details>
<summary>试用原生 Mermaid 图</summary>

```mermaid
flowchart TD
    A[Draft] --> B[Review]
    B --> C{Ready?}
    C -->|Yes| D[Publish]
    C -->|No| E[Revise]
    E --> B
```

</details>

| 操作 | 效果 |
| --- | --- |
| 滚轮 | 以指针为中心缩放 |
| 按住拖动 | 移动放大后的图 |
| + / − | 放大或缩小 |
| 双击 / 0 | 适应窗口 |
| 1:1 按钮 | 原始尺寸 |
| Esc | 关闭弹窗 |

## 范围和隐私

内容脚本匹配 `https://github.com/*`，具备操作该站页面内容的能力。它在仓库 Markdown 中复用现有图片和 GitHub 的 Mermaid 渲染框架，不读取跨域框架内容。无需令牌，无后台进程、遥测、持久存储或外部渲染服务。

普通插图也可以放大。小于 80 像素宽或 60 像素高的图片、普通文档链接和带修饰键的点击保留原行为。GitHub Enterprise Server 自托管域名和独立原图域名不在匹配范围内。GitHub 改动页面结构时，Mermaid 按钮可能需要适配。

## 开发与分发

扩展运行时只需要两个文件。测试使用 Node.js、Playwright 和本机 Google Chrome，在模拟页面中拦截网络请求。打包使用 Python 3，输出目录须存在，已有同名文件时停止。

```sh
npm install --no-save --package-lock=false playwright
node test.cjs
python package.py .
```

## English

Open diagrams in place on GitHub. [Download the ZIP](https://github.com/He1senbergg/Diagram-Lens/releases/latest/download/Diagram-Lens.zip), extract it, then use **Developer mode → Load unpacked** at `chrome://extensions/` in Chrome 133+. Keep the folder and reload your GitHub tabs.

Click a large Markdown image or use the expand button beside a native Mermaid diagram. Zoom with the wheel, drag to pan, double-click to fit, and press Esc to return. The extension runs on github.com, uses the existing media elements, and has no background service or analytics. This independent project is not affiliated with GitHub.

## License

Copyright (c) 2026 He1senbergg. [MIT + No Capture License (MITNC-1.1)](LICENSE) · [中文参考译本](LICENSE.zh-CN.md)

本项目采用源码可见许可，非标准 MIT 或 OSI 认可的开源许可。使用和再分发请遵循英文许可全文，包括声明保留和排除条款。Source available, not OSI-approved open source.
