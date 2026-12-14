# 一二布布 · 圣诞木屋星光八音盒 — 项目交接文档

> **项目根目录**：`c:\Users\胡烁\Documents\GoogleGemini`  
> **线上访问地址**：`https://yierbubu1225.xyz` / `https://www.yierbubu1225.xyz`  
> **Cloudflare Worker 名称**：`yier-bubu-christmas`（Workers Static Assets）  
> **最后同步时间**：2026-12-14（含最新 Codex 手机端布局、清屏与围巾进度条更新）

---

## 一、核心目录与文件位置总览

### 1. 线上生产发布目录：`dist/`（Cloudflare 部署源）
所有通过 `npx wrangler deploy` 发布到 `https://yierbubu1225.xyz` 的文件均位于 `c:\Users\胡烁\Documents\GoogleGemini\dist\`。

| 路径 | 大小 | 说明 |
| :--- | :---: | :--- |
| `dist/index.html` | 408.5 KB | **核心主页面（单页完整 Web3D 应用）**，包含完整 CSS、HUD、Three.js 3D 圣诞木屋、11,200 粒子圣诞树、雪橇轨道、照片墙、Web Audio 八音盒、手势识别与围巾/雪地进度条 |
| `dist/_headers` | 0.3 KB | Cloudflare 静态资源响应头配置 |
| `wrangler.jsonc`（根目录） | 0.1 KB | Cloudflare Workers 部署配置（指向 `./dist`） |

#### 1.1 静态图片与语音资源：`dist/assets/`
| 路径 | 说明 |
| :--- | :--- |
| `dist/assets/yier_bubu_wreath.png` | 左上角品牌名片的一二布布圣诞花环贴图（164.4 KB） |
| `dist/assets/loader_yier_sleigh.png` | 加载页精抠透明「一二开雪橇」贴图（44.5 KB） |
| `dist/assets/loader_bubu_chase.png` | 加载页精抠透明「布布追雪橇」贴图（15.7 KB） |
| `dist/assets/wood_floor.jpg` | 室内胡桃木地板 PBR 纹理（55.4 KB） |
| `dist/assets/nono_avatar.jpg` | 辅助头像素材（20.3 KB） |
| `dist/assets/photos/p01.jpg` ~ `p10.jpg` | 默认 10 张一二布布圣诞回忆照片（同时映射到螺旋轨道卡片与室内 5 个欧式金框挂画） |
| `dist/assets/voices/*.wav` | 角色与场景交互语音包（19 个 `.wav`，旧版备份在 `dist/assets/voices/previous-version/`） |

#### 1.2 3D 模型资源：`dist/models/`
| 路径 | 大小 | 说明 |
| :--- | :---: | :--- |
| `dist/models/yier-cartoon-panda.glb` | 5.76 MB | 主场景「一二」新版 3D 模型（`dist/index.html` 在用） |
| `dist/models/bubu.glb` | 4.63 MB | 主场景「布布」3D 模型（`dist/index.html` 与水晶球页在用） |
| `dist/models/sleigh-christmas.glb` | 4.44 MB | 主场景新版圣诞雪橇 3D 模型（`dist/index.html` 在用） |
| `dist/models/bookshelf.glb` | 3.22 MB | 圣诞装饰书架 3D 模型（经 `@gltf-transform/cli` 减面） |
| `dist/models/sheet1.glb` | 3.89 MB | Tripo 四合一家居软装包 1（双吊灯、茶几、落地灯等） |
| `dist/models/sheet2.glb` | 3.41 MB | Tripo 四合一家居软装包 2（壁炉、沙发、书桌、台灯等） |
| `dist/models/sheet3.glb` | 2.45 MB | Tripo 四合一家居软装包 3（欧式金框画框、圣诞摆设等） |
| `dist/models/yier_panda.glb` | 5.81 MB | 衍生水晶球页 `crystal_globe_three.html` 使用的一二模型 |

> 已清理不再使用的旧版 `dist/models/yier.glb` 与 `dist/models/sleigh.glb`（原文件仍保留在根目录 `models/` 作为备份）。

#### 1.3 本地自托管前端库：`dist/libs/`（零外链，国内直连）
| 路径 | 说明 |
| :--- | :--- |
| `dist/libs/three.min.js` | Three.js 核心库（589.3 KB） |
| `dist/libs/GLTFLoader.js` | GLB 模型加载器（94.3 KB） |
| `dist/libs/cannon-es.js` | 物理引擎库（水晶球/衍生实验用，338.1 KB） |

#### 1.4 本地自托管 MediaPipe 手势识别：`dist/mediapipe/`（零外链，国内直连）
为绕过 Cloudflare 单文件 5 MB 限制，`.wasm` 已切分为 `.p1` / `.p2` 分片，运行时在前端通过 `Blob` 自动拼接还原：
- `dist/mediapipe/hands.js`、`hands.binarypb`、`hand_landmark_lite.tflite`
- `dist/mediapipe/hands_solution_packed_assets.data`（4.13 MB）及 `_loader.js`
- `dist/mediapipe/hands_simd.wasm.p1` / `.p2`（各 2.87 MB）
- `dist/mediapipe/hands_nosimd.wasm.p1` / `.p2`（各 2.82 MB）
- `dist/mediapipe/hands_solution_simd_wasm_bin.js` / `hands_solution_wasm_bin.js`

#### 1.5 同目录衍生子项目（水晶球 / 角色工作室）
位于 `dist/` 内的独立实验/衍生页面与模块（不影响 `dist/index.html`）：
- `dist/crystal_globe_three.html`、`dist/yier_bubu_crystal_globe.html`、`dist/yier_bubu_crystal_globe_v1.html`
- `dist/bear_studio.html`
- 模块脚本：`dist/bear-legs.js`、`dist/bear-motion.js`、`dist/bear-surface.js`、`dist/globe-*.js`

---

### 2. 工作区根目录其他文件：`c:\Users\胡烁\Documents\GoogleGemini\`

| 文件/目录 | 说明 |
| :--- | :--- |
| `yier_bubu_christmas.html` | 早期离线单文件版本（可双击 `file://` 打开，需配合根目录 `libs/`、`models/`、`assets/`；最新功能迭代均在 `dist/index.html`） |
| `christmas_particle_tree.html` | 初版纯粒子圣诞树原型 |
| `models/bears_glb_bundle.js`、`furniture_glb_bundle.js` | 早期离线内联 Base64 模型包（各约 22 MB，仅离线版使用，勿放入 `dist/`） |
| `local_demo_server.mjs` / `christmas_recording_server.mjs` | 本地演示 / 录屏用 Node 静态服务脚本 |
| `启动录屏演示.bat` / `启动圣诞树录制.bat` | Windows 一键启动本地服务批处理 |
| `douyin_*.mp4`、`一二布布圣诞树.mp4`、`一二布布首发/` | 抖音宣发录屏成品视频与封面海报素材 |
| `wechat_chat_generator.html`、`yier_bubu_ticket_generator.html` | 宣发配套聊天截图 / 圣诞车票生成器 |

---

## 二、当前线上版本核心功能清单（`dist/index.html`）

1. **动态加载小剧场**：奶油桃金绘本明信片画框，使用精抠透明原图「一二开雪橇 + 布布追赶」，加载 100% 时布布跃上雪橇并进入木屋。
2. **四幕「从暗到亮 · 从少到多」电影级入场秀（6 秒）**：暗夜孤星呼吸 → 彗星螺旋逐寸绘制三层霓虹光轨并 Q 弹唤醒粒子树、挂饰、10 张照片与礼物盒 → 树顶大星引爆并接力点亮全屋灯光 → 一二布布驾雪橇降落起点。
3. **四面全封闭 3D 圣诞木屋与软装**：11,200 粒子圣诞树、12 件 Tripo 3D 家具、5 个联动相册的欧式金框挂画、红绿丝绒流苏窗帘、窗外流星极光飘雪、实时 GLSL 壁炉火焰。
4. **多视角与穿梭特效**：支持全景、雪橇第一人称/跟车/侧翼/贴近视角、右键/滑块微调、穿过照片节点时的星光传送门特效、抵达树顶时两只小熊站上大星星庆祝。
5. **三页签光效调色 + 一键「🌙 关灯赏树」**：
   - `🎨 光效调色` 支持独立调节 **✨ 粒子**（颜色/光效/颗粒）、**💫 轨道**（颜色/亮度/外圈光晕）、**🕯️ 氛围光**（色调/亮度/曝光）；
   - `🌙 关灯赏树` 一键熄灭非树光源（保留壁炉暖微光与树心漫射光 + 拉绳开关音效）。
6. **21 关键点 MediaPipe AI 手势交互**：支持 `🖐️ 张开手掌`（巡航）、`✊ 握拳`（刹车）、`✌️ 比耶`（烟花比心）、`☝️ 食指`（控雪橇）、`👍 竖大拇指`（切视角），手机横屏自动校正摄像头角度。
7. **最新手机端布局、清屏与围巾进度条更新（Codex 最新迭代）**：
   - **竖屏布局**：功能按钮拆分到左右两侧，缩小按钮与字号，保留「氛围」「漫游」「互动」分类标签；
   - **横屏布局**：氛围与漫游工具在顶部居中排布，手势、相册和音效放在右侧；窄横屏自动利用名片下方的整行空间；
   - **一键清屏**：点击右上角「清屏」隐藏所有界面控件，再次点击方形图标即可恢复；
   - **围巾进度条**：修复两侧流苏和雪橇滑块被裁切的问题；竖屏隐藏两端文字让轨道更宽，横屏保留「启程雪夜」和「树顶星芒」。

---

## 三、部署方式与注意事项

### 1. Cloudflare 线上信息
- **Account ID**：`31c5ec26294e9c1902f877940a8ec019`
- **Zone ID (`yierbubu1225.xyz`)**：`af8e1a7f21b07c9c32f9da176fcd1959`
- **Worker 名称**：`yier-bubu-christmas`
- **配置文件**：`c:\Users\胡烁\Documents\GoogleGemini\wrangler.jsonc`

### 2. 发布命令（Windows PowerShell 5.1）
```powershell
cd "c:\Users\胡烁\Documents\GoogleGemini"
$env:CLOUDFLARE_API_TOKEN = '<你的_CLOUDFLARE_API_TOKEN>'
npx wrangler deploy
```

### 3. 关键避坑清单（交接必读）
1. **Cloudflare 单文件大小注意**：发布 `dist/` 时尽量控制单文件体积，定期清理无用 `.glb` 模型以加快上传与访问速度。
2. **国内直连零外链**：所有 JS 库、MediaPipe 模型/WASM、GLB 与贴图均自托管在 `dist/`，请勿引入 Google Fonts、jsDelivr、unpkg 等国内不稳定的外部 CDN。
3. **iOS 微信/抖音强制横屏 WebGL 层级**：`#stage-16x9.mobile-landscape` 下所有悬浮 UI 必须保留 `transform: translate3d(..., 10px)`，否则 iOS WebKit 会将旋转后的 WebGL 画布盖在 UI 按钮上方。
4. **GLSL 跨平台安全**：自定义 Shader 中切勿向 `pow(x, y)` 传入可能为负数的 `x`（Windows ANGLE 会渲染黑块）。
5. **修改前语法校验**：`dist/index.html` 体积较大，改动 `<script>` 后建议先用 `node --check` 校验提取出的脚本再部署。
