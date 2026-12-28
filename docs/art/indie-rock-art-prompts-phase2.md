# Stay for the Encore · 独立摇滚 Phase 2 美术资产扩展提示词包（GPT 6.3 Astra 专用）

> **定位与范围**：本文档承接 Phase 1（73 张核心独立摇滚资产，见 `output/imagegen/indie-rock/`）的成熟画风与导出规范，面向 **GPT 6.3 Astra** 图像生成管线提供完整的 **Phase 2 扩展提示词包**，共计 **129 张** 高完成度独立摇滚视觉资产（全部剔除 Pop / Punk / Metal 独占内容，专注当代华语独立摇滚世界观）。
>
> 与 Phase 1 合并后，全游戏将拥有 **202 张** 风格高度统一的独立动画电影级原画资产。

---

## 目录与总览表

| 批次 | 优先级 | 模块 | 数量 | 目标画幅 / 主图尺寸 | 多尺寸衍生导出 | 目标部署路径 |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Batch 2A-1** | P0 | 社交分享 / 首页主视觉 OG Hero | 1 | ~1.91:1 · `1200×630` PNG | 仅主图 PNG | `public/og.png` |
| **Batch 2A-2** | P0 | 一级场地专属场景（`venues.ts`） | 3 | 16:10 · `1536×960` WebP | `-512.webp` (`512×320`) | `public/assets/venues/level-1-<id>.webp` |
| **Batch 2A-3** | P0 | 乐器与设备静物（`career.ts`） | 12 | 1:1 · `1024×1024` WebP | `-512.webp` / `-256.webp` | `public/assets/equipment/<id>.webp` |
| **Batch 2A-4** | P0 | Live 现场安可与互动高光（`liveMoments.ts`） | 6 | 16:9 · `1536×864` WebP | `-512.webp` (`512×288`) | `public/assets/live/<slug>.webp` |
| **Batch 2B-1** | P1 | 时代写实事件专属图（`eraRealismEvents.ts` 全 24 件） | 24 | 16:9 · `1536×864` WebP | `-512.webp` (`512×288`) | `public/assets/events/special/<event-id>.webp` |
| **Batch 2B-2** | P1 | 基础与早中期月度事件专属图（`events.ts` 未配图 32 件） | 32 | 16:9 · `1536×864` WebP | `-512.webp` (`512×288`) | `public/assets/events/special/<event-id>.webp` |
| **Batch 2B-3** | P1 | 中后期转折与特殊结局事件专属图（`events.ts` 未配图 14 件） | 14 | 16:9 · `1536×864` WebP | `-512.webp` (`512×288`) | `public/assets/events/special/<event-id>.webp` |
| **Batch 2C** | P1 | 18 位角色「舞台演出 / 高光神态」第二套立绘 | 18 | 1:1 · `1024×1024` WebP | `-512.webp` / `-256.webp` | `public/assets/portraits/stage/<id>-stage.webp` |
| **Batch 2D-1** | P2 | 扩展诗意无字独立黑胶封面底图 | 9 | 1:1 · `1024×1024` WebP | `-512.webp` / `-256.webp` | `public/assets/albums/indie/<slug>.webp` |
| **Batch 2D-2** | P2 | 特色机缘卡宣传单 / 情境插画（`surpriseActions.ts`） | 10 | 3:2 · `1536×1024` WebP | `-512.webp` (`512×341`) | `public/assets/surprises/<id>.webp` |
| **合计** | — | **Phase 2 全量扩展包** | **129** | — | — | — |

> **排除清单审计说明（独立摇滚唯一曲风原则）**：
> - `src/data/events.ts` 共 98 件事件：已剔除 6 件非独立摇滚曲风独占事件（`pop-chorus-challenge`、`pop-dance-remix`、`punk-benefit-show`、`punk-stage-barrier`、`metal-double-kick-clinic`、`metal-night-festival`），扣除 Phase 1 已配图的 22 件 `SPECIAL_EVENT_IDS`（12 角色专属 + 2 独立摇滚曲风 + 8 连续事件链），剩余 **70 件全部纳入 Batch 2B**，无一遗漏。
> - `src/data/liveMoments.ts` 共 16 件瞬间：已剔除 2 件朋克/金属独占瞬间（`stage-dive-chaos`、`metal-double-kick-duel`），从剩余独立摇滚可用瞬间中精选最具视觉代表性的 **6 件纳入 Batch 2A-4**。

---

## 一、Phase 1 实测验证的主风格锚点与绝对禁令（Master Style Anchor & Prohibitions）

以下英文段落为 Phase 1 实际产出 73 张高品质插画的**原样主风格锚点**，生成每一张 Phase 2 资产时均须**逐字追加**到对应单张场景提示词之后（自动化脚本可直接拼接下列常量）。

### 1.1 全局主风格锚点（`MASTER_STYLE_ANCHOR`）

```text
Art direction across the series: contemporary East Asian indie anime film key visual, confident slightly dry hand-drawn ink contours, editorial gouache scenery with distinct shapes and atmospheric depth, refined cel shading with painterly light. Subtle 35mm analog grain, deep charcoal-indigo shadows, sea-salt teal, cool cyan and warm tungsten amber, dusty off-white highlights, clean luminous colors. A drawn animation still throughout, no photography, no plastic CGI, no glossy gacha style or yellow sepia cast. Authentic lived-in materials, correctly built unbranded musical instruments, natural hands.
```

### 1.2 绝对禁令（`STRICT_PROHIBITIONS`）

```text
Strictly NO text, letters, legible writing, numbers, typography, brand marks, logos, watermarks, subtitles, UI, panels or borders. All paper, posters, equipment and displays must use blank areas or abstract marks only. Single image edge to edge.
```

### 1.3 分类构图后缀（按画面类型择一追加）

- **1:1 舞台立绘后缀（`PORTRAIT_STAGE_FRAMING`，用于 Batch 2C）**：
  ```text
  Distinct Chinese facial structure and eye shape. Preserve this exact character's face, hairstyle, age, signature outfit palette, and instrument identity from the Phase 1 reference portrait while transforming pose, expression, and lighting into an electrifying live concert stage peak. Include the entire hair silhouette with air above (around 10% headroom), face center near (50%,36%), shoulders and torso below. Center-crop safe for circular avatars. Pull the camera back slightly, a medium waist shot with the crown starting ONE TENTH of the way down from the top. Leave a plainly visible strip of illustrated stage background over the hair, keep eyes near a third down the image.
  ```
- **16:9 事件与 Live 场景安全裁切后缀（`SCENE_CROP_16_9`，用于 Batch 2A-4、Batch 2B）**：
  ```text
  Compose with the story and focal action inside the middle 72 percent of frame height to allow cropping a little of the top and bottom edges in the game.
  ```
- **3:2 机缘卡 / OG Hero 叠加留白后缀（`SCENE_OVERLAY_SAFE`，用于 Batch 2A-1、Batch 2D-2）**：
  ```text
  Leave foreground breathing space for overlays. Keep the principal subjects within the middle 65 percent of frame height, so they read well in a shallow horizontal crop.
  ```
- **1:1 设备静物与黑胶封面无框后缀（`SQUARE_FULL_BLEED`，用于 Batch 2A-3、Batch 2D-1）**：
  ```text
  Pure full-bleed edge-to-edge square illustration filling the entire frame; no vinyl sleeve mockup, no album packaging, no frame, no border, no white margin, no brand emblem on any surface.
  ```

### 1.4 Phase 1 质检避坑铁律（务必写入单轮生成检查清单）

1. **器材 100% 无商标**：音箱网布顶部、箱头面板、吉他琴头、底鼓鼓皮、监听音箱上绝对不能出现任何草写商标、徽章或字母；一旦误出，立刻以局部重绘抹除为纯素色面板或织物纹理。
2. **乐器结构严谨**：
   - 常规电吉他为 6 根弦、6 枚弦钮；常规 4 弦贝斯为 4 根弦、4 枚梅花弦钮；
   - **唐闻舟（`tang-wenzhou-stage`）专用哑光黑五弦贝斯**必须严格绘制 **5 根平行金属弦、5 琴桥鞍座与经典 4+1 布局的 5 枚梅花弦钮（左侧 4 枚、右侧 1 枚）**；
   - 合成器 / 键盘必须严格保持 **2 枚黑键 + 3 枚黑键交替** 的真实键盘排布；
   - 手指按弦、握鼓棒、触键均需自然五指解剖结构，绝不畸形或穿模。
3. **道具零文字与零数字**：墙上日历、体检报告、歌单、笔记本、乐刊小志、合同文件夹、外卖单、欠条、灯牌、手机屏幕、时钟表盘等道具，一律用**抽象色块、手绘线条、无字波形条、圈点记号**表现，严禁出现哪怕一个可读汉字、英文字母或阿拉伯数字。
4. **画面拒绝泛黄旧照片与塑料二次元**：保持 Phase 1 标志性的「海盐青绿（sea-salt teal）× 冷青（cool cyan）× 暖钨丝琥珀（warm tungsten amber）× 深炭靛蓝暗部（deep charcoal-indigo shadows）」通透清亮色彩对比，杜绝廉价复古土黄滤镜（no yellow sepia cast）与高光塑料抽卡立绘感（no glossy gacha style）。

---

## 二、GPT 6.3 Astra 端到端批量生成与导出规范

为与 Phase 1（`output/imagegen/indie-rock/`）完全对齐，使前端与资源同步脚本可直接消费，Phase 2 执行目录与导出产物遵循如下约定：

### 2.1 输出目录结构

```text
output/imagegen/indie-rock-phase2/
├── originals/                         # GPT 6.3 Astra 原始高分辨率 PNG 归档（不提交到 git）
│   ├── og.png
│   ├── venues/level-1-*.png
│   ├── equipment/*.png
│   ├── live/*.png
│   ├── events/special/*.png
│   ├── portraits/stage/*-stage.png
│   ├── albums/indie/*.png
│   └── surprises/*.png
├── public/                            # 经裁切与多尺寸转码后的游戏上线就绪资产
│   ├── og.png                         # 1200×630 PNG
│   └── assets/
│       ├── venues/                    # 1536×960 .webp + 512×320 -512.webp
│       ├── equipment/                 # 1024×1024 .webp + 512×512 -512.webp + 256×256 -256.webp
│       ├── live/                      # 1536×864 .webp + 512×288 -512.webp
│       ├── events/special/            # 1536×864 .webp + 512×288 -512.webp
│       ├── portraits/stage/           # 1024×1024 .webp + 512×512 -512.webp + 256×256 -256.webp
│       ├── albums/indie/              # 1024×1024 .webp + 512×512 -512.webp + 256×256 -256.webp
│       └── surprises/                 # 1536×1024 .webp + 512×341 -512.webp
├── manifest.json                      # 与 Phase 1 同构的资产清单（含 sha256、宽高、字节数、prompt）
├── prompts.md                         # 实际投喂记录（含返修局部编辑指令）
└── index.html                         # 本地浏览与质检画廊页
```

### 2.2 精确像素与 WebP 转码规格表

| 资产类型 | 原生建议出图比例 | 主产出尺寸 | 衍生缩略图规格 | 编码参数 |
| :--- | :--- | :--- | :--- | :--- |
| OG Hero（`public/og.png`） | 16:9 / 1.91:1 | `1200×630` PNG（居中智能裁切） | 无 | PNG-24（压缩等级 9） |
| 1:1 方形（设备 / 舞台立绘 / 黑胶封面） | 1:1（≥1024px） | `1024×1024` `.webp` | `-512.webp` (`512×512`)、`-256.webp` (`256×256`) | WebP `quality=86, method=6` |
| 16:10 宽屏（一级场地） | 16:10（~1586×992） | `1536×960` `.webp` | `-512.webp` (`512×320`) | WebP `quality=86, method=6` |
| 16:9 宽屏（Live 瞬间 / 70 张事件） | 16:9（~1672×941） | `1536×864` `.webp` | `-512.webp` (`512×288`) | WebP `quality=86, method=6` |
| 3:2 宽屏（机缘卡插画） | 3:2（~1536×1024） | `1536×1024` `.webp` | `-512.webp` (`512×341`) | WebP `quality=86, method=6` |

### 2.3 `manifest.json` 条目数据结构（与 Phase 1 完全兼容）

```json
[
  {
    "id": 74,
    "phase2Id": "P2-001",
    "priority": "P0",
    "group": "2A-OG",
    "title": "社交分享与首页主视觉 OG Hero",
    "reference": null,
    "original": {
      "path": "originals/og.png",
      "width": 1672,
      "height": 941,
      "sha256": "<sha256>"
    },
    "variants": [
      {
        "path": "public/og.png",
        "width": 1200,
        "height": 630,
        "bytes": 620000,
        "sha256": "<sha256>"
      }
    ],
    "prompt": "<最终拼接后发送给 GPT 6.3 Astra 的完整英文提示词>"
  }
]
```

> **提示**：对于 **Batch 2C（18 张舞台高光立绘）**，调用 GPT 6.3 Astra 时务必将对应的 Phase 1 原图作为 **Reference Image 1** 传入（路径为 `output/imagegen/indie-rock/originals/portraits/player/<id>.png` 或 `candidates/<id>.png`），并在 `manifest.json` 的 `reference` 字段记录该路径，确保角色长相、发型、服饰配色与专属乐器 100% 延续！

### 2.4 推荐生成顺序与批处理节奏

1. **第一波（P0 · 22 张，Batch 2A）**：先产 `public/og.png`、3 张一级场地、12 张设备静物、6 张 Live 现场高光，立刻提升开局首页、场地选择、器材商店与现场演出的视觉完成度。
2. **第二波（P1 · 18 张，Batch 2C）**：趁角色一致性参考链最清晰时，逐个带入 Phase 1 角色原图生成 18 位角色舞台高光版立绘（每组 6 张检查一次脸部居中 `50% x / 36% y` 与约 `10%` 头顶留白）。
3. **第三波（P1 · 70 张，Batch 2B）**：按 `2B-1 时代写实 24 张` → `2B-3 中后期转折与特殊结局 14 张` → `2B-2 基础与早期月度事件 32 张` 分 3 轮批量跑完，每轮生成后统一扫一遍有无杂字、品牌标或畸形手指。
4. **第四波（P2 · 19 张，Batch 2D）**：9 张独立黑胶封面底图 + 10 张高记忆点机缘卡插画收官，随后执行批量 WebP 缩放脚本并将 `output/imagegen/indie-rock-phase2/public/` 同步至仓库 `public/`。

---

## 三、Batch 2A：核心高价值场景与物品（22 张 · Priority P0）

### 2A-1 社交分享 / 首页主视觉 OG Hero（1 张）

#### P2-001（#74）　社交分享与首页主视觉：暮色天台五人乐队剪影
- **目标路径**：`public/og.png`（原图归档：`originals/og.png`）
- **画幅与尺寸**：~1.91:1 · `1200×630` PNG（无字全出血）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1200x630 wide cinematic key visual illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Iconic horizontal panoramic twilight shot on an elevated urban rooftop rehearsal terrace overlooking a sprawling Chinese city waking into evening lights. Five young East Asian indie-rock bandmates stand arranged together across the right-center and center of the frame in heroic three-quarter back-and-side silhouettes amidst their live gear: the vocalist-guitarist centered near a vintage chrome mic stand, lead guitarist and bassist framing either side with unbranded electric guitars slung across their shoulders, drummer poised behind a compact kit with gleaming brass cymbals, and keyboardist beside a sleek compact analog synth. Dramatic low warm tungsten amber backlight and string bulbs behind the band collide with a vast sea-salt teal and deep indigo twilight sky transitioning into apricot horizon clouds. Floating golden dust motes drift across the breeze, power lines and distant apartment windows shimmer softly below. Leave quiet open dusk sky across the left third and upper band for clean social-card composition, zero text, zero logos, zero borders.
```

---

### 2A-2 一级场地专属场景（3 张 · `src/data/venues.ts`）

#### P2-002（#75）　海岸线酒吧（旧城南街 · 驻唱酒吧）
- **目标路径**：`public/assets/venues/level-1-coastline-bar.webp`（含 `-512.webp`）
- **原图归档**：`originals/venues/level-1-coastline-bar.png`
- **画幅与尺寸**：16:10 · `1536×960` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x960 landscape 16:10 venue illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Interior of Coastline Bar, a cozy timeworn live-music pub tucked into Old Town South Street. A tiny wooden corner stage raised only two worn steps above the floor holds an unbranded vintage combo guitar amp, a compact four-piece drum kit with plain blank drumheads, a mic stand, and a small warm amber floor monitor bathed in terracotta-orange and tungsten Edison pendant lights. Immediately adjacent sits a dark-wood bar counter with amber glass bottles (completely unlabelled) and a handful of patrons perched close on wooden stools, near enough to hear every breath of a song. Through a tall narrow front window at left, cool sea-salt teal drizzle streaks across old streetlamps outside, creating poignant warmth inside against deep charcoal-indigo shadows. Intimate, soulful, unpretentious neighborhood bar acoustics. Drawn indie anime film background art, 35mm grain, zero text.
```

#### P2-003（#76）　北城大学礼堂（大学城 · 校园舞台）
- **目标路径**：`public/assets/venues/level-1-north-city-hall.webp`（含 `-512.webp`）
- **原图归档**：`originals/venues/level-1-north-city-hall.png`
- **画幅与尺寸**：16:10 · `1536×960` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x960 landscape 16:10 venue illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Inside North City University Auditorium on an electric autumn evening just as an indie campus gig heats up. A broad pale-wood school hall stage draped with deep navy velvet wing curtains is crisscrossed with black gaffer-taped audio cables, unbranded guitar amps, a compact synth stand, drum kit, and improvised student-union metal tripod light stands pouring crisp sea-salt teal and warm tungsten beams through faint haze. Below the apron, rows of metal-and-wood folding chairs have been pushed back as youthful college students gather close to the stage edge, some leaning forward raptly, a couple glowing phone screens in the back rows catching cool cyan light. Tall institutional windows line the left wall reflecting deep blue twilight trees outside. Honest, raw, nostalgic Chinese university indie atmosphere. Hand-painted anime film scenery, 35mm grain, zero text.
```

#### P2-004（#77）　失真仓库（东郊创意园 · 小型拼盘）
- **目标路径**：`public/assets/venues/level-1-distortion-warehouse.webp`（含 `-512.webp`）
- **原图归档**：`originals/venues/level-1-distortion-warehouse.png`
- **画幅与尺寸**：16:10 · `1536×960` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x960 landscape 16:10 venue illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Interior of Distortion Warehouse, a narrow converted brick industrial factory room in an East Suburb creative park hosting an underground indie showcase. Exposed weathered red-brick walls are pasted shoulder-high with layers of torn, overlapping abstract-patterned gig flyers (strictly zero letters or symbols) beneath rusted steel ceiling rafters rigged with compact spotlights. The tight low stage at the far end is packed with unbranded dual speaker cabinets, tangled cables, floor pedalboards, and an acoustic drum kit glowing in moody dusk violet-indigo, sea-salt cyan, and warm amber rim light cutting through light haze. About thirty devoted young listeners stand close in the narrow corridor floor, heads tilted intently toward the stage with genuine quiet absorption. Underground, gritty, fiercely sincere. Editorial gouache indie anime film background art, 35mm grain, zero text.
```

---

### 2A-3 乐器与设备静物插画（12 张 · `src/data/career.ts`）

> **阶梯质感规范**：同一槽位（电吉他 / 效果器 / 音箱）的 `starter -> advanced -> professional -> top` 四档必须呈现清晰递增的工艺层级、空间环境升级（出租屋/地下室 → Livehouse 侧台 → 专业录音棚 → 顶级定制/巡演旗舰殿堂）与光影层次，同时保持 100% 无商标与统一独立电影手绘质感。

#### P2-005（#78）　电吉他（入门）：旧款练习电吉他
- **目标路径**：`public/assets/equipment/guitar-starter.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/guitar-starter.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. An affectionate, tactile close-medium still life of a well-worn starter solid-body electric guitar in faded sun-bleached cream with a dark rosewood fretboard, six accurately spaced steel strings, six plain chrome tuning pegs on a completely blank unbranded maple headstock, slight pick scratches on the aged pickguard, and a simple frayed black nylon strap. The guitar leans humbly against the scuffed concrete-and-foam wall of a modest rented basement rehearsal corner beside a coiled patch cable and a few worn tortoiseshell picks resting on the wooden baseboard. Soft cool sea-salt teal light from a high basement transom window mixes with a gentle warm desk-lamp glow. Humble beginnings, honest lived-in youth. Hand-drawn ink contours and painterly gouache, 35mm grain, zero text.
```

#### P2-006（#79）　电吉他（进阶）：可靠的舞台电吉他
- **目标路径**：`public/assets/equipment/guitar-advanced.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/guitar-advanced.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A dependable mid-tier indie-rock offset-body electric guitar finished in luminous sea-salt teal lacquer with a rich tortoiseshell pickguard, twin chrome-covered pickups, vintage tremolo arm, accurately rendered six strings and six tuning keys on a completely blank unmarked satin maple headstock, paired with a patterned woven cotton guitar strap. Resting securely upright on a black metal A-frame guitar stand on a scuffed dark-wood livehouse stage floor beside heavy stage curtains and softly blurred bokeh amber-and-cyan stage lamps behind. Confident, road-ready indie craft. Painterly anime film still life, crisp ink lines, 35mm grain, zero text.
```

#### P2-007（#80）　电吉他（专业）：专业录音电吉他
- **目标路径**：`public/assets/equipment/guitar-professional.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/guitar-professional.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A studio-grade carved-top semi-hollow electric guitar finished in deep translucent wine-amber burst showing subtle wood grain, elegant unbound f-holes, twin brushed-nickel humbuckers, clean cream binding, six crisp metallic strings rising to a plain unbranded dark mahogany headstock with six vintage tulip tuners. Displayed at a poised three-quarter angle on a warm walnut wooden studio stand inside an acoustic-treated timber recording room, bathed in rich golden tungsten overhead spot and cool cyan reflection from the studio control-room window behind. Refined studio elegance and sonic precision. Indie anime film art, 35mm grain, zero text.
```

#### P2-008（#81）　电吉他（顶级）：定制级旗舰电吉他
- **目标路径**：`public/assets/equipment/guitar-top.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/guitar-top.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A bespoke masterbuilt flagship electric guitar resting diagonally inside an open plush deep-indigo velvet-lined leather hard case. Its hand-rubbed figured flamed-maple top shimmers in translucent midnight sea-salt teal fading into deep charcoal-indigo edges, paired with a satin roasted-maple neck, subtle mother-of-pearl dot inlays, hand-machined brushed brass-and-chrome bridge hardware, six gleaming strings, and a completely unbranded sculpted headstock with six precision tuning pegs. Dramatic volumetric warm amber rim light and cool ice-cyan studio key beam skim the contours, illuminating fine floating dust motes like a museum heirloom instrument. Masterpiece painterly anime film still life, 35mm grain, zero text.
```

#### P2-009（#82）　效果器（入门）：基础单块效果器
- **目标路径**：`public/assets/equipment/pedals-starter.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/pedals-starter.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. High-angle three-quarter studio still life of a starter indie guitarist's humble floor setup: two scuffed, mismatched die-cast stompbox pedals (one matte faded-teal overdrive box with three plain black knobs and one dusty charcoal delay box with simple unpainted metal footswitch) connected by a single slightly kinked black patch cable directly on worn rehearsal floorboards, with a thin power adapter cord trailing off into deep indigo shadow. Strictly blank unmarked metal enclosures with zero logos or labels, only two tiny glowing red and amber indicator LEDs shining warmly in the dim room. Authentic early-band grit and charm. Hand-drawn ink and editorial gouache, 35mm grain, zero text.
```

#### P2-010（#83）　效果器（进阶）：组合效果器板
- **目标路径**：`public/assets/equipment/pedals-advanced.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/pedals-advanced.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Overhead three-quarter close-up of a tidy dark-aluminum gig pedalboard sitting on a scuffed livehouse stage floor. Five colorful, completely unmarked analog stompbox pedals (terracotta overdrive, seafoam chorus, matte-cream tape delay, deep-indigo reverb, and compact brushed-silver tuner with abstract glowing light bar only, zero letters or numbers) are neatly Velcro-mounted and linked by crisp right-angle patch cables. Jewel-like warm amber, cyan, and emerald indicator LEDs cast soft colored reflections across the brushed metal knobs and surrounding dark floorboards. Clean, practical gig-ready craft. Painterly indie anime film still life, 35mm grain, zero text.
```

#### P2-011（#84）　效果器（专业）：专业舞台效果器组
- **目标路径**：`public/assets/equipment/pedals-professional.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/pedals-professional.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Dramatic three-quarter still life of a professional two-tier touring pedalboard nestled inside a heavy-duty foam-lined brushed-aluminum flight-case base. Eight meticulously arranged boutique unmarked stompboxes (ambient shimmer reverb, analog bucket-brigade delay, dual-stage overdrive, warm brass-finish compressor, and sleek matte-black expression rocker pedal on the right side) wired with clean color-coded braided cables into an isolated power supply tucked beneath the riser. Crisp sea-salt cyan stage-prep lighting contrasts against warm glowing amber and jade LED jewels along the switches. Tactile pro-musician artistry, zero logos or printed text anywhere on the pedals. Indie anime film illustration, 35mm grain, zero text.
```

#### P2-012（#85）　效果器（顶级）：旗舰定制效果器系统
- **目标路径**：`public/assets/equipment/pedals-top.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/pedals-top.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Monumental bespoke flagship guitar effects command system housed inside a custom road-grade dark-slate flight trunk on a grand concert stage corner. Across the lower deck runs a precision brushed-titanium programmable loop switcher lined with glowing cyan, amber, and warm-white ring-lit footswitches (strictly zero letters or digits on any screen or chassis); above rise sculpted hand-wired boutique analog pedals, a glowing miniature glass-tube preamp unit radiating warm orange light, dual expression pedals, and immaculately dressed braided stereo loom cables. Atmospheric volumetric arena blue-teal haze and warm amber spotlight edge-light elevate this rig into an architectural work of sonic art. Indie anime film still life, 35mm grain, zero text.
```

#### P2-013（#86）　音箱（入门）：小型练习音箱
- **目标路径**：`public/assets/equipment/amplifier-starter.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/amplifier-starter.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A modest, compact starter bedroom practice guitar combo amplifier sitting on a faded woven rug in a quiet dimly lit dorm or rehearsal corner. Covered in slightly scuffed matte-black vinyl tolex with protective plastic corner bumpers, uninterrupted plain dark woven speaker grille cloth (100% blank, zero badge or emblem), a slim recessed top control plate with five simple unmarked black knobs and a tiny glowing red power dot, and a single coiled black guitar cable plugged into the input jack. Soft late-night sea-salt cyan window light blends with a warm yellow bedside bulb glow. Intimate, nostalgic indie origin piece. Hand-drawn ink and painterly gouache, 35mm grain, zero text.
```

#### P2-014（#87）　音箱（进阶）：可靠的舞台音箱
- **目标路径**：`public/assets/equipment/amplifier-advanced.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/amplifier-advanced.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A reliable road-ready 1x12 combo stage amplifier finished in warm vintage cream-and-tweed textured covering with a stitched leather carry handle on top, uninterrupted plain woven tan cane-style speaker cloth (completely unbranded, zero logo plate), classic top chrome panel with unmarked chicken-head knobs and a warm glowing amber jewel pilot light. Placed squarely on dark scarred livehouse stage planks with a matte-black dynamic stage microphone positioned carefully on a low boom stand just off-center in front of the speaker cone, bathed in warm golden stage side light and deep teal backstage shadows. Authentic livehouse warmth. Indie anime film still life, 35mm grain, zero text.
```

#### P2-015（#88）　音箱（专业）：专业真空管音箱
- **目标路径**：`public/assets/equipment/amplifier-professional.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/amplifier-professional.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A professional hand-wired vacuum-tube guitar amplifier head resting atop a matching 2x12 horizontal speaker cabinet inside a warm wood-paneled indie recording studio. Built from deep charcoal-olive tolex with brass corner protectors, plain uninterrupted dark salt-and-pepper woven grille cloth (strictly unbranded, zero emblems), brushed gold-anodized front control bar with tactile unmarked rotary knobs and toggle switches, while an open upper mesh ventilation window reveals four warmly glowing orange-amber glass vacuum tubes radiating rich analog heat against cool twilight sea-salt teal studio shadows. Tactile, resonant, audiophile craft. Indie anime film art, 35mm grain, zero text.
```

#### P2-016（#89）　音箱（顶级）：旗舰级巡演音箱
- **目标路径**：`public/assets/equipment/amplifier-top.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/equipment/amplifier-top.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. A monumental flagship touring half-stack amplifier rising heroically from a low three-quarter angle on a grand arena stage. A custom boutique hand-wired tube amplifier head with gleaming glowing orange-amber glass power tubes visible behind sleek dark protective bars sits atop a massive slanted 4x12 speaker cabinet upholstered in rich deep charcoal-indigo tolex with uninterrupted plain wheat-weave cloth (zero logos, badges, or markings anywhere). Twin precision studio ribbon and condenser microphones stand poised on dark stands before the grille as sweeping volumetric beams of warm tungsten gold and cool sea-salt cyan slice through concert mist behind. Iconic, towering, legendary indie-rock tone cathedral. Masterpiece indie anime film still life, 35mm grain, zero text.
```

---

### 2A-4 Live 现场安可与互动高光瞬间（6 张 · `src/data/liveMoments.ts`）

#### P2-017（#90）　高音弦在副歌前崩断（`snapped-high-e` · 临场逆转）
- **目标路径**：`public/assets/live/snapped-high-e.webp`（含 `-512.webp`）
- **原图归档**：`originals/live/snapped-high-e.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic live-concert anime film still for Stay for the Encore, a contemporary Chinese indie rock band game. Split-second high-drama stage climax: in the foreground right-of-center, a young Chinese indie lead guitarist mid-string-bend freezes in electric determination as a bright snapped steel high-E guitar string recoils and curls visibly in mid-air above the unbranded electric guitar body, catching razor-sharp warm tungsten rim light. Just behind in shallow depth of field, the vocalist glances over sharply with a fearless rallying smile ready to throw the mic toward the roaring crowd, while the drummer leans forward over shimmering cymbals in blazing sea-salt cyan and amber stage haze. Sweat, grit, split-second musical improvisation. Hand-drawn ink linework, expressive painterly lighting, 35mm grain, zero text.
```

#### P2-018（#91）　前排举起手写灯牌（`handmade-banner` · 台沿互动）
- **目标路径**：`public/assets/live/handmade-banner.webp`（含 `-512.webp`）
- **原图归档**：`originals/live/handmade-banner.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic live-concert anime film still for Stay for the Encore, a contemporary Chinese indie rock band game. Intimate livehouse stage-edge perspective looking diagonally from behind the indie vocalist-guitarist kneeling near the low wooden stage lip toward a packed, glowing crowd. Right in the front row, a young fan raises a homemade warm-amber LED handmade light board glowing with purely abstract glowing brushstrokes and tiny hand-drawn star shapes (strictly NO letters, characters, or legible writing of any kind) that illuminates their tear-bright smiling face. The vocalist leans close with a handheld mic, beaming down in genuine surprise and gratitude while cool sea-salt teal and warm golden stage beams shimmer across outstretched hands and unbranded floor monitors. Heartfelt indie club connection. Painterly anime film still, 35mm grain, zero text.
```

#### P2-019（#92）　户外舞台突降骤雨（`outdoor-downpour` · 暴雨名场面）
- **目标路径**：`public/assets/live/outdoor-downpour.webp`（含 `-512.webp`）
- **原图归档**：`originals/live/outdoor-downpour.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic live-concert anime film still for Stay for the Encore, a contemporary Chinese indie rock band game. Legendary outdoor music festival night in a sudden torrential summer downpour. At the wet forward edge beyond the open stage canopy, the drenched Chinese indie vocalist-guitarist steps boldly out into slanting silver-cyan rain streaks, head thrown back singing passionately into the storm with water droplets exploding off the guitar body; back under the stage roof, the drummer crashes a brass cymbal sending a luminous fan of sunlit-amber water spray through the haze. Below stretches a soaked, ecstatic sea of fans in translucent raincoats raising fists and roaring back beneath blazing amber and sea-salt teal truss spotlights cutting through the pouring night sky. Pure cathartic youth anthem energy. Masterpiece indie anime film art, 35mm grain, zero text.
```

#### P2-020（#93）　全场自发亮起手机灯海（`pop-chorus-singalong` · 灯海大合唱）
- **目标路径**：`public/assets/live/pop-chorus-singalong.webp`（含 `-512.webp`）
- **原图归档**：`originals/live/pop-chorus-singalong.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic live-concert anime film still for Stay for the Encore, a contemporary Chinese indie rock band game. Breathtaking rear-three-quarter stage view inside a grand darkened concert theater at the emotional chorus peak. Main overhead spotlights have dimmed to velvety deep charcoal-indigo and soft sea-salt cyan haze, letting thousands of swaying warm-white and amber smartphone flashlights across the floor and tiered balconies transform the hall into a shimmering indoor galaxy. Along the softly rim-lit stage edge, the five indie bandmates stand close together leaning toward the audience, instruments quieted for an a cappella singalong as the vocalist holds one arm gently outstretched toward the sea of stars. Deeply moving, timeless, luminous. Hand-painted indie anime film key visual, 35mm grain, zero text.
```

#### P2-021（#94）　安静段落里全场鸦雀无声（`indie-lyric-resonance` · 克制清音）
- **目标路径**：`public/assets/live/indie-lyric-resonance.webp`（含 `-512.webp`）
- **原图归档**：`originals/live/indie-lyric-resonance.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic live-concert anime film still for Stay for the Encore, a contemporary Chinese indie rock band game. Poetic, hushed livehouse moment during a stripped-back clean arpeggio bridge. A single delicate cone of cool sea-salt teal and pale dusty-amber pinspot light falls straight down onto the vocalist-guitarist gently fingerpicking an unbranded electric guitar on stage, eyes closed in stillness, while the other four bandmates remain softly silhouetted behind, hands paused delicately over strings, keys, and cymbals in shared rubato breath. In the dark foreground and distant bar edge, motionless audience silhouettes listen in breathless silence, dust motes suspended motionless in the beam. Exquisite quiet tension and indie sincerity. Editorial gouache indie anime film art, 35mm grain, zero text.
```

#### P2-022（#95）　主灯电压闪烁全场暗下三秒（`power-flicker-encore-tease` · 黑场倒数）
- **目标路径**：`public/assets/live/power-flicker-encore-tease.webp`（含 `-512.webp`）
- **原图归档**：`originals/live/power-flicker-encore-tease.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic live-concert anime film still for Stay for the Encore, a contemporary Chinese indie rock band game. Electric three-second blackout tension on a packed festival or theater stage just after the main overhead lighting rig flickers dark. Overhead truss fixtures fade to faint cooling amber filaments in deep indigo smoke, while tiny glowing warm-orange vacuum-tube amp pilot lights, cyan-and-emerald pedalboard LEDs, and soft crowd glow outline the five silhouetted bandmates mid-countdown—the drummer holding both sticks crossed high overhead ready to slam the downbeat, the frontperson shouting into the mic with outstretched hand, and an electric breathless audience surging below a heartbeat before the chorus explodes back into full light. Dramatic chiaroscuro, kinetic indie cinema energy. Hand-drawn ink and painterly shading, 35mm grain, zero text.
```

---

## 四、Batch 2B：全部未配图时代写实与月度事件专属图（70 张 · Priority P1）

> **统一规格**：所有 70 张事件专属图均采用 `16:9` 电影宽幅，主图 `1536×864` WebP + 缩略图 `-512.webp` (`512×288`)，目标路径 `public/assets/events/special/<event-id>.webp`，原图归档 `originals/events/special/<event-id>.png`。每张均须追加 `MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`。

### 2B-1 时代写实事件专属图（24 张 · `src/data/eraRealismEvents.ts`）

#### 【时代一 · Livehouse 与豆瓣独立潮 · 第 1–5 年】

#### P2-023（#96）　房租先我们一步出道（`era1-rent-hike`）
- **目标路径**：`public/assets/events/special/era1-rent-hike.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era1-rent-hike.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Inside the concrete stairwell threshold of a cramped rented basement rehearsal room at dusk: a middle-aged landlord in a padded vest gestures casually out the open doorway toward the far-off glowing sea-salt cyan silhouette of a distant newly built metro entrance down a long wet street, while holding a folded blank rent-notice sheet (abstract lines only, no readable text). Inside the warm tungsten-lit room, young indie bandmates stand beside a folded camp cot, an acoustic drum kit, unbranded guitar amp, and five worn metal keys hanging on a wall hook, trading wry resigned glances. Dry contemporary Chinese indie humor mixed with scrappy youth warmth. Hand-drawn ink contours, editorial gouache lighting, 35mm grain, zero text.
```

#### P2-024（#97）　曝光能报销打车费吗（`era1-exposure-fee`）
- **目标路径**：`public/assets/events/special/era1-exposure-fee.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era1-exposure-fee.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Late-night city curb outside a modest livehouse after doors close: three tired young Chinese indie musicians sit and stand beside a tall pile of black guitar gig bags, cymbal cases, and a strapped snare drum waiting for a cab. One musician tilts a glowing smartphone screen showing only abstract colored bar graphs and an unlabeled poster grid (strictly zero letters or numbers), casting cool cyan light onto their wry, unamused face while amber headlights of passing taxis blur across the damp asphalt road behind. Relatable early-career irony and late-night quiet. Painterly anime film still, 35mm grain, zero text.
```

#### P2-025（#98）　你们乐队有编制吗（`era1-civil-service`）
- **目标路径**：`public/assets/events/special/era1-civil-service.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era1-civil-service.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Warm crowded Chinese Lunar New Year reunion dinner inside a modest apartment dining room. Across a round tablecloth laden with a steaming whole steamed fish platter, dumplings, and porcelain cups, an opinionated middle-aged uncle taps his wooden chopsticks knowingly on the tabletop while leaning forward to lecture; in the foreground three-quarter view, a young indie musician in a casual dark sweatshirt listens politely with a quiet wry smile, one hand beneath the table edge holding a glowing phone lit with band chat bubbles (abstract blank rectangles only) and a tortoiseshell guitar pick resting by their bowl. Warm amber chandelier glow contrasts with cool winter sea-salt blue twilight and distant fireworks specks outside the frosted balcony window. Authentic Chinese youth slice-of-life. Hand-painted indie anime film art, 35mm grain, zero text.
```

#### P2-026（#99）　这条长评谁也没买（`era1-first-review`）
- **目标路径**：`public/assets/events/special/era1-first-review.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era1-first-review.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Poetic quiet interior of a nearly empty last night bus gliding down a misty Chinese avenue near midnight. Seated beside a wide rain-specked window, a solitary tired young commuter in a winter coat and scarf wears wired earbuds, resting their forehead lightly near the glass while holding a glowing smartphone showing softly blurred horizontal lines of an unreadable long review (strictly zero letters). Warm sodium amber streetlamps stream past outside against deep sea-salt teal night reflections inside the bus aisle, evoking the quiet miracle of a stranger finally feeling accompanied home by a band's song. Tender, luminous indie anime film scene, 35mm grain, zero text.
```

#### P2-027（#100）　暴雨里排在第八十六位（`era1-cloudburst`）
- **目标路径**：`public/assets/events/special/era1-cloudburst.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era1-cloudburst.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. 1 AM torrential summer cloudburst flooding two stone steps outside the back-alley steel service door of a livehouse. Beneath a half-raised corrugated roller shutter glowing with warm amber hallway light, five soaked young indie bandmates huddle protectively around their stacked guitar cases, unbranded tube amp, and round drum bags while checking a glowing ride-hailing phone screen in disbelief. Beside the shutter stands a kind night security guard holding out a large industrial roll of clear plastic wrap to cover the drums, as sheets of slanted silver-teal rain splash violently across dark flooded cobblestones outside. Comradely, chaotic, unforgettable indie youth night. Painterly anime film still, 35mm grain, zero text.
```

#### P2-028（#101）　这台管箱上过杂志（`era1-vintage-amp`）
- **目标路径**：`public/assets/events/special/era1-vintage-amp.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era1-vintage-amp.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Inside a cramped, atmospheric secondhand Chinese guitar shop packed with hanging unbranded guitars and coiled cables under warm afternoon dust beams. On a scuffed wooden stool sits a battle-scarred, peeling vintage vacuum-tube guitar amplifier with plain tan woven grille cloth (strictly unbranded, zero emblems or badges). Beside it on the glass counter lies an open dog-eared glossy music magazine showing an abstract painted concert photo where a similar amp sits half-blocked behind a bassist's silhouette (zero legible text or headlines). The grinning shop owner taps the page persuasively while a skeptical young guitarist kneels to inspect the glowing tubes in cool teal and warm tungsten shop light. Wry tactile indie-film charm, 35mm grain, zero text.
```

---

#### 【时代二 · 短视频与音综流量潮 · 第 6–10 年】

#### P2-029（#102）　副歌一响就变白菜（`era2-cabbage-cut`）
- **目标路径**：`public/assets/events/special/era2-cabbage-cut.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era2-cabbage-cut.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Deadpan comedy inside a bright late-night short-video shooting studio. Beneath blinding cool-cyan ring lights and a vertical smartphone mounted on a tripod (displaying an abstract colorful preview only, no text), a rolling wardrobe rack hangs five ridiculous oversized crinkled pale-green-and-white plush napa cabbage costume capes right next to two serious unbranded indie electric guitars on stands. In the center-right, a deadpan band drummer holds one oversized leafy cabbage cape up at arm's length with weary resignation while bandmates nearby debate under contrasting magenta-amber studio lamps and cool cyan fill light. Sharp modern indie satire rendered with cinematic painterly craft, 35mm grain, zero text.
```

#### P2-030（#103）　摔门也有分镜头（`era2-scripted-feud`）
- **目标路径**：`public/assets/events/special/era2-scripted-feud.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era2-scripted-feud.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Stark concrete backstage stairwell of a sleek television music variety studio, washed in cold sea-salt cyan fluorescent overhead light and a single warm amber exit-door reflection. Two indie bandmates stand silently beside the heavy steel fire door looking down at a thick stapled script packet held out by a gesturing show producer wearing a headset (pages show only abstract storyboard boxes and blank lines, strictly zero text or words). One bandmate's hand rests coolly on the metal door push-bar while tension hangs thick in the sterile echoey concrete space. Gritty behind-the-scenes cinema framing, hand-drawn ink linework, 35mm grain, zero text.
```

#### P2-031（#104）　独奏留给主播报券（`era2-cart-jingle`）
- **目标路径**：`public/assets/events/special/era2-cart-jingle.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era2-cart-jingle.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Satirical split-mood composition inside a bustling e-commerce livestreaming broadcast room. On the glaring bright left side bathed in high-key warm amber ring lights and cyan LED strips, a glossy table piled with unlabelled commercial product boxes and blank colorful price placards (zero digits or letters) surrounds an enthusiastic livestream host pointing energetically toward a glowing broadcast camera. Pushed into the dimmer indigo-teal right shadow stands an indie lead guitarist clutching their unbranded electric guitar silently at waist height, fingers paused mid-air over the strings, gazing back at the commercial spectacle with ironic disbelief. Painterly indie anime film art, 35mm grain, zero text.
```

#### P2-032（#105）　超话开始查工龄（`era2-fan-seniority`）
- **目标路径**：`public/assets/events/special/era2-fan-seniority.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era2-fan-seniority.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Poetic symbolic split-lighting desktop still life representing the clash between old-school livehouse fans and data-chart fan culture. On the warm tungsten-lit left half of a dark scarred wooden table rests a creased vintage hand-torn paper gig ticket stub (completely blank/abstract geometric stamp only, zero letters or numbers), a scuffed plastic CD case, and a worn canvas wristband. On the cool cyan-lit right half glows a sleek smartphone displaying abstract colorful chart bars and glowing notification dots (strictly zero text) surrounded by tangled charging cords and a cooling mug of tea. Quiet contemplative indie editorial visual storytelling, 35mm grain, zero text.
```

#### P2-033（#106）　键盘手的第十四薪（`era2-keyboard-offer`）
- **目标路径**：`public/assets/events/special/era2-keyboard-offer.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era2-keyboard-offer.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dusk rain outside the floor-to-ceiling glass window of a sleek tech-district café overlooking towering lit corporate skyscrapers bathed in cold sea-salt cyan twilight. On the polished stone table in the warm amber interior sit two half-drunk artisan lattes, a crisp dark corporate folder with an unmarked lanyard badge, and a glowing smartphone face-up showing two contrasting abstract document thumbnails (zero legible words or numbers). Resting faithfully against the chair leg below sits a scuffed padded black gig bag for a compact keyboard synth, quietly anchoring the bittersweet choice between steady corporate comfort and indie band brotherhood. Refined indie anime film still, 35mm grain, zero text.
```

#### P2-034（#107）　过门陪人考了四年研（`era2-critic-loop`）
- **目标路径**：`public/assets/events/special/era2-critic-loop.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era2-critic-loop.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Late-night study-and-studio desk still life illuminated by a single warm amber goose-neck lamp against deep midnight teal window shadows. To the left rise four thick dog-eared paperback study volumes bristling with colorful blank paper bookmark tabs and a worn highlighter; to the right sits an open laptop screen displaying four horizontally stacked, identically rhythmic glowing sea-salt cyan audio waveform tracks (strictly zero text, numbers, or UI lettering) beside a pair of wired studio headphones and a lukewarm thermos mug. Wry, self-aware visual wit about familiar musical grooves and four years passing by. Crisp hand-drawn ink and editorial gouache, 35mm grain, zero text.
```

---

#### 【时代三 · 音乐节大爆发与怀旧潮 · 第 11–15 年】

#### P2-035（#108）　压轴压到了午饭点（`era3-noon-slot`）
- **目标路径**：`public/assets/events/special/era3-noon-slot.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era3-noon-slot.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. High-noon outdoor music festival reality check under a bright hazy summer teal-and-cream midday sky. Seen diagonally from the sun-baked edge of a massive towering steel main stage, five indie bandmates squint slightly in blinding overhead daylight as they play beside unbranded amps and glistening brass cymbals; down on the broad sun-drenched grass field, only a small scattered cluster of early fans stand holding umbrellas and grilled skewers on wooden sticks, waving cheerfully beneath bright glare while distant empty festival barriers stretch across the sunlit lawn. Bittersweet festival irony painted in luminous, airy daylight gouache with crisp hand-drawn lines, 35mm grain, zero text.
```

#### P2-036（#109）　份子钱随到了返场（`era3-wedding-encore`）
- **目标路径**：`public/assets/events/special/era3-wedding-encore.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era3-wedding-encore.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Joyous, warmly humorous scene inside a festive Chinese hotel wedding banquet hall glowing with golden chandeliers and deep crimson floral garlands. Tucked affectionately beside a carpeted banquet corner on a protective woven rug so the kick drum spurs will not snag the carpet, five mature indie bandmates crowd together smiling brightly around an acoustic guitar, unbranded bass, compact drum kit, and two borrowed banquet handheld microphones; right at the front round table clinking tea glasses sits the beaming groom in a sharp suit with his arm around his laughing bride, finally watching the whole encore from the front row instead of guarding the tour van outside. Warm tungsten amber joy balanced with cool evening indigo shadows along the hall edges. Heartfelt indie cinema art, 35mm grain, zero text.
```

#### P2-037（#110）　倒闭七年，群主喊饭（`era3-venue-hotpot`）
- **目标路径**：`public/assets/events/special/era3-venue-hotpot.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era3-venue-hotpot.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Cozy steam-filled interior of a classic neighborhood copper-pot mutton hotpot restaurant on a cool autumn night. Rising clouds of warm amber-lit steam curl upward from a gleaming brass charcoal hotpot centered on a paper-covered round table crowded with plates of rolled sliced lamb, sesame dipping bowls, chopsticks, and six green glass water bottles. Five bandmates in their thirties laugh warmly alongside a weathered older livehouse boss and a veteran sound engineer while sketching an abstract dotted tour map with a ballpoint pen onto the corner of the paper tablecloth (dots and connecting curved lines only, zero readable words). Condensation streaks the windowpanes overlooking cool teal night streetlamps outside. Rich nostalgic warmth, hand-painted gouache, 35mm grain, zero text.
```

#### P2-038（#111）　一张票卖三场的钱（`era3-scalper-refunds`）
- **目标路径**：`public/assets/events/special/era3-scalper-refunds.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era3-scalper-refunds.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Rain-slicked evening sidewalk outside the glowing glass doors of a sold-out mid-sized Chinese livehouse. Under warm amber entrance awning light, a young couple wearing matching canvas jackets stand close together looking down wistfully at a single unprinted concert ticket stub resting between their hands while a happy line of fans files inside behind them. Across the wet pavement in the cool sea-salt cyan shadow of an alley lamp, two shadowy hooded ticket-scalper silhouettes linger quietly holding fans of unmarked paper stubs. Poignant contemporary concert-going realism, crisp hand-drawn ink contours and atmospheric reflections, 35mm grain, zero text.
```

#### P2-039（#112）　黑胶还在排队过生日（`era3-vinyl-delay`）
- **目标路径**：`public/assets/events/special/era3-vinyl-delay.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era3-vinyl-delay.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Atmospheric workshop view combining a vinyl pressing factory corner and hand-signed anniversary packaging table. In the midground under cool steel-cyan industrial skylight stand gleaming heavy hydraulic record presses with tall spindles stacked high with glossy black and translucent sea-salt teal vinyl LPs waiting their turn; in the warm amber tungsten foreground table lie open cardboard shipping cartons, a thick roll of kraft packing tape, five colored felt-tip signing pens, and neat stacks of anniversary commemorative booklets showing only abstract painted illustrations and squiggled handwritten margin marks (strictly zero legible letters or numbers). Tactile analog craftsmanship and bittersweet waiting. Indie anime film art, 35mm grain, zero text.
```

#### P2-040（#113）　鼓手把巡演表按楼层排了（`era3-drummer-stairs`）
- **目标路径**：`public/assets/events/special/era3-drummer-stairs.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era3-drummer-stairs.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Steep narrow concrete stairwell of an old multi-story building with no elevator leading up toward a third-floor livehouse door glowing with warm amber stage light at the top landing. Mid-staircase, four loyal indie bandmates work together in comic, affectionate teamwork hoisting a bulky round black kick-drum hard case and heavy cymbal bag upward step by step; up at the sunlit-and-amber top landing stands the drummer resting one hand gently against his lower back with a sheepish grateful smile, holding four uncapped mineral water bottles neatly pre-fitted with bent drinking straws for his friends. Cool teal stairwell window shadows contrast with warm overhead bulb light. Deeply human band camaraderie. Hand-drawn indie anime film still, 35mm grain, zero text.
```

---

#### 【时代四 · AI 编曲冲击与经典殿堂期 · 第 16–20 年】

#### P2-041（#114）　榜一比我更像我（`era4-ai-double`）
- **目标路径**：`public/assets/events/special/era4-ai-double.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era4-ai-double.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dramatic blind-listening concert showdown divided down the center by a heavy charcoal stage curtain. On the left side bathed in cold sterile ice-cyan light, a sleek minimal speaker tower and glowing abstract holographic audio wave ribbons project sterile perfection into empty mist; on the right side bathed in rich living warm tungsten amber light, a weathered indie vocalist in their late 30s leans passionately toward a scuffed chrome mic stand, one heel subtly lifting off the wooden stage planks on a high note as bandmates back them up and front-row listeners lean in, recognizing the living human breath. Profound visual allegory of human soul versus machine mimicry. Painterly anime film still, 35mm grain, zero text.
```

#### P2-042（#115）　那声喂也算歌词吗（`era4-debut-cover`）
- **目标路径**：`public/assets/events/special/era4-debut-cover.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era4-debut-cover.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Atmospheric late-night audio-archive workbench glowing under a warm tungsten magnifying desk lamp and cool cyan monitor glow. Centered on an anti-static mat sits an opened dusty 20-year-old silver IDE desktop hard drive beside a small stack of rainbow-sheen home-burned CD-Rs in cracked jewel cases (bearing only faded abstract marker swooshes, zero legible writing), an archaic candy-bar push-button mobile phone, and vintage coiled headphones plugged into an audio interface showing an abstract spiky soundwave spike. Tender archaeology of twenty-year-old youthful imperfections. Crisp hand-drawn ink and editorial gouache, 35mm grain, zero text.
```

#### P2-043（#116）　老歌折合几期房贷（`era4-catalog-buyout`）
- **目标路径**：`public/assets/events/special/era4-catalog-buyout.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era4-catalog-buyout.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Quiet high-angle three-quarter shot of a late-evening private dining room table where five mature bandmates in their late 30s sit in heavy contemplation after dinner. Cooling dishes and tea cups are pushed aside to make room at center for a thick, crisp dark-navy bound contract binder (blank/abstract lined pages only, zero legible letters) with a gleaming fountain pen resting across its spine; below the table rim, hands quietly hold glowing phone screens, while one bandmate across the table gently raises a quiet steady hand asking the room to pause and think. Single low warm tungsten chandelier casts deep chiaroscuro shadows against cool blue city lights outside tall windows. Weighty adult crossroads. Indie anime film still, 35mm grain, zero text.
```

#### P2-044（#117）　散伙还得补拍一条（`era4-documentary`）
- **目标路径**：`public/assets/events/special/era4-documentary.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era4-documentary.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Cramped livehouse backstage dressing room crowded by a documentary film crew. A cinema camera on a matte tripod with a tiny glowing red recording tally light and a fuzzy grey boom microphone pole hover closely over a plain metal folding table cluttered with half-eaten takeaway lunchboxes and guitar straps; seated side by side along the weathered couch, five veteran indie bandmates glance sideways with wry discomfort as harsh cool-cyan LED documentary light clashes awkwardly with warm tungsten vanity mirror bulbs behind them. Subtle, sharply observed tension between authentic friendship and staged farewell drama. Painterly anime film art, 35mm grain, zero text.
```

#### P2-045（#118）　陪家长加班算亲子活动吗（`era4-backstage-homework`）
- **目标路径**：`public/assets/events/special/era4-backstage-homework.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era4-backstage-homework.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Heartwarming late-evening scene inside a cozy wood-paneled rehearsal studio. Perched joyfully atop an upturned black equipment flight case beside an open grid notebook and pink eraser (strictly zero readable words or writing), a bright-eyed eight-year-old Chinese child holds a yellow wooden pencil frozen high in mid-air like an orchestra conductor's baton. Encircling the child in a playful semi-circle, five smiling thirty-something indie bandmates holding unbranded guitars, bass, drumsticks, and keyboard stand completely frozen mid-phrase watching the pencil tip with delighted mock-serious concentration, bathed in golden tungsten overhead lamps and soft sea-salt teal window twilight. Pure luminous warmth across generations. Hand-drawn indie anime film key visual, 35mm grain, zero text.
```

#### P2-046（#119）　五碗炒面欠了二十年（`era4-last-supper`）
- **目标路径**：`public/assets/events/special/era4-last-supper.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/era4-last-supper.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Deeply emotional late-night supper on the eve of the band's twentieth-anniversary encore inside a tiny, humble street-corner noodle shop preparing to close permanently. Packed half-taped moving cartons sit along the tiled back wall while five mature indie bandmates in their early 40s sit elbow-to-elbow around a scarred glass-topped wooden table holding five steaming bowls of glistening stir-fried noodles. Beneath the clear glass tabletop rests a yellowed folded paper IOU slip (abstract faint ink strokes only, strictly zero readable text or numerals), and lined up neatly side by side atop the glass lie five worn, tarnished brass rehearsal-room keys catching the warm amber glow of the hanging shop bulb against deep rainy midnight sea-salt teal outside the narrow glass doorway. Iconic, tear-jerking twenty-year brotherhood masterpiece. Hand-painted indie anime film art, 35mm grain, zero text.
```

---

### 2B-2 基础与早中期常规月度事件专属图（32 张 · `BASE_EVENTS` + `EVENT_SEEDS`）

#### 【基础核心月度事件（6 张）】

#### P2-047（#120）　凌晨两点的新段落（`late-night-demo`）
- **目标路径**：`public/assets/events/special/late-night-demo.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/late-night-demo.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Quiet midnight bedroom corner illuminated by cool blue-teal city moonlight filtering through sheer curtains. A wide-awake young indie musician sits on the edge of an unmade bed wearing a loose hoodie, earphones plugged in, staring intently at a glowing smartphone playing an abstract raw voice-memo waveform (zero text or digits), while their other hand rests poised on the neck of an unplugged acoustic guitar leaning against the nightstand beside a glowing unmarked analog wall clock with hands pointing past two. Electric creative urgency pulsing inside nocturnal stillness. Hand-drawn ink contours, editorial gouache, 35mm grain, zero text.
```

#### P2-048（#121）　接触不良的线材（`broken-cable`）
- **目标路径**：`public/assets/events/special/broken-cable.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/broken-cable.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Low floor-level close-up inside a quiet rehearsal room: an unscrewed brass 1/4-inch instrument cable jack reveals frayed copper wire strands resting on a scarred wooden workbench beside a warm glowing soldering iron with a delicate wisp of pale silver rosin smoke curling upward, a spool of solder wire, black electrical tape, and a silent unbranded guitar amplifier looming softly blurred behind. Warm amber work-lamp pool contrasts vividly against cool teal shadows across tangled coiled cables. Intimate DIY rock-and-roll repair craft. Painterly anime film still, 35mm grain, zero text.
```

#### P2-049（#122）　突然变多的评论（`short-video-comment`）
- **目标路径**：`public/assets/events/special/short-video-comment.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/short-video-comment.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dimly lit late-night rehearsal couch: three young indie bandmates lean shoulders-together peering intently over a single brightly glowing smartphone held in the center, its cyan-and-coral screen glare casting dramatic light onto their wide, mixed-emotion faces—half excited, half stunned—as reflections of endless abstract scrolling comment bars dance softly in their glasses and eyes (strictly zero legible words, icons, or numbers). Warm tungsten overhead rehearsal bulb glows softly behind unbranded guitars resting against brick walls. First brush with unpredictable public attention. Indie anime film art, 35mm grain, zero text.
```

#### P2-050（#123）　暴雨中的排练日（`rainy-rehearsal`）
- **目标路径**：`public/assets/events/special/rainy-rehearsal.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/rainy-rehearsal.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Inside the entrance mat of a warm underground rehearsal room during a citywide torrential rainstorm. Near the open heavy acoustic door sit five pairs of completely rain-soaked canvas sneakers lined up neatly beside dripping clear plastic umbrellas and dark waterproof guitar gig bags glistening with droplets. Through the high narrow street-level window above, ankle-deep rain splashes wildly under cool sea-salt cyan streetlights, while inside the warm tungsten amber room five drenched silhouettes laugh and dry their hands with towels before plugging in. Unbreakable indie loyalty in bad weather. Painterly anime film still, 35mm grain, zero text.
```

#### P2-051（#124）　关于专辑方向的分歧（`album-opinion-gap`）
- **目标路径**：`public/assets/events/special/album-opinion-gap.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/album-opinion-gap.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Inside a hushed studio lounge late at night: two passionate indie bandmates sit at opposite ends of a scarred rehearsal table leaning toward each other in earnest artistic disagreement over two fanned-out stacks of colored arrangement sketches (abstract wavy diagram strokes only, zero text), while the bandleader stands slightly centered between them resting a hand quietly beside a pair of unplugged studio headphones. Split lighting bathes one side in cool sea-salt cyan window reflection and the other in warm amber studio desk light, underscoring the creative fork without hostility. Cinematic indie anime film still, 35mm grain, zero text.
```

#### P2-052（#125）　空舞台的照片（`empty-stage-photo`）
- **目标路径**：`public/assets/events/special/empty-stage-photo.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/empty-stage-photo.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Poetic over-the-shoulder perspective in a dim rehearsal room: a musician's hand holds up a glowing smartphone displaying an inviting freshly rigged empty livehouse stage awash in warm golden beams and cool teal fog (pure painterly picture on the screen, strictly zero UI text or timestamps), while right beyond the phone in the soft-focus background stands the band's own messy half-packed corner with handwritten blank chord pages pinned to acoustic foam and half-tuned unbranded guitars waiting for an answer. Temptation of a sudden last-minute gig slot. Indie anime film art, 35mm grain, zero text.
```

---

#### 【成员与排练事件（4 张）】

#### P2-053（#126）　最后一遍之后（`extra-take-at-midnight`）
- **目标路径**：`public/assets/events/special/extra-take-at-midnight.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/extra-take-at-midnight.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Past midnight inside a recording studio live room seen through the control-room glass window. On the far side under a solitary warm tungsten overhead lamp, a doggedly focused lead guitarist stands upright wearing studio headphones, eyes narrowed in intense perfectionism clutching an unbranded electric guitar ready to nail one tiny rhythmic micro-detail again; in the shadowed cool-teal foreground of the control room, exhausted bandmates slump softly onto the worn sofa holding empty coffee cups, torn between admiring his drive and collapsing from sleepiness. Painterly anime film storytelling, 35mm grain, zero text.
```

#### P2-054（#127）　写在排练单上的冒险（`front-row-dare`）
- **目标路径**：`public/assets/events/special/front-row-dare.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/front-row-dare.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Energetic close-medium shot inside a sunlit-and-shadowed rehearsal room: an animated young drummer leans over a low wooden music stand tapping a wooden drumstick mischievously onto a thick gaffer-taped paper setlist sheet where a bold curved red marker loop and wild starburst doodle sit right in the middle (strictly abstract shapes only, zero words or numbers). Across the room, grinning and slightly wide-eyed bandmates glance between the audacious open-improv blank space and their instruments bathed in warm amber and cool sea-salt cyan rehearsal light. Wild live-stage adrenaline. Indie anime film art, 35mm grain, zero text.
```

#### P2-055（#128）　始终没有停下的低音（`bass-keeps-the-room`）
- **目标路径**：`public/assets/events/special/bass-keeps-the-room.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/bass-keeps-the-room.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Tense emotional turning point inside a dimly lit rehearsal room. Left and right in softly shadowed depth, two arguing bandmates stand frozen mid-sentence with guitars lowered after a heated arrangement clash; squarely anchoring the visual center beneath a warm golden amber ceiling bulb stands the calm bassist, head bowed softly with steady grounded poise, plucking an unwavering warm root groove on an unbranded electric bass whose subtle vibrating strings and low warm glow gently pull the fractured room back into one heartbeat. Deeply resonant musical solidarity. Painterly indie anime film art, 35mm grain, zero text.
```

#### P2-056（#129）　两种完全不同的音色（`synth-color-dispute`）
- **目标路径**：`public/assets/events/special/synth-color-dispute.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/synth-color-dispute.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dramatic visual duality inside a nocturnal synth-and-rehearsal corner. Centered stands a dual-tier unbranded keyboard rig with accurate alternating groups of two and three black keys: the lower classic wooden-cheek piano keyboard glows bathed in soft, restrained warm tungsten amber lamplight, while the upper patched modular analog synthesizer radiates vivid electric sea-salt cyan and violet LED trails from tangled colored patch cables. The keyboardist's two hands hover paused between the restrained lower keys and the bold avant-garde upper knobs as bandmates wait softly blurred in deep indigo shadow behind. Tactile sonic storytelling. Indie anime film art, 35mm grain, zero text.
```

---

#### 【专辑制作事件（4 张）】

#### P2-057（#130）　低音线不想只做背景（`melodic-bass-rewrite`）
- **目标路径**：`public/assets/events/special/melodic-bass-rewrite.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/melodic-bass-rewrite.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dynamic studio recording room angle focused low and close along the rosewood neck of an unbranded four-string bass guitar stepping boldly into the warm golden center spotlight ahead of the guitar amps. Expressive fingers glide high up the upper frets crafting a singing counter-melody, while behind the studio glass an illuminated digital screen displays one sweeping vivid cyan bass waveform ribbon arching playfully above muted guitar tracks (strictly zero text or labels). Audacious musical ambition transforming a song's skeleton. Crisp hand-drawn ink and editorial gouache, 35mm grain, zero text.
```

#### P2-058（#131）　节拍器该不该留下（`click-track-debate`）
- **目标路径**：`public/assets/events/special/click-track-debate.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/click-track-debate.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Symbolic studio-table close-up inside a quiet wood-paneled recording room: right at visual center sits a classic dark-wood pyramid mechanical metronome with its steel pendulum mid-swing beside an unplugged pair of coiled studio click headphones resting over an unbranded snare drum rim and wooden drumsticks. Cool crisp sea-salt cyan light casts razor-sharp parallel grid shadows across one side of the drumhead while warm loose amber dusk sunlight sweeps organically across the other side, capturing the poetic choice between grid precision and living human rubato breath. Pure still life, zero humans, zero text. Painterly anime film art, 35mm grain.
```

#### P2-059（#132）　写满音色参数的清单（`synth-layer-ledger`）
- **目标路径**：`public/assets/events/special/synth-layer-ledger.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/synth-layer-ledger.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Slightly elevated angle across a neat studio production table: open ring-bound engineering sheets display meticulous hand-drawn circular knob-position dials, colored signal-flow arrows, and neat horizontal track grids (strictly geometric symbols and colored pencil strokes only, zero letters or digits), flanked by color-coded rolls of console tape, a fine drafting pen, and an external SSD backup drive connected beside a softly glowing analog synth edge. Calm cool cyan studio clarity balanced with warm amber desk-lamp precision. High-craft indie studio discipline. Hand-drawn ink contours and gouache, 35mm grain, zero text.
```

#### P2-060（#133）　旧副歌里的毕业夏天（`old-chorus-rewrite`）
- **目标路径**：`public/assets/events/special/old-chorus-rewrite.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/old-chorus-rewrite.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Sun-drenched golden late-afternoon breeze blowing through an open rehearsal-room window overlooking lush green summer campus plane trees. On a sunlit wooden table lies an open dog-eared college-era spiral lyric notebook with slightly yellowed pages covered in faded blue-ink chord diagrams and abstract scribbled lines (zero readable text), held flat by a freshly sharpened wooden pencil and a shiny modern guitar capo, while a dried cicada-summer leaf and glowing warm dust motes drift across the notebook beside an acoustic guitar soundhole. Deep nostalgic tenderness bridging graduation summer and who the band has become. Editorial gouache anime film art, 35mm grain, zero text.
```

---

#### 【现场演出事件（4 张）】

#### P2-061（#134）　只剩十分钟的调音（`compressed-soundcheck`）
- **目标路径**：`public/assets/events/special/compressed-soundcheck.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/compressed-soundcheck.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Kinetic, breathless livehouse changeover scramble just minutes before doors open. On a half-lit stage swirling with fresh haze, five indie bandmates move in urgent synchronized motion—one hustling an unbranded amp cabinet into place, another plugging patch cables into a floor pedalboard, the drummer tightening a cymbal wingnut—while at the dark stage wing a stage manager taps an unmarked wristwatch urgently under harsh contrasting sea-salt cyan house work lights and warm amber backstage beams. High-velocity backstage adrenaline. Expressive hand-drawn ink lines and painterly cel shading, 35mm grain, zero text.
```

#### P2-062（#135）　没有排练过的返场（`encore-without-rehearsal`）
- **目标路径**：`public/assets/events/special/encore-without-rehearsal.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/encore-without-rehearsal.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Electric breathless backstage huddle just behind thick dark velvet wing curtains while a distant roaring sea of glowing audience lights and raised hands shimmers beyond the lit stage gap. Sweat-glistening and grinning wildly, the five bandmates lean heads together in a tight circle—drummer tapping drumsticks silently in an improvised tempo hint, guitarist flashing four fingers to call a chord key—bathed in blazing warm golden spill light from the live stage contrasting against deep indigo-teal backstage shadows. Pure untamed encore magic about to erupt. Indie anime film art, 35mm grain, zero text.
```

#### P2-063（#136）　耳返里的节拍突然消失（`failed-click-rehearsal`）
- **目标路径**：`public/assets/events/special/failed-click-rehearsal.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/failed-click-rehearsal.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dramatic mid-song focus inside a spacious rehearsal room: right in foreground left, a young guitarist-vocalist calmly pulls a dangling translucent in-ear monitor earpiece out of one ear and lets it swing down against their collar, locking steady intense eye contact straight across the room with the drummer behind gleaming cymbals and the bassist beside an unbranded amp. Crisp cool sea-salt cyan room light slices across their focused expressions as warm tungsten side bulbs highlight the unspoken eye-to-eye rhythmic trust binding the five players without a digital click. Dynamic indie anime film still, 35mm grain, zero text.
```

#### P2-064（#137）　安静得过分的第一排（`silent-front-row`）
- **目标路径**：`public/assets/events/special/silent-front-row.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/silent-front-row.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Unusual stage-edge reverse-angle viewpoint looking down across a low unbranded floor wedge monitor and mic stand cable onto the front row of a dim indie livehouse. Bathed in cool sea-salt cyan reflection from the stage lights, three or four audience members right against the barrier stand completely motionless with arms folded and inscrutable deadpan expressions—impossible to tell whether they are deeply mesmerized or totally unimpressed—while further back warm amber bar glow silhouettes looser swaying listeners. Subtle psychological tension of live performance. Painterly anime film still, 35mm grain, zero text.
```

---

#### 【设备器材事件（4 张）】

#### P2-065（#138）　贴满编号的效果器板（`pedalboard-labels`）
- **目标路径**：`public/assets/events/special/pedalboard-labels.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/pedalboard-labels.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Neat high-angle close-up on a dark rehearsal-room carpet where an unbranded multi-pedal guitar board is undergoing obsessive organization: strips of color-coded neon-teal, amber, and coral gaffer tape mark every stompbox edge and short right-angle patch cable (strictly color bars and abstract geometric dots only, zero letters or digits), surrounded by scissors, Velcro roll, zip ties, and an open sketchbook showing a clean color-coded square block layout diagram. Crisp warm tungsten overhead work beam against cool indigo floor shadows. Satisfying gearhead craftsmanship. Hand-drawn ink and gouache, 35mm grain, zero text.
```

#### P2-066（#139）　借来的老电子管音箱（`borrowed-vintage-amp`）
- **目标路径**：`public/assets/events/special/borrowed-vintage-amp.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/borrowed-vintage-amp.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Moody close-medium view behind a mysterious weathered 1980s open-back vacuum-tube guitar amplifier resting on an equipment crate in a dim rehearsal room (plain worn cream tolex and unmarked woven front cloth, strictly zero emblems or lettering). Peeking through the rear ventilation cage, five vintage glass power tubes burn with a hypnotic, slightly unpredictable molten amber-orange glow while two curious young musicians crouch cautiously beside it, one hand hovering delicately over an unmarked rotary knob as warm harmonic dust motes float in cool sea-salt cyan shadow. Charismatic temperamental vintage gear. Indie anime film art, 35mm grain, zero text.
```

#### P2-067（#140）　消失过一次的音色（`backup-synth-patches`）
- **目标路径**：`public/assets/events/special/backup-synth-patches.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/backup-synth-patches.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dramatic over-the-shoulder close-up in a dark midnight rehearsal corner: a wide-eyed keyboardist freezes with both hands suspended inches above an unbranded digital-analog hybrid synthesizer (accurate alternating 2-and-3 black keys) whose tiny backlit cyan LCD display shows only a stark blank empty bar and blinking cursor (zero letters or numbers), casting a chill pale-blue glow onto their tense face while a small spare metallic memory card and tangled USB backup cable rest on the dark wooden table edge beneath a warm corner lamp. The quiet heart-stopping panic of lost synth patches. Painterly anime film still, 35mm grain, zero text.
```

#### P2-068（#141）　松动的背带扣（`bass-strap-failure`）
- **目标路径**：`public/assets/events/special/bass-strap-failure.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/bass-strap-failure.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Tightly composed dynamic close-up on a dark rehearsal-room wooden floor: the glossy sea-salt teal lower horn of an unbranded electric bass rests safely across a padded gig bag right where a loose chrome strap button screw has slipped partway out of the frayed leather strap hole; immediately beside it lie a roll of matte-black stage gaffer tape on the left and a brand-new pair of gleaming heavy-duty brushed-steel mechanical strap locks resting on a small cloth on the right. Slanting warm amber spotlight and cool teal shadows dramatize this small mechanical crossroads between duct-tape thrift and rock-solid stage hardware. Pure still life, zero humans, zero text. Crisp hand-drawn ink and gouache, 35mm grain.
```

---

#### 【舆论与听众事件（3 张）】

#### P2-069（#142）　被贴错的风格标签（`wrong-genre-label`）
- **目标路径**：`public/assets/events/special/wrong-genre-label.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/wrong-genre-label.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Witty, atmospheric record-shop metaphor in painterly anime film style. Inside a cozy independent vinyl store bathed in warm tungsten shelf lights and cool rainy teal window reflection, a row of wooden record divider bins holds handmade album sleeves (abstract gouache covers only, zero text); right in the visual center sits the band's poetic indigo-and-teal indie record accidentally slotted behind a glaring mismatched neon-pink plastic category divider card (completely blank/abstract spiky icon only, strictly zero letters or words), catching a wry shaft of amber light. Clever visual storytelling about being mislabeled by critics. Editorial gouache, 35mm grain, zero text.
```

#### P2-070（#143）　陌生人的翻奏视频（`fan-cover-video`）
- **目标路径**：`public/assets/events/special/fan-cover-video.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/fan-cover-video.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Warm heartwarming evening inside a cozy cluttered college dorm or rented studio room: on a wooden desk sits an open laptop glowing warmly with a slightly amateur webcam video of an earnest smiling young listener strumming an acoustic guitar in their own bedroom (pure painted picture-in-picture, strictly zero video-player text or comments), while in the foreground the indie guitarist holds a fountain pen hovering tenderly over a blank hand-ruled chord-tab sheet and a spare guitar pick, smiling softly at the imperfect yet heartfelt fan cover. Soft amber desk lamp and cool evening teal window glow. Genuine artist-to-listener warmth. Hand-drawn indie anime film still, 35mm grain, zero text.
```

#### P2-071（#144）　只有一颗星的长评（`one-star-review`）
- **目标路径**：`public/assets/events/special/one-star-review.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/one-star-review.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Quiet heavy late-night moment at a dark rehearsal-room desk overlooking rain-streaked city midnight lights. Illuminated starkly by the cold cyan glow of a tablet screen displaying a single solitary lit star icon followed by four dark unlit empty star outlines and abstract grey lines beneath (strictly zero text, zero letters, zero numbers), a young indie songwriter rests their chin quietly on clasped hands beside a closed lyric notebook and a cold half-empty glass of water; in the warm shadowed doorway behind, a supportive bandmate leans silently holding two steaming paper cups of hot tea. Emotional restraint and quiet artistic resilience. Painterly anime film still, 35mm grain, zero text.
```

---

#### 【生活日常事件（3 张）】

#### P2-072（#145）　旧社团活动室的钥匙（`club-room-reunion`）
- **目标路径**：`public/assets/events/special/club-room-reunion.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/club-room-reunion.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Nostalgic golden late-afternoon sunlight pouring in dramatic diagonals through tall dusty windows into a nearly emptied Chinese university guitar-club room being vacated. Unpacked cardboard moving boxes, faded unmarked tape scars where old posters once hung on the pale-teal painted wall, and a lone scuffed wooden folding chair remain as five young bandmates stand together near the sunlit center looking around with quiet wistful smiles, one holding a worn brass clubroom key on a faded blue lanyard while an instant camera rests on a stack of boxes ready for a farewell group photo. Deep bittersweet college nostalgia. Editorial gouache anime film art, 35mm grain, zero text.
```

#### P2-073（#146）　堆满纸箱的周末（`moving-day`）
- **目标路径**：`public/assets/events/special/moving-day.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/moving-day.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Breezy sunny weekend afternoon on the narrow tree-shaded courtyard stairway of an older Chinese walk-up apartment building. Stacked brown taped moving cartons, a rolled-up rug, a desk lamp, and two hard-shell guitar cases pile high beside the curb as four or five bandmates in rolled-up sleeves laugh while passing heavy boxes down the stairs together in an improvised human chain, sweat shining under dappled golden afternoon light and cool sky-teal shadow beneath lush green trees. Authentic everyday friendship outside the rehearsal room. Hand-drawn ink contours and vibrant painterly gouache, 35mm grain, zero text.
```

#### P2-074（#147）　连续加班的一周（`overtime-week`）
- **目标路径**：`public/assets/events/special/overtime-week.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/overtime-week.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Poignant split-world dusk cityscape view from a high-rise office cubicle window. In the cold fluorescent-teal interior foreground, an exhausted young bandmate wearing a crumpled office shirt and blank work lanyard rests one tired hand on a laptop keyboard beside an untouched takeout coffee cup, while leaning patiently right beside their swivel chair stands a black padded guitar gig bag waiting to rush straight to night rehearsal. Outside the vast glass wall, distant twilight city streetlamps glow warm amber as evening deepens over the avenue. Quiet everyday heroism of day-job indie musicians. Painterly anime film still, 35mm grain, zero text.
```

---

#### 【行业与合作事件（4 张）】

#### P2-075（#148）　本地独立合辑的邀请（`compilation-invitation`）
- **目标路径**：`public/assets/events/special/compilation-invitation.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/compilation-invitation.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Intimate evening worktable inside a grassroots local indie record label loft bathed in warm amber pendant light and cool twilight window blue. Spread across the scarred wood tabletop sit a gleaming matte-black test vinyl pressing half-slipped from a plain kraft cardboard sleeve, five colorful cassette demo tapes contributed by local sibling bands (unmarked blank paper labels with abstract colored stripes only, zero text), a neat unsigned two-page sharing agreement with blank lines, and a fountain pen resting beside two ceramic espresso cups. Grassroots local scene solidarity and careful copyright boundaries. Editorial gouache anime film still, 35mm grain, zero text.
```

#### P2-076（#149）　迟迟没有到账的演出款（`promoter-payment-delay`）
- **目标路径**：`public/assets/events/special/promoter-payment-delay.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/promoter-payment-delay.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Moody late-night band-finance desk under a single low warm amber lamp and deep sea-salt teal shadow. Center-frame rests a crisp formal folded performance invoice sheet clipped beside a faded livehouse stage pass on a lanyard and a small neat stack of transportation receipts (all paper items strictly blank with abstract ruled columns and faint ink stamps only, zero legible letters or numbers); beside them lies a smartphone screen glowing softly cool cyan with an unanswered message thread silhouette. Quiet adult frustration of chasing overdue gig fees. Crisp hand-drawn ink and painterly gouache, 35mm grain, zero text.
```

#### P2-077（#150）　制作人的试听时段（`producer-listening-session`）
- **目标路径**：`public/assets/events/special/producer-listening-session.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/producer-listening-session.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Tense, reverent listening session inside a prestigious wood-diffuser recording studio control room. Seen from behind the broad leather console chair, a veteran Chinese music producer in a quiet dark cardigan leans slightly forward with eyes closed and one hand resting near the gleaming mahogany-trimmed analog mixing desk, completely absorbed in the playback pouring from twin studio reference monitors glowing with warm amber VU meters. Along the back sofa in crisp cool sea-salt cyan rim light, the young indie bandmates sit upright on the edge of their seats holding their breath while waiting for a single nod. High-stakes musical audition atmosphere. Indie anime film art, 35mm grain, zero text.
```

#### P2-078（#151）　平台编辑的十五分钟（`playlist-editor-meeting`）
- **目标路径**：`public/assets/events/special/playlist-editor-meeting.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/playlist-editor-meeting.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Bright minimalist glass-walled meeting room inside a modern music streaming headquarters overlooking a misty dusk metropolis. Across a pale clean conference table, a sharp young editorial curator wearing sleek wireless headphones rests one hand beside an open laptop glowing with an abstract rising colorful line graph (zero words or digits) and a tiny sandglass-like minimalist desk timer; facing them sits the indie bandleader sliding a single worn handmade lyric notebook and USB demo drive forward with quiet conviction, cool cyan office glass clashing softly against warm amber sunset reflection streaking across the table. Fifteen crisp minutes to pitch a soul. Painterly anime film still, 35mm grain, zero text.
```

---

### 2B-3 中后期转折与特殊结局分支事件专属图（14 张 · `MID_LATE_CAREER_SEEDS` + `SPECIAL_STORY_EVENTS`）

#### 【第 6–10 年转折期事件（4 张）】

#### P2-079（#152）　婚期与房贷压上日程表（`turning-point-marriage-mortgage`）
- **目标路径**：`public/assets/events/special/turning-point-marriage-mortgage.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/turning-point-marriage-mortgage.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Hushed evening inside a familiar lived-in rehearsal room: seated quietly around an upturned amp roadcase used as a makeshift table, a late-20s bandmate gently lays down a crimson-red Chinese wedding invitation envelope, an architectural apartment floorplan leaflet, and an open household ledger notebook (strictly blank/abstract diagram lines only, zero letters or numbers) right beside coiled guitar cables and an unplugged electric bass. Four bandmates look on in compassionate, weighty silence as cool twilight sea-salt teal falls across the room while a single warm amber lamp lights the fragile intersection between adult life and five-piece brotherhood. Deeply moving contemporary indie realism. Painterly anime film art, 35mm grain, zero text.
```

#### P2-080（#153）　爆款单曲后的风格绑架（`turning-point-viral-typecast`）
- **目标路径**：`public/assets/events/special/turning-point-viral-typecast.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/turning-point-viral-typecast.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Striking symbolic studio composition highlighting the trap of commercial typecasting. Along the bright warm-gold left side of a glossy rehearsal desk stand three identical cheerful pastel-colored commercial campaign folders and glossy brand gift boxes (completely unbranded, zero logos or text) lined up like carbon copies; across the moody deep sea-salt teal right half stands a solitary raw dark-indigo experimental guitar rig draped in wild tangled patch cables and a torn raw charcoal sketchbook page waiting to break new ground. Caught between both halves rests a weathered electric guitar leaning obliquely across the shadow boundary. Crisp editorial indie anime film art, 35mm grain, zero text.
```

#### P2-081（#154）　头部音综的跨界邀约（`turning-point-variety-show`）
- **目标路径**：`public/assets/events/special/turning-point-variety-show.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/turning-point-variety-show.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Grand cavernous television music-variety soundstage seen from the dramatic entrance tunnel looking out toward dazzling curved LED walls (pure abstract glowing golden and cyan light ribbons, strictly zero text or symbols), sweeping motorized crane cameras, and hundreds of glowing studio audience seats. Standing silhouetted side-by-side just inside the dark teal backstage threshold with their weathered instrument cases in hand, five indie bandmates pause before stepping into the blinding amber spectacle—half exhilarated by the massive platform, half wary of its bright theatrical machine. Monumental cinematic contrast. Hand-painted indie anime film key visual, 35mm grain, zero text.
```

#### P2-082（#155）　混音台前的推翻重录抉择（`turning-point-album-overhaul`）
- **目标路径**：`public/assets/events/special/turning-point-album-overhaul.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/turning-point-album-overhaul.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Intense late-night master-mixing control room bathed in deep indigo shadows and twin pools of warm glowing analog console VU meters and cool cyan screen tracks. Five bandmates stand gathered in hushed gravitas behind a wide multi-channel mixing console; the bandleader's outstretched fingertips hover just above the row of illuminated faders and master mute button, staring through the studio window glass into the empty dark live room where drums and unbranded amps wait silently to be re-tracked from scratch if they dare tear down a technically flawless but too-safe master. High-craft artistic integrity under midnight pressure. Painterly anime film still, 35mm grain, zero text.
```

---

#### 【第 11–15 年成熟期事件（5 张）】

#### P2-083（#156）　首专十周年纪念重制（`mature-debut-ten-year-reissue`）
- **目标路径**：`public/assets/events/special/mature-debut-ten-year-reissue.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/mature-debut-ten-year-reissue.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Sunlit studio table celebrating ten years since a band's debut record. Resting diagonally at center stands a luminous translucent sea-salt teal and marbled-amber deluxe collector's vinyl LP sliding halfway out of a thick textured art gatefold sleeve (pure abstract gouache landscape cover, strictly zero text or numerals), flanked by the band's original tattered ten-year-old demo master tape reel box, yellowing handwritten lyric scraps (illegible abstract scribbles), and a sleek open archival drive holding the original raw multitracks. Golden late-afternoon sunbeams slice across dust motes against cool teal studio walls. Poignant reverence for a decade of songs. Editorial gouache anime film art, 35mm grain, zero text.
```

#### P2-084（#157）　音乐节压轴夜的致敬邀请（`mature-festival-headliner-tribute`）
- **目标路径**：`public/assets/events/special/mature-festival-headliner-tribute.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/mature-festival-headliner-tribute.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Backstage evening canvas tent beside a colossal open-air festival main stage glowing with dusk amber and twilight cyan beams beyond the raised tent flap. Inside on a wooden roadcase sit two competing paper setlist sheets clipped beside a vintage vinyl record of a legendary classic Chinese rock predecessor (pure painted sleeve art, zero letters); five thirty-something indie bandmates in stage jackets lean in around the crate debating quietly as tens of thousands of distant audience silhouettes surge and chant under towering festival lighting trusses outside. Pride in one's own catalog versus honoring rock heritage. Hand-drawn ink and luminous gouache, 35mm grain, zero text.
```

#### P2-085（#158）　新生代乐队翻唱你们的旧作爆火（`mature-young-band-cover`）
- **目标路径**：`public/assets/events/special/mature-young-band-cover.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/mature-young-band-cover.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Joyous intergenerational indie livehouse night viewed from the shadowy dark wings just offstage. Out under blazing golden tungsten and sea-salt teal spotlights on the intimate club stage, a fiery young twenty-year-old four-piece band pours their hearts into covering an old beloved anthem before a jumping youthful crowd; standing right in the dim backstage curtain shadow in the foreground, two veteran indie bandmates in their mid-30s watch them with misty eyes and proud, moved smiles, holding a worn guitar case ready to walk out and share the final chorus. Passing the torch across generations. Painterly anime film still, 35mm grain, zero text.
```

#### P2-086（#159）　老录音师转让的复古模拟台（`mature-studio-upgrade-bet`）
- **目标路径**：`public/assets/events/special/mature-studio-upgrade-bet.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/mature-studio-upgrade-bet.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Inside a retiring veteran sound engineer's storied analog studio packed with half-taped equipment boxes under golden sunset dust beams. Occupying the majestic center stands a massive, gleaming vintage walnut-trimmed analog mixing console lined with rows of tactile cream and charcoal rotary knobs, long silver faders, and softly glowing warm amber needle VU meters (strictly zero printed logos or readable numbers). Beside the console, the silver-haired elder engineer gently rests an affectionate hand on the wooden armrest while two awestruck indie bandmates run reverent eyes across this once-in-a-lifetime cathedral of analog sound. Warm nostalgic dignity and heavy financial awe. Editorial gouache anime film art, 35mm grain, zero text.
```

#### P2-087（#160）　十年老友的深夜倦怠长谈（`mature-member-burnout-talk`）
- **目标路径**：`public/assets/events/special/mature-member-burnout-talk.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/mature-member-burnout-talk.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Quiet empty sidewalk curb outside a closing late-night restaurant long after a celebration banquet has scattered. Seated side-by-side on the low stone street step beneath a single flickering warm sodium streetlamp against deep rainy midnight teal shadows, two longtime indie bandmates in their mid-30s sit in unhurried, vulnerable quiet; one leans elbows on knees staring down at a scuffed leather guitar case resting between their shoes, while the other quietly sets down two warm canned teas and listens without interrupting. Profound unspoken exhaustion and decade-deep friendship. Tender indie anime film cinema still, 35mm grain, zero text.
```

---

#### 【第 16–20 年生涯后期事件（3 张）】

#### P2-088（#161）　四十岁前夜的体力账单（`late-career-body-and-tour`）
- **目标路径**：`public/assets/events/special/late-career-body-and-tour.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/late-career-body-and-tour.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film still-life illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Intimate poignant late-night tour dressing-room bench and high-speed train window atmosphere blended into a quiet backstage mirror table. Spread across the scarred dressing table beneath warm bare tungsten vanity bulbs rest an unrolled dark neoprene lumbar support belt, a neat packet of herbal muscle-relief patches (blank plain white-and-teal packaging, zero text), a stainless thermos flask of hot ginger tea, custom translucent in-ear acoustic earplugs in an open tin, and a worn laminated tour lanyard draped beside a glowing guitar tuner against deep midnight indigo reflections outside the backstage window. Honest, dignified tenderness of aging rock musicians still honoring the road. Pure still life, zero humans, zero text. Painterly anime film art, 35mm grain.
```

#### P2-089（#162）　听歌习惯彻底改写的那一年（`late-career-era-shift`）
- **目标路径**：`public/assets/events/special/late-career-era-shift.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/late-career-era-shift.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Dramatic evening metro-plaza and listening-room juxtaposition capturing a seismic shift in how the world listens to music. In the warm amber foreground of a quiet dark-wood vinyl lounge, a heavy black 12-inch vinyl record spins steadily under a gleaming metal tonearm beside a cushioned armchair and steaming mug—a forty-minute listening ritual; through the tall rain-misted panoramic glass wall right behind stretches a glittering futuristic night cityscape awash in icy cyan holographic vertical video ribbons and fleeting geometric color flashes (strictly zero text, zero ads, zero faces) rushing past rushing commuters wearing sleek earbuds. Poetic meditation on permanence versus fleeting algorithms. Hand-drawn ink and editorial gouache, 35mm grain, zero text.
```

#### P2-090（#163）　音乐学院与青训营的客座邀约（`late-career-mentor-offer`）
- **目标路径**：`public/assets/events/special/late-career-mentor-offer.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/late-career-mentor-offer.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Sun-drenched afternoon inside an airy conservatory music classroom with tall arched windows casting bright golden-amber and cool sky-teal light across pale oak floorboards. Standing naturally beside a weathered electric guitar resting against an unmarked practice amp and a wooden podium holding an unbranded cream formal invitation folder (zero text), a seasoned veteran indie musician in their late 30s speaks warmly with expressive gestures to a semicircle of eager young college band students clutching basses, drumsticks, and open blank chord pads, listening with sparkling admiration. Quiet pride of twenty years distilled into mentorship. Painterly indie anime film art, 35mm grain, zero text.
```

---

#### 【特殊结局分支事件（2 张 · `SPECIAL_STORY_EVENTS`）】

#### P2-091（#164）　巅峰之夜的谢幕提议（`special-farewell-encore-proposal`）
- **目标路径**：`public/assets/events/special/special-farewell-encore-proposal.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/special-farewell-encore-proposal.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Monumental breathless stillness in the grand backstage corridor of a ten-thousand-seat stadium moments after a legendary peak encore. Through the towering heavy doors slightly ajar behind them, fading golden confetti drifts across empty volumetric amber-and-cyan arena beams; in the foreground quiet shadow stand the five triumphant, sweat-glistening bandmates pausing beside a poised veteran documentary director holding out a dark film-reel clapperboard and sleek black proposal dossier (strictly blank, zero letters or markings), offering to freeze their glory forever at its brightest peak. Sweeping mythic gravity and bittersweet choice. Masterpiece indie anime film key visual, 35mm grain, zero text.
```

#### P2-092（#165）　把排练室变成独立厂牌（`special-indie-label-founding`）
- **目标路径**：`public/assets/events/special/special-indie-label-founding.webp`（含 `-512.webp`）
- **原图归档**：`originals/events/special/special-indie-label-founding.png`
- **画幅与尺寸**：16:9 · `1536×864` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_CROP_16_9` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x864 wide 16:9 cinematic indie anime film event still for Stay for the Encore, a contemporary Chinese indie rock band game. Radiant sunrise gold and crisp dawn sea-salt teal streaming across a spacious sunlit converted brick-loft creative studio ready to become an independent record label headquarters. Spread over a long solid-oak architect's table lie blue-tinted studio floorplan blueprints (abstract room shapes only, zero words), a wall shelf lined with framed blank-art vinyl records and master tapes, unbranded guitars standing proudly in the background, and a gleaming vintage fountain pen poised above an open founding charter binder flanked by five porcelain coffee mugs and trusted indie-scene allies gathered warmly around the table. Hopeful, visionary transition from legends on stage to keepers of the flame for the next generation. Editorial gouache anime film art, 35mm grain, zero text.
```

---

## 五、Batch 2C：18 位角色「舞台演出 / 高光神态」第二套立绘（18 张 · Priority P1）

> **统一规格与角色锁脸指令**：
> - 所有 18 张舞台高光立绘均为 `1:1` 方形，主图 `1024×1024` WebP + `-512.webp` (`512×512`) + `-256.webp` (`256×256`)，目标路径 `public/assets/portraits/stage/<id>-stage.webp`，原图归档 `originals/portraits/stage/<id>-stage.png`。
> - **必须传入对应 Phase 1 原图作为 Reference Image 1**（路径见每条的「立绘参考」），严格保持五官、发型、年龄、标志性穿搭配色与专属乐器完全一致，仅将神态、动作、舞台聚光灯与现场氛围升级为「舞台演出高光版」。
> - **构图安全线**：人脸中心锚定在 `(50% x, 36% y)`，发顶自画面顶部向下约 `10%` 起步并保留清晰舞台背景空气带，确保圆形头像居中裁切绝不切头。每张均须追加 `MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`。

### 2C-1 主角形象 · 舞台高光版（6 张 · `src/data/avatars.ts`）

#### P2-093（#166）　霓虹短发 · 舞台高光版（`player-neon-stage`）
- **目标路径**：`public/assets/portraits/stage/player-neon-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/player-neon-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/player/player-neon.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same androgynous East Asian indie-rock vocalist-guitarist in their early 20s with messy short jet-black hair and the subtle faded dusty-rose streak near the temple, wearing the worn charcoal vintage leather-trimmed canvas jacket over a faded off-white tee and patterned woven cloth guitar strap. Captured at an electrifying live concert climax: leaning passionately toward an unbranded chrome vocal microphone positioned slightly off-center so their whole face remains unobstructed, eyes blazing with fearless euphoria mid-chorus, light sheen of live-stage sweat, hands strumming the upper body of their unbranded electric guitar visible along the lower third. Blazing warm magenta-amber spotlight rim light slashes across deep sea-salt cyan concert haze and glowing bokeh crowd lights behind. Clean hand-drawn ink linework, refined cel-painterly lighting, 35mm grain, zero text.
```

#### P2-094（#167）　青灰长发 · 舞台高光版（`player-seafoam-stage`）
- **目标路径**：`public/assets/portraits/stage/player-seafoam-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/player-seafoam-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/player/player-seafoam.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same androgynous East Asian indie-rock songwriter in their early 20s with soft muted seafoam-ash shoulder-length layered hair, wearing the oversized slate-navy cotton button-up shirt with rolled sleeves and a cloth strap carrying their vintage maple-neck unbranded electric guitar. Captured mid-performance during an ethereal hushed bridge: eyes softly half-closed in serene, luminous emotional rapture, lips slightly parted singing gently near an unobtrusive dark stage mic at lower-side edge while natural fingers ring an airy chord along the maple guitar neck. Glowing cool sea-salt cyan backlighting forms a poetic halo along the seafoam hair edges, balanced by warm tungsten amber stage edge-light and floating golden dust motes in velvety dark-indigo venue mist. Crisp hand-drawn ink lines, painterly atmosphere, 35mm grain, zero text.
```

#### P2-095（#168）　琥珀卷发 · 舞台高光版（`player-amber-stage`）
- **目标路径**：`public/assets/portraits/stage/player-amber-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/player-amber-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/player/player-amber.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same androgynous East Asian indie-rock frontperson in their early 20s with fluffy warm amber-brown wavy hair, wearing the faded cream vintage tee (abstract faded pattern only, zero text) layered under the open olive corduroy overshirt with woven guitar strap across one shoulder. Caught in a dazzling burst of live joy at the chorus peak: head turned slightly outward toward the cheering hall with an infectious radiant wide smile and crinkled shining eyes, strumming energetically across the upper body of their unbranded electric guitar while leaning past a chrome vocal mic. Radiant golden-amber tungsten spotlight beams rim-light every bouncy amber curl against deep charcoal-indigo stage depth shimmering with warm bokeh crowd lights and hints of cool teal smoke. Lively expressive indie anime film linework, 35mm grain, zero text.
```

#### P2-096（#169）　冷银碎发 · 舞台高光版（`player-silver-stage`）
- **目标路径**：`public/assets/portraits/stage/player-silver-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/player-silver-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/player/player-silver.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same androgynous East Asian indie-rock guitarist in their early 20s with choppy cool silver-grey medium-short hair swept subtly across the brow, tiny matte-black stud earring, wearing the charcoal mock-neck knit top beneath the structured dark slate chore jacket. Transformed into razor-sharp live-stage magnetism: leaning slightly forward into a biting electric guitar riff on an unbranded dark-teal solid-body guitar visible across the lower torso, intense focused eyes locked straight ahead with a subtle fierce spark, silver hair catching crisp icy steel-cyan overhead truss beams intersected by a hot warm tungsten amber rim light cutting through smoky concert shadows. Refined hand-drawn ink contours, cinematic painterly contrast, 35mm grain, zero text.
```

#### P2-097（#170）　红帽黑发 · 舞台高光版（`player-redcap-stage`）
- **目标路径**：`public/assets/portraits/stage/player-redcap-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/player-redcap-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/player/player-redcap.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the cap and hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same androgynous East Asian indie-rock bandleader in their early 20s with sweat-tousled black hair peeking from beneath the faded brick-red baseball cap worn backwards, wearing the washed khaki utility vest over a charcoal long-sleeve tee with a small blank notebook tucked into the chest pocket. Bursting with infectious live momentum: grinning brightly mid-call to the crowd as they drive a buoyant rhythm chord on an unbranded electric guitar slung diagonally across their chest, gripping their tortoiseshell pick cleanly between thumb and index finger in motion. Dramatic warm amber festival-stage spotlights and swirling cool sea-salt cyan air illuminate stage rigging and cheering bokeh lights in the night haze behind. Energetic indie animation film art, 35mm grain, zero text.
```

#### P2-098（#171）　午夜蓝发 · 舞台高光版（`player-midnight-stage`）
- **目标路径**：`public/assets/portraits/stage/player-midnight-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/player-midnight-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/player/player-midnight.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same androgynous East Asian indie-rock rhythm guitarist in their early 20s with neat midnight-blue-black short hair, thin round wire-frame glasses, wearing the clean matte-black linen shirt with a simple dark strap supporting an unbranded rhythm electric guitar across their lower chest. Captured at a deeply moving live chorus moment: wearing a steady, radiant empathetic smile while glancing slightly sideways as if syncing warmly with their bandmates, singing softly near a slender stage microphone positioned off to the side while delicate warm amber bokeh and cool sea-salt cyan concert beam reflections shimmer softly on the lenses of their round glasses. Velvety deep midnight-blue stage background lit with luminous hanging spotlights and gentle atmospheric haze. Delicate painterly indie anime film portrait, 35mm grain, zero text.
```

---

### 2C-2 可招募队友 · 舞台高光版（12 张 · `src/data/candidates.ts`）

#### P2-099（#172）　顾言川 · 舞台高光版（`gu-yanchuan-stage` · 主音吉他）
- **目标路径**：`public/assets/portraits/stage/gu-yanchuan-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/gu-yanchuan-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/gu-yanchuan.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, glasses, wardrobe, and guitar: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 23-year-old Chinese male lead guitarist Gu Yanchuan with slightly sweat-tousled neat dark black hair and thin matte-black rectangular glasses, wearing his olive-charcoal cotton field jacket over a heather grey crew-neck tee. Caught at the transcendent peak of a live guitar solo: normally restrained perfectionism ignited into fiery devotion, brow slightly drawn in intense concentration, lips subtly tight with passion as warm golden tungsten spotlight flares sharply across his rectangular glasses. Both natural hands execute an accurate singing upper-fret string bend on his classic deep wine-red unbranded Les Paul electric guitar (six strings, completely blank plain headstock, zero logos) against dramatic sea-salt cyan stage beams and dark bokeh concert mist. Crisp ink lines, painterly film shading, 35mm grain, zero text.
```

#### P2-100（#173）　林见夏 · 舞台高光版（`lin-jianxia-stage` · 主音吉他）
- **目标路径**：`public/assets/portraits/stage/lin-jianxia-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/lin-jianxia-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/lin-jianxia.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, wardrobe, and guitar: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the top of her high ponytail (entire hair silhouette clear inside frame with crown air above, face centered at 50% x, 36% y). The same 22-year-old Chinese female lead guitarist Lin Jianxia with her dynamic high dark-chestnut ponytail and loose strands whipping mid-motion, wearing her faded washed-black denim trucker jacket with pushed-up sleeves over a charcoal tank top. Pure unleashed stage-animal blaze: tilting slightly forward with a fierce, dazzling open-mouthed jubilant grin and blazing sparkling eyes, tearing into an electrifying riff on her worn vintage off-white unbranded Stratocaster electric guitar (six steel strings, completely blank unmarked maple headstock, zero logos). Intense warm tangerine-amber spotlights explode behind her through swirling sea-salt teal concert smoke and blazing lens-flare bokeh specks. Kinetic hand-drawn ink strokes and luminous painterly shading, 35mm grain, zero text.
```

#### P2-101（#174）　周既白 · 舞台高光版（`zhou-jibai-stage` · 主音吉他）
- **目标路径**：`public/assets/portraits/stage/zhou-jibai-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/zhou-jibai-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/zhou-jibai.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, wardrobe, and guitar: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 24-year-old Chinese male shoegaze lead guitarist Zhou Jibai with soft fluffy ash-grey tousled hair lightly brushing his eyebrows, slender build, wearing his oversized dusty slate-blue corduroy overshirt over a cream waffle-knit tee. Completely enveloped in a shimmering wall of live reverb on stage: head gently bowed a few degrees with a luminous, dreamlike serene half-smile and softly glistening eyes, expressive slender hands strumming airy textured chords across his vintage unbranded offset Jazzmaster electric guitar slung comfortably across his chest (six strings, completely plain blank headstock). Dreamy sea-salt cyan and cool violet-blue stage mist wraps around him like twilight sea fog, kissed by tiny golden tungsten dust motes and distant amber amp glow. Poetic indie anime film key visual, 35mm grain, zero text.
```

#### P2-102（#175）　许知遥 · 舞台高光版（`xu-zhiyao-stage` · 贝斯）
- **目标路径**：`public/assets/portraits/stage/xu-zhiyao-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/xu-zhiyao-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/xu-zhiyao.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, wardrobe, and bass: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 23-year-old Chinese female bassist Xu Zhiyao with her clean chin-length black bob hair and soft blunt bangs swaying lightly with the beat, wearing her cozy oatmeal knit vest over a striped cotton long-sleeve shirt. Glowing with steadfast onstage joy: beaming warmly with a radiant loyal smile and bright sparkling eyes glancing slightly sideways toward the rhythm section, natural right-hand fingers finger-plucking steady warm notes on the four metallic strings of her vintage lake-teal unbranded Precision Bass (strictly four strings and completely blank plain headstock, zero logos). Warm golden tungsten concert spotlights halo her dark bob hair against cool sea-salt cyan venue mist and warmly lit bokeh crowd silhouettes behind. Heartfelt nostalgic indie anime film portrait, 35mm grain, zero text.
```

#### P2-103（#176）　唐闻舟 · 舞台高光版（`tang-wenzhou-stage` · 贝斯）
- **目标路径**：`public/assets/portraits/stage/tang-wenzhou-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/tang-wenzhou-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/tang-wenzhou.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, stubble, wardrobe, and exact 5-string black bass: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 25-year-old Chinese male session bassist Tang Wenzhou with slightly wavy dark-brown short hair, light jawline stubble, wearing his dark espresso canvas workwear jacket with slightly upturned collar over a black tee. Radiating effortless veteran live-stage composure: leaning solidly into a deep pocket groove with a cool, deeply confident subtle smirk and grounded keen eyes, strong hands playing his matte-black unbranded FIVE-STRING electric bass across his chest. CRITICAL INSTRUMENT ACCURACY: draw strictly FIVE clearly separated parallel metallic bass strings along the fretboard and pickups, and if the matte-black headstock is visible show FIVE cloverleaf tuning keys in classic 4+1 layout (four on the upper edge, one on the lower edge), strictly zero logos. Dramatic warm sodium-amber rim light cuts sharply against deep smoky sea-salt teal concert shadows and soft stage truss bokeh. Cinematic indie anime film portrait, 35mm grain, zero text.
```

#### P2-104（#177）　沈安宁 · 舞台高光版（`shen-anning-stage` · 贝斯）
- **目标路径**：`public/assets/portraits/stage/shen-anning-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/shen-anning-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/shen-anning.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, headphones, wardrobe, and bass: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 22-year-old Chinese female bassist Shen Anning with sleek long dark purple-black hair and wispy bangs catching vibrant live movement, signature studio monitor headphones resting around her neck, wearing her oversized charcoal streetwear zip-hoodie layered over a muted lavender tee. Electrifying onstage charisma: tossing a witty, dazzling confident smirk straight toward the crowd with sharp shining eyes as her nimble fingers pluck a bold melodic bassline on her sleek metallic silver-grey unbranded four-string Jazz Bass (four parallel strings, zero logos). Luminous sea-salt cyan, cool violet-magenta, and warm tungsten amber concert beams slice dramatically through dark hazy livehouse air behind her, creating crisp painterly reflections across the metallic bass finish. Contemporary East Asian indie anime film illustration, 35mm grain, zero text.
```

#### P2-105（#178）　魏行之 · 舞台高光版（`wei-xingzhi-stage` · 鼓手）
- **目标路径**：`public/assets/portraits/stage/wei-xingzhi-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/wei-xingzhi-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/wei-xingzhi.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, buzzcut, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the head (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 24-year-old Chinese male drummer Wei Xingzhi with his clean short buzzcut, athletic lean build, wearing his clean heather-grey zip track jacket slightly unzipped over a white cotton tee. Seated upright in rock-solid command behind his gleaming acoustic drum kit mid-concert: faint glistening beads of sweat on his brow, calm unwavering laser-focused gaze carrying a quiet resolute spark as both natural hands drive worn maple drumsticks cleanly mid-downbeat above shimmering unbranded brass hi-hat and crash cymbals framing the lower corners. Crisp overhead golden-amber spotlight and cool sea-salt teal stage mist carve sculptural rim lighting across his shoulders and spinning metallic cymbal edges. Grounded, heroic indie anime film portrait, 35mm grain, zero text.
```

#### P2-106（#179）　苏棠 · 舞台高光版（`su-tang-stage` · 鼓手）
- **目标路径**：`public/assets/portraits/stage/su-tang-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/su-tang-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/su-tang.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above her flying hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 23-year-old Chinese female drummer Su Tang with windswept reddish-auburn layered short hair tossing dynamically in concert motion, wearing her black sleeveless ribbed top with silver chain detail and athletic tape wrapped loosely around one wrist. Caught at an explosive euphoric live-drum peak: head tipped slightly forward with a fierce, wild triumphant laugh-grin and blazing bright eyes as she swings a worn maple drumstick sharply through bright motion air toward a gleaming brass crash cymbal framing the lower-side edge (completely unmarked plain bronze cymbals, zero logos). Blazing vermilion-amber stage spotlights erupt behind her through dense deep sea-salt teal haze and sparkling backlit air motes. High-voltage expressive indie anime movie key visual, 35mm grain, zero text.
```

#### P2-107（#180）　韩子墨 · 舞台高光版（`han-zimo-stage` · 鼓手）
- **目标路径**：`public/assets/portraits/stage/han-zimo-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/han-zimo-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/han-zimo.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, curly hair, headphones, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above his hair and headphone band (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 22-year-old Chinese male drummer and beat experimenter Han Zimo with messy dark blue-black natural curly hair, wearing his large vintage studio headphones over his ears (one cup slightly shifted back to hear the live room) and his relaxed teal-grey vintage sweatshirt. Captured mid-groove inventing a playful live rhythmic turn: eyes wide with sparkling delight and an exuberant open grin as his expressive hands flick wire brushes and sticks dynamically over unbranded brass cymbals and drum rims rising along the lower frame. Vivid electric sea-salt cyan and warm tungsten amber concert beams crisscross the smoky livehouse background with soft glowing bokeh lights. Fresh tactile East Asian indie anime film art, 35mm grain, zero text.
```

#### P2-108（#181）　陈星遥 · 舞台高光版（`chen-xingyao-stage` · 键盘）
- **目标路径**：`public/assets/portraits/stage/chen-xingyao-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/chen-xingyao-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/chen-xingyao.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, wardrobe, and vintage synth: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 23-year-old Chinese female keyboardist Chen Xingyao with soft shoulder-length straight black hair tucked gently behind one ear, wearing her soft cream chunky knit cardigan over a muted sage-grey blouse. Captured during a luminous emotional encore crescendo: looking gently up toward the glowing concert hall with tear-bright empathetic eyes and a radiant serene smile, graceful fingers spread expressively across the lower foreground on the ivory keys of her compact unbranded wood-cheek vintage analog synthesizer (strictly accurate alternating groups of two and three black keys, zero markings). A warm golden tungsten spotlight halos her hair and knit shoulders while velvety sea-salt teal mist and starry warm-white audience bokeh shimmer softly across the deep concert hall behind. Tender, deeply moving indie anime film portrait, 35mm grain, zero text.
```

#### P2-109（#182）　宋清和 · 舞台高光版（`song-qinghe-stage` · 键盘）
- **目标路径**：`public/assets/portraits/stage/song-qinghe-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/song-qinghe-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/song-qinghe.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, and wardrobe: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 24-year-old Chinese male keyboardist and rig engineer Song Qinghe with neat dark charcoal-grey short hair, wearing his crisp dark slate-blue button-down shirt with sleeves neatly rolled to his forearms. Poised in sharp, commanding live performance flow behind his sleek unbranded stage synthesizer workstation visible along the lower foreground (strictly accurate alternating groups of two and three black keys, subtle glowing cyan and amber LED dots, completely blank unmarked chassis): calm keen eyes alive with rare unmistakable pride and a composed confident half-smile as one hand plays precise voicings while the other smoothly sweeps a live filter dial. Clean steel-cyan concert beams intersect a subtle warm tungsten rim light against dark atmospheric stage rigging and blurred venue depth. Crisp refined indie anime film illustration, 35mm grain, zero text.
```

#### P2-110（#183）　陆思弦 · 舞台高光版（`lu-sixian-stage` · 键盘）
- **目标路径**：`public/assets/portraits/stage/lu-sixian-stage.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/portraits/stage/lu-sixian-stage.png`
- **立绘参考**：`output/imagegen/indie-rock/originals/portraits/candidates/lu-sixian.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（人脸中心 `50% x, 36% y`）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `PORTRAIT_STAGE_FRAMING` + `STRICT_PROHIBITIONS`

```text
Using Reference Image 1 to strictly preserve exact character identity, face, hair, wardrobe, and analog synth: one full-bleed original 1024x1024 square live-stage character portrait for Stay for the Encore, a contemporary Chinese indie rock band game. Chest-up to waist-up framing with generous headroom above the hair (crown starting one-tenth from top, face centered at 50% x, 36% y). The same 22-year-old Chinese female synth artist and arranger Lu Sixian with long chestnut-brown hair cascading loosely across her shoulders, wearing her oversized matte-black hooded sweatshirt. Transfixed in hypnotic onstage brilliance as her synth swells fill the hall: intense, luminous absorbed artistic gaze with a faint electric lift at the corner of her lips, long fingers sculpting both a sweeping analog modulation knob and accurate alternating two-and-three black keys on her compact unbranded synthesizer at the lower edge, whose glowing violet-teal indicator LEDs wash upward across her cheek. Dramatic misty sea-salt cyan and cool indigo-violet concert backlighting meets a subtle warm amber tungsten edge light shimmering across drifting stage haze. Atmospheric East Asian indie anime film art, 35mm grain, zero text.
```

---

## 六、Batch 2D：扩展独立黑胶封面底图 + 特色机缘卡插画（19 张 · Priority P2）

### 2D-1 扩展无字诗意独立摇滚黑胶封面底图（9 张）

> **统一规格**：所有 9 张封面均为 `1:1` 方形纯艺术底图，主图 `1024×1024` WebP + `-512.webp` (`512×512`) + `-256.webp` (`256×256`)，目标路径 `public/assets/albums/indie/<slug>.webp`，原图归档 `originals/albums/indie/<slug>.png`。与 Phase 1 的 `city-noise`、`night-route`、`stage-light` 构成 12 张完整华语独立摇滚黑胶封面库。严禁出现人物、黑胶唱片实体、封套样机、留白边框或任何文字数字。每张均须追加 `MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`。

#### P2-111（#184）　雨夜立交桥（`rainy-overpass`）
- **目标路径**：`public/assets/albums/indie/rainy-overpass.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/rainy-overpass.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, letters, people, vehicles, or vinyl packaging mockups. Dramatic low-angle architectural night view looking up at sweeping concrete ribbons of an urban highway overpass curving gracefully through fine summer midnight drizzle. Tall sodium-amber highway lamps cast long luminous golden light streaks and watery halos across slick dark asphalt while the shadowed undersides of massive concrete piers glow deep charcoal-indigo and sea-salt teal against mist-softened apartment lights far in the background. Restrained, iconic editorial gouache and risograph-inspired 35mm analog film grain texture filling the entire square edge to edge.
```

#### P2-112（#185）　凌晨便利店（`midnight-mart`）
- **目标路径**：`public/assets/albums/indie/midnight-mart.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/midnight-mart.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, signage, letters, people, or vinyl packaging mockups. Solitary quiet corner convenience store glowing like a warm lighthouse on an empty rain-washed city street at 3 AM. Its minimalist awning features only clean blank colored horizontal stripes of sea-salt teal and dusty amber (strictly zero brand marks or shop lettering), while through the misted wide glass storefront soft fluorescent-cyan and warm tungsten interior light pours out onto dark wet sidewalk puddles, illuminating two empty plastic outdoor stools beside a quiet glowing vending alcove. Deeply lonely yet tender contemporary Chinese midnight atmosphere in hand-painted editorial gouache with crisp ink lines and 35mm film grain.
```

#### P2-113（#186）　磁带卡座（`cassette-deck`）
- **目标路径**：`public/assets/albums/indie/cassette-deck.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/cassette-deck.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, numbers, brand marks, hands, or vinyl mockups. Intimate graphic straight-on close-up of a vintage brushed-metal analog cassette tape deck glowing softly in a dim midnight room. Through the clear smoked-plastic tape window sits a translucent sea-salt teal audio cassette with dark magnetic ribbon wound between two spoked white reels; beside it glow twin recessed analog VU meter windows radiating warm amber-gold light with delicate needle silhouettes (strictly blank unmarked scales, zero numerals or lettering anywhere on the deck or tape). Subtle cool cyan moonlight reflects off the chamfered metal buttons and dust particles in rich painterly gouache and crisp dry ink contours, 35mm film grain.
```

#### P2-114（#187）　黄昏空球场（`dusk-court`）
- **目标路径**：`public/assets/albums/indie/dusk-court.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/dusk-court.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, people, or vinyl packaging mockups. Empty weathered Chinese neighborhood or university outdoor concrete basketball court at the hush of late summer twilight. A tall rusted metal backboard and wind-stirred frayed nylon hoop net stand silhouetted slightly off-center against an enormous painterly sunset sky shifting from deep sea-salt teal zenith down to glowing warm amber-apricot clouds, while long diagonal shadows stretch across cracked turquoise-and-terracotta painted court lines beside dark leafy plane trees and a single solitary distant glowing apartment window. Quiet bittersweet youth nostalgia rendered in lush editorial gouache, dry ink lines, and 35mm analog grain.
```

#### P2-115（#188）　雾中海堤码头（`coastal-pier`）
- **目标路径**：`public/assets/albums/indie/coastal-pier.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/coastal-pier.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, people, boats with lettering, or vinyl packaging mockups. Minimalist atmospheric view looking straight down a weathered wet concrete coastal pier disappearing into thick luminous blue-teal sea mist at dusk. A single slender rusted harbor lamp post near the pier's vanishing end glows warmly in amber-gold, casting a shimmering broken reflection across glassy dark charcoal-indigo ripples while white sea foam gently laps concrete pilings and coiled heavy mooring rope rests silently in the lower foreground. Quiet northern-coast shoegaze melancholy painted in tactile layered gouache with subtle 35mm film grain.
```

#### P2-116（#189）　夜行列车窗灯（`train-window`）
- **目标路径**：`public/assets/albums/indie/train-window.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/train-window.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, people, signs, or vinyl packaging mockups. View from inside an empty quiet vintage green-train sleeper compartment at midnight looking squarely through the softly framed rectangular window out into the rushing nocturnal countryside. Inside the dim charcoal-teal cabin corner, an empty small fold-down windowsill table holds a solitary glass jar of cooling tea beside a softly swaying pale linen curtain catching warm amber cabin glow; outside through the condensation-misted pane, distant village streetlights and passing crossing beacons smear into painterly golden and cyan ribbons against dark ink-blue rolling hills under a faint crescent moon. Hypnotic wanderlust of overnight indie tours in editorial gouache and 35mm film grain.
```

#### P2-117（#190）　阁楼天窗（`attic-skylight`）
- **目标路径**：`public/assets/albums/indie/attic-skylight.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/attic-skylight.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, people, or vinyl packaging mockups. Serene poetic interior of an old slanted-ceiling city attic room looking diagonally upward toward a tall open steel-framed skylight window. Deep early-dawn sea-salt teal sky and drifting pale clouds gleam outside above neighboring tiled rooftops, pouring a sharp luminous geometric rectangle of cool morning skylight straight across worn floorboards where it meets the gentle lingering warm tungsten glow of a small forgotten floor lamp left on all night beside a lone potted green monstera leaf and floating dust motes. Quiet sanctuary of bedroom songwriting, rendered in refined hand-drawn ink contours, clean painterly gouache, and 35mm grain.
```

#### P2-118（#191）　褪色老影院座椅（`faded-cinema`）
- **目标路径**：`public/assets/albums/indie/faded-cinema.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/faded-cinema.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, seat numbers, exit signs, people, or vinyl packaging mockups. Melancholic, sculptural diagonal composition inside an empty old neighborhood movie theater after the credits have faded. Neat rows of vintage faded wine-terracotta velvet flip-up seats (completely unmarked, zero seat number plates) stand motionless in velvety charcoal-indigo darkness, with one lone seat folded down in the center catching a slanting silver-cyan projector light beam rich with floating golden dust particles slicing down from the upper corner. Dreamy cinematic solitude painted in expressive editorial gouache with crisp hand-drawn ink detail and 35mm analog film grain.
```

#### P2-119（#192）　雪夜公交站（`snowy-bus-stop`）
- **目标路径**：`public/assets/albums/indie/snowy-bus-stop.webp`（含 `-512.webp`, `-256.webp`）
- **原图归档**：`originals/albums/indie/snowy-bus-stop.png`
- **画幅与尺寸**：1:1 · `1024×1024` WebP（纯艺术无字无封套）
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SQUARE_FULL_BLEED` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1024x1024 square poetic Chinese indie-rock album cover illustration for Stay for the Encore, strictly NO text, route numbers, advertisements, people, or vinyl packaging mockups. Hushed winter midnight at an empty glass-sheltered Chinese city bus stop during a gentle snowfall. A blank frosted-glass shelter panel (glowing purely with soft abstract sea-salt teal and dusty off-white backlighting, zero lettering or map text) stands beneath a snow-dusted metal canopy beside a cold steel bench frosted with untouched white powder. Warm amber glow from a solitary overhead streetlamp illuminates softly drifting white snowflakes against deep charcoal-indigo winter trees and quiet snow-rimmed tire tracks curving away down the silent boulevard. Timeless tender winter indie anthem cover in tactile gouache and 35mm film grain.
```

---

### 2D-2 特色机缘卡宣传单 / 情境插画（10 张 · `src/data/surpriseActions.ts`）

> **统一规格**：所有 10 张机缘卡插画均为 `3:2` 横幅卡片主图，主图 `1536×1024` WebP + 缩略图 `-512.webp` (`512×341`)，目标路径 `public/assets/surprises/<id>.webp`，原图归档 `originals/surprises/<id>.png`。精选覆盖全时代与四大时代最具戏剧张力与华语独立乐队烟火气的 10 张招牌机缘卡。每张均须追加 `MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`。

#### P2-120（#193）　核销快过期的洗浴券（`bathhouse-nap` · 全时代 · 集体补觉）
- **目标路径**：`public/assets/surprises/bathhouse-nap.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/bathhouse-nap.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Blissfully cozy afternoon inside the dimmed lounge hall of a classic Chinese bathhouse spa. Stretched out completely knocked asleep in a neat row of five plush reclining lounge chairs wearing matching loose pale sea-salt cotton spa pajamas and warm blankets, all five exhausted indie bandmates finally catch deep dreamless sleep—no laptops anywhere in sight, only a tiny plate of untouched orange slices and five plastic locker wristbands resting on side tables beneath warm amber cove lighting and soft teal-indigo ceiling shadows. Wholesome, funny, deeply restorative band downtime. Hand-drawn ink contours and painterly gouache, 35mm grain, zero text.
```

#### P2-121（#194）　蹭照相馆的清仓布景（`closing-studio-portraits` · 全时代 · 新宣传照）
- **目标路径**：`public/assets/surprises/closing-studio-portraits.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/closing-studio-portraits.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Hilariously endearing behind-the-scenes portrait shoot inside a quirky neighborhood photo studio preparing to close down. Standing in front of an exaggerated painted canvas grassland backdrop flanked by vintage tungsten studio umbrellas and packed moving boxes, all five young Chinese indie bandmates strike ridiculously deadpan rock-star poses while squeezed together atop and beside a single slightly scuffed fiberglass life-size white studio prop horse, clutching their unbranded guitars and drumsticks with mock-heroic solemnity as a smiling older photographer peers out from behind a tripod camera in warm tungsten flash light and cool cyan studio shadow. Irresistible Chinese indie charm. Painterly anime film art, 35mm grain, zero text.
```

#### P2-122（#195）　借宿舍光驱刻小样（`dorm-burned-demos` · 时代一 · 手工发碟）
- **目标路径**：`public/assets/surprises/dorm-burned-demos.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/dorm-burned-demos.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Nostalgic late-night university dorm room crammed with graduation packing bags. Huddled excitedly around a humming beige desktop PC tower with its CD-RW optical tray glowing a tiny green LED beside a tall plastic spindle cake of shimmering blank silver CD-Rs, five young indie bandmates sit on bunk beds and stools assembly-line folding kraft-paper disc sleeves and practicing five playful abstract doodle squiggles with permanent markers on misburned test discs (pure abstract swirls and stars only, strictly zero letters or readable autographs). Warm amber desk lamp clashes softly against cool midnight teal campus dorm window light. Pure DIY indie youth magic. Hand-painted gouache anime film art, 35mm grain, zero text.
```

#### P2-123（#196）　在工人电影院给默片配乐（`silent-film-live-score` · 时代一 · 现场即兴）
- **目标路径**：`public/assets/surprises/silent-film-live-score.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/silent-film-live-score.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Magical nocturnal live-score screening inside a historic Chinese Workers' Palace old cinema hall. Towering across the background glows a huge silver projection screen flickering with a grainy black-and-white slapstick silent film scene of a bowler-hatted silhouette tumbling comically down tall stairs (pure wordless silent imagery, zero intertitle text); bathed in flickering cool silver-teal projection light directly beneath the screen apron, the five indie bandmates glance upward while improvising furiously—drummer launching a wild cymbal-and-snare roll, guitarist bending a dramatic note—while amused cinephiles lean forward from vintage velvet theater seats in warm dim aisle glow. Electric cross-art alchemy. Editorial gouache anime film art, 35mm grain, zero text.
```

#### P2-124（#197）　陪海岸线酒吧告别老店（`last-bar-tab` · 时代一 · 散场酒）
- **目标路径**：`public/assets/surprises/last-bar-tab.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/last-bar-tab.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Deeply emotional closing night at the old Coastline Bar before relocation. Packed warm wood bar counter lined with half-empty amber glasses and stacked unpacked liquor crates; leaning across the glowing dark-wood bar under warm amber Edison bulbs, the silver-haired bar boss smiles with glistening eyes while stamping a small red geometric circular ink seal (abstract stamp pattern only, zero characters) affectionately onto the back of a bandmate's outstretched hand beside an open dog-eared clothbound credit ledger (blank abstract ruled strokes only), as old sibling bands raise their glasses in chorus near the low wooden stage while cool sea-salt teal drizzle streaks the front glass outside. Poignant, loyal underground farewell. Painterly indie anime film art, 35mm grain, zero text.
```

#### P2-125（#198）　跟卖鱼大姐隔屏合奏（`wet-market-duet` · 时代二 · 合拍邀请）
- **目标路径**：`public/assets/surprises/wet-market-duet.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/wet-market-duet.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Joyously inventive Chinese street-life duet moment inside a cozy evening rehearsal room. Center-stage on a tall studio music stand rests a glowing tablet screen showing a cheerful wet-market fishmonger auntie in a waterproof apron grinning widely while drumming rhythmically on the metal rim of a stainless fish basin surrounded by gleaming silver fish on crushed ice under warm market hanging bulbs (pure painted video frame, strictly zero screen text, UI icons, or prices). Facing the glowing screen in infectious laughter, the five indie bandmates lock tightly into her percussive rhythm on unbranded guitars, bass, synth, and snare bathed in vibrant warm tungsten and cool cyan rehearsal light. Hilarious, heartwarming grassroots internet-era creativity. Hand-drawn ink contours and lively gouache, 35mm grain, zero text.
```

#### P2-126（#199）　补录被音综剪掉的两分半（`full-song-stairwell` · 时代二 · 纯享版）
- **目标路径**：`public/assets/surprises/full-song-stairwell.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/full-song-stairwell.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Raw, defiant acoustic beauty inside a quiet hotel emergency concrete stairwell just before checkout. Packed tightly on a stairwell landing in front of a plain heavy matte-slate fire door (strictly blank unmarked door, zero exit signage or text), five indie bandmates perform an unfiltered, soaring full-length stripped-down session—acoustic guitar, unplugged bass, tiny travel synth, hand-tapped cajon, and raw harmonized vocals echoing upward through the tall concrete shaft—captured by a single humble smartphone propped up against a coffee cup on the concrete step in foreground left. Dramatic slanting shafts of cool sea-salt teal stairwell daylight and warm amber corridor light honor the uncut song. Iconic indie-film defiance. Painterly anime film still, 35mm grain, zero text.
```

#### P2-127（#200）　包下县城自助洗衣店（`festival-laundry` · 时代三 · 雨后休整）
- **目标路径**：`public/assets/surprises/festival-laundry.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/festival-laundry.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Quiet heavenly solace inside a small-town 24-hour self-service laundromat at midnight after three straight days of rainy mud-soaked outdoor music festival sets. A long row of glowing stainless front-loading dryers tumbles warm black band tees and socks behind round glass portholes bathed in cozy tungsten yellow interior glow; seated side-by-side on humble colorful plastic stools facing the machines, all five weary bandmates hug warm freshly dried folded black t-shirts tightly to their chests in contented wordless silence while muddy festival boots dry neatly by the rain-streaked glass window overlooking cool sea-salt cyan small-town midnight streetlamps. Deeply comforting indie slice-of-life poetry. Editorial gouache anime film art, 35mm grain, zero text.
```

#### P2-128（#201）　跟县文化馆的吹打班联排（`hometown-brass-band` · 时代三 · 跨界加演）
- **目标路径**：`public/assets/surprises/hometown-brass-band.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/hometown-brass-band.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Exhilarating cross-generational jam inside a sunlit, high-ceilinged county cultural-center rehearsal hall with terrazzo floors and tall open windows. Center-stage, a veteran folk suona master in a simple dark linen shirt leans back blowing a gleaming brass-belled wooden suona with joyful unstoppable breath while gesturing playfully with one free hand toward the stunned, laughing indie drummer to ease the tempo; surrounding him in exhilarating fusion stand the five indie bandmates trading soaring electric guitar chords and bass grooves alongside two smiling folk percussionists on brass cymbals and wooden drums, bathed in glorious warm golden afternoon sunlight and cool sky-teal breeze through the curtains. Vibrant authentic Chinese indie-meets-folk brilliance. Expressive hand-drawn ink and painterly gouache, 35mm grain, zero text.
```

#### P2-129（#202）　给音乐博物馆捐一扇门（`museum-rehearsal-door` · 时代四 · 入馆典藏）
- **目标路径**：`public/assets/surprises/museum-rehearsal-door.webp`（含 `-512.webp`）
- **原图归档**：`originals/surprises/museum-rehearsal-door.png`
- **画幅与尺寸**：3:2 · `1536×1024` WebP
- **拼接后缀**：`MASTER_STYLE_ANCHOR` + `SCENE_OVERLAY_SAFE` + `STRICT_PROHIBITIONS`

```text
One full-bleed original 1536x1024 wide 3:2 cinematic indie anime film surprise-card illustration for Stay for the Encore, a contemporary Chinese indie rock band game. Reverent, subtly humorous triumph inside a sleek modern city music museum gallery. Standing illuminated inside a towering crystal-clear glass exhibition vitrine beneath dramatic warm museum spotlights stands not a luxury guitar, but a battered, paint-chipped old wooden basement rehearsal-room door covered floor-to-top in twenty years of layered faded abstract stickers, colorful marker doodles, chord-grid scratches, and peeling tape scars (purely abstract marks and decorative squiggles, strictly zero legible words or characters). Standing side by side outside the glass in quiet awe and nostalgic laughter, the five veteran forty-year-old indie bandmates gaze softly at the weathered door that guarded their twenty-year journey while cool sea-salt cyan architectural gallery shadows frame the gleaming golden glass case. Unforgettable twenty-year legacy crescendo. Masterpiece indie anime film art, 35mm grain, zero text.
```

---

## 七、Phase 2 汇总清单与交付验收核对

### 7.1 各批次提示词数量核对

- **Batch 2A（核心高价值场景与物品）**：`1`（OG Hero）+ `3`（一级场地）+ `12`（四档三槽位器材静物）+ `6`（Live 现场互动瞬间）= **22 张**
- **Batch 2B（全部未配图时代写实与月度事件专属图）**：`24`（`eraRealismEvents.ts` 全 4 时代）+ `6`（`BASE_EVENTS`）+ `26`（`EVENT_SEEDS` 剔除 6 件非独立曲风及 14 件 Phase 1 已配图）+ `12`（`MID_LATE_CAREER_SEEDS`）+ `2`（`SPECIAL_STORY_EVENTS`）= **70 张**
- **Batch 2C（18 位角色「舞台演出 / 高光神态」第二套立绘）**：`6`（主角形象）+ `12`（可招募队友）= **18 张**
- **Batch 2D（扩展独立黑胶封面底图 + 特色机缘卡插画）**：`9`（诗意无字独立黑胶封面）+ `10`（精选跨时代招牌机缘卡插画）= **19 张**
- **Phase 2 总计**：**129 张**（编号 `P2-001` ～ `P2-129`，承接 Phase 1 `#01` ～ `#73`，总编号 `#74` ～ `#202`）

### 7.2 端到端批量验收脚本检查项（供 GPT 6.3 Astra 运行完成后核验）

1. **文件完备性**：`output/imagegen/indie-rock-phase2/manifest.json` 共计 `129` 条记录，每条均具备 `original` PNG 与对应分辨率的 `public/` 成品及多尺寸 `-512.webp` / `-256.webp`（`public/og.png` 为 `1200×630` PNG）。
2. **零杂字复检**：逐张打开 `index.html` 缩略图画廊，重点抽查音箱面板、吉他琴头、日历/票根/合同/笔记本/手机屏幕、老木门、灯光牌与黑胶封面，凡出现可辨识文字、数字或品牌 Logo 一律局部重绘抹除。
3. **乐器与头像复检**：
   - 确认 Batch 2C 所有 18 张舞台立绘头部完整且头顶留白约 `10%`，圆形头像裁切不压额头；
   - 确认 `tang-wenzhou-stage` 为严格五弦贝斯（5 弦 + 4+1 弦钮），`chen-xingyao-stage` / `song-qinghe-stage` / `lu-sixian-stage` 键盘黑白键排布准确。
4. **代码接入映射提示（只供后续前端集成参考）**：
   - `public/og.png` 直接覆盖现有社会化分享头图；
   - 一级场地可于 `src/data/artwork.ts` 增加 `LEVEL_ONE_VENUE_ARTWORK` 按 `venue.id` 映射 `/assets/venues/level-1-${id}.webp`；
   - 设备静物可按 `equipment.id` 映射 `/assets/equipment/${id}.webp`；
   - Live 互动瞬间按 `moment.id` 映射 `/assets/live/${moment.id}.webp`；
   - Batch 2B 全部 70 个事件 ID 可直接并入 `SPECIAL_EVENT_IDS`，无缝命中既有 `resolveEventArtwork()` 逻辑；
   - Batch 2C 舞台立绘可于演出阶段与安可卡按 `/assets/portraits/stage/${id}-stage.webp` 切换；
   - Batch 2D 9 张黑胶封面可直接扩展 `ALBUM_COVER_VARIANTS` 的独立摇滚封面池，10 张机缘卡按 `action.id` 映射 `/assets/surprises/${action.id}.webp`。
