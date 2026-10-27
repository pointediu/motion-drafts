# dooo0t 个人页头部动效

[打开在线演示](https://pointediu.github.io/dooo0t-profile-header-motion/)。在手机画面中滚动、拖动侧边进度条，或点击“播放过渡”。

## 动效参数

- 网格在滚动进度 3–25% 先淡出。
- 彩色色块在 25–80% 同步以自身中心为锚点缩放，峰值 108%。
- 头像从 80 px 连续缩至 42 px，同时移动到右上角。
- 松手后以 55% 为阈值吸附到展开或收起态。
- 头部白色遮罩在 55–80% 显现，收起后覆盖从下方滚过的内容。
- “播放过渡”用 0.9 秒展示完整过程；手势操作时由滚动位置驱动。

`index.html` 与图片文件构成网页。SwiftUI 版本使用 [ProfileHeaderTransition.swift](ProfileHeaderTransition.swift) 和 [SwiftUI 素材包](SwiftUI-assets.zip)：解压后，将 `outputs/profile-header-demo/SwiftUI/Assets.xcassets` 与 Swift 文件一起加入 iOS 17 或更新版本的 Xcode App target。
