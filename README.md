# Zhihu Retro Cleaner

<div align="center">

![Version](https://img.shields.io/badge/version-1.3.15-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Chrome%20%7C%20Edge-purple)

**重构知乎为复古扁平单列布局，并拦截广告。**

*Restructure Zhihu into a retro flat single-column layout and block ads.*

[English](#features) | [中文](#功能特性)

</div>

---

## ✨ Features / 功能特性

- **🎨 Retro Flat Design** — 温暖的米色背景，简洁的卡片设计，优雅的圆角与阴影
- **📰 Single Column Layout** — 单列阅读体验，专注内容本身
- **🚫 Ad Blocking** — 智能拦截知乎各类广告与推广内容
- **🌊 Immersive Mode** — 隐藏侧边栏与多余导航，沉浸式阅读
- **⚙️ Customizable** — 右下角设置面板，自由切换沉浸模式与广告拦截
- **📱 Responsive** — 适配桌面与移动端屏幕

---

## 📸 Screenshots / 截图

<div align="center">
<!-- Place your screenshots here -->
<img src="screenshots/feed.png" width="48%" alt="Feed Page">
<img src="screenshots/article.png" width="48%" alt="Article Page">
</div>

---

## 🚀 Installation / 安装方式

### Load in Developer Mode / 开发者模式加载

1. Clone or download this repository
2. Open Chrome/Edge and navigate to `chrome://extensions/` (or `edge://extensions/`)
3. Enable **Developer mode** (开发者模式)
4. Click **Load unpacked** (加载已解压的扩展程序)
5. Select the project folder

### Build from Source / 从源码构建

```bash
# Clone the repository
git clone https://github.com/yourusername/zhihu-retro-cleaner.git
cd zhihu-retro-cleaner

# Build the extension package
bash build.sh
# Output: zhihu-retro-reader-v1.3.15.zip
```

---

## 📁 Project Structure / 项目结构

```
zhihu-retro-cleaner/
├── manifest.json      # Extension manifest (Manifest V3)
├── content.js         # Content script — layout & ad blocking logic
├── style.css          # Styles — retro flat theme
├── icon16.png         # Extension icon (16x16)
├── icon48.png         # Extension icon (48x48)
├── icon128.png        # Extension icon (128x128)
├── build.sh           # Build script (zip package)
└── package.sh         # Legacy package script
```

---

## 🎯 Features Detail / 功能详情

### Supported Pages / 支持的页面

| Page Type | URL Pattern | Layout |
|-----------|-------------|--------|
| 首页 Feed | `zhihu.com/`, `zhihu.com/follow`, `zhihu.com/hot` | 单列卡片流 |
| 问题页 Question | `zhihu.com/question/*` | 单列问答 |
| 回答页 Answer | `zhihu.com/answer/*` | 单列问答 |
| 专栏文章 Article | `zhuanlan.zhihu.com/p/*` | 单列文章 |
| 个人主页 Profile | `zhihu.com/people/*` | 单列资料 |
| 搜索结果 Search | `zhihu.com/search` | 单列结果 |
| 设置页 Settings | `zhihu.com/settings`, `zhihu.com/recent` | 单列设置 |

### Ad Blocking / 广告拦截

- 移除信息流中的广告卡片
- 拦截回答/文章底部的"感兴趣"推广
- 隐藏 MCN 联盟卡片
- 清除商业推广内容
- 支持文本识别、属性识别、链接识别多维度检测

### Control Panel / 控制面板

点击右下角齿轮图标 ⚙ 打开设置面板：

- **沉浸模式 (Immersive Mode)** — 隐藏侧边栏、推荐、热搜等干扰元素
- **广告拦截 (Ad Blocking)** — 开关广告拦截功能

设置通过 `localStorage` 与 `chrome.storage.sync` 保存，支持**跨设备同步**。

---

## 🛠 Technical Details / 技术细节

- **Manifest V3** — 使用最新 Chrome 扩展标准
- **Pure JavaScript** — 无外部依赖，原生 DOM 操作
- **MutationObserver** — 动态监听页面变化，支持 SPA 路由
- **CSS Variables** — 主题色通过 CSS 变量统一管理
- **Debounced Events** — 滚动与 DOM 变化防抖，保证性能
- **Accessibility** — 支持键盘导航、ARIA 属性、焦点管理

### Color Palette / 色彩方案

```css
--tabbit-body-bg: #EAE5D9;    /* 温暖的米色背景 */
--tabbit-card-bg: #F5F1E6;    /* 卡片背景 */
--tabbit-title:   #2C2C2C;    /* 主标题色 */
--tabbit-secondary: #737373;  /* 次要文字 */
```

---

## 🤝 Contributing / 欢迎贡献

欢迎提交 Issue 和 Pull Request！

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License / 许可证

MIT License — see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments / 致谢

- Inspired by the clean reading experience of early internet
- Built with ❤ for Zhihu readers who value content over clutter

---

<div align="center">

**Star this repo if you find it useful!** ⭐

</div>
