import type { EquipmentSlot, EquipmentTier, VenueLevel } from "./career";
import type { MusicEraId } from "./eras";
import type { EventContent, EventPool, GenreId, PortraitResource } from "./types";
import { resolvePublicPath } from "../config/runtime";

export interface ArtworkResource {
  src: string;
  alt: string;
  width: number;
  height: number;
  srcSet?: string;
  sizes?: string;
  focalPoint?: string;
}

const webpVariant = (src: string, width: 256 | 512): string =>
  src.replace(/\.webp$/u, `-${width}.webp`);

const artworkPath = (path: string): string => resolvePublicPath(path);

const webpSrcSet = (
  src: string,
  variants: readonly (256 | 512)[],
  originalWidth: 1024 | 1536,
): string =>
  [
    ...variants.map((width) => `${webpVariant(src, width)} ${width}w`),
    `${src} ${originalWidth}w`,
  ].join(", ");

const DEFAULT_PORTRAIT_SIZES = "(max-width: 720px) 44vw, 160px";

export function portraitArtwork(
  portrait: PortraitResource,
  sizes = DEFAULT_PORTRAIT_SIZES,
): ArtworkResource {
  const src = artworkPath(portrait.futureAssetPath);

  return {
    src,
    alt: portrait.alt,
    width: 1024,
    height: 1024,
    srcSet: webpSrcSet(src, [256, 512], 1024),
    sizes,
    focalPoint: "50% 36%",
  };
}

export type StagePortraitId =
  | "player-neon"
  | "player-seafoam"
  | "player-amber"
  | "player-silver"
  | "player-redcap"
  | "player-midnight"
  | "gu-yanchuan"
  | "lin-jianxia"
  | "zhou-jibai"
  | "xu-zhiyao"
  | "tang-wenzhou"
  | "shen-anning"
  | "wei-xingzhi"
  | "su-tang"
  | "han-zimo"
  | "chen-xingyao"
  | "song-qinghe"
  | "lu-sixian";

const STAGE_PORTRAIT_ALTS: Readonly<Record<StagePortraitId, string>> = {
  "player-neon": "聚光灯与舞台烟雾中尽情开唱的霓虹短发主唱舞台高光立绘",
  "player-seafoam": "暖琥珀与海盐青舞台追光下弹唱电吉他的青灰长发主唱舞台高光立绘",
  "player-amber": "炽热演出灯海里带着灿烂笑容掌控全场的琥珀卷发主唱舞台高光立绘",
  "player-silver": "冷银聚光灯与电吉他音墙中神情锐利的冷银碎发主唱舞台高光立绘",
  "player-redcap": "挥臂点燃台下合唱的红帽黑发主唱舞台高光立绘",
  "player-midnight": "沉稳凝视全场、以和弦牵引安可的午夜蓝发主唱舞台高光立绘",
  "gu-yanchuan": "舞台聚光灯下专注推弦飙出主音段落的顾言川舞台高光立绘",
  "lin-jianxia": "橙暖侧光中昂首甩动高马尾点燃现场的林见夏舞台高光立绘",
  "zhou-jibai": "海盐青舞台光雾中沉浸编织双吉他音色的周既白舞台高光立绘",
  "xu-zhiyao": "暖金与青绿光束间稳稳守住低音律动的许知遥舞台高光立绘",
  "tang-wenzhou": "舞台暗调追光下弹奏哑光黑五弦贝斯的唐闻舟舞台高光立绘",
  "shen-anning": "霓虹与青光交错中跃动拨出旋律贝斯线的沈安宁舞台高光立绘",
  "wei-xingzhi": "飞扬鼓棒与炽亮镲片反光中精准控速的魏行之舞台高光立绘",
  "su-tang": "红橙追光炸裂瞬间挥棒砸下重拍的苏棠舞台高光立绘",
  "han-zimo": "挂着监听耳机在舞台灯光里灵动切换鼓刷节奏的韩子墨舞台高光立绘",
  "chen-xingyao": "暖金灯海与安可微光中抚响模拟合成器的陈星遥舞台高光立绘",
  "song-qinghe": "冷静驾驭多轨舞台合成器与实时滤波旋钮的宋清和舞台高光立绘",
  "lu-sixian": "紫青雾光下以合成器音色包裹整座场馆的陆思弦舞台高光立绘",
};

export const STAGE_PORTRAITS = Object.fromEntries(
  (Object.entries(STAGE_PORTRAIT_ALTS) as [StagePortraitId, string][]).map(
    ([id, alt]) => {
      const src = artworkPath(`/assets/portraits/stage/${id}-stage.webp`);
      return [
        id,
        {
          src,
          alt,
          width: 1024,
          height: 1024,
          srcSet: webpSrcSet(src, [256, 512], 1024),
          sizes: DEFAULT_PORTRAIT_SIZES,
          focalPoint: "50% 36%",
        } satisfies ArtworkResource,
      ];
    },
  ),
) as Readonly<Record<StagePortraitId, ArtworkResource>>;

export function resolveStagePortraitArtwork(
  avatarOrMemberId: StagePortraitId,
  sizes?: string,
): ArtworkResource;
export function resolveStagePortraitArtwork(
  avatarOrMemberId: string | null | undefined,
  sizes?: string,
): ArtworkResource | undefined;
export function resolveStagePortraitArtwork(
  avatarOrMemberId: string | null | undefined,
  sizes?: string,
): ArtworkResource | undefined {
  if (!avatarOrMemberId) {
    return undefined;
  }
  const normalized = avatarOrMemberId
    .trim()
    .toLowerCase()
    .replace(/-stage$/u, "");
  if (!Object.hasOwn(STAGE_PORTRAITS, normalized)) {
    return undefined;
  }
  const base = STAGE_PORTRAITS[normalized as StagePortraitId];
  return sizes && sizes !== base.sizes ? { ...base, sizes } : base;
}

export const LEGACY_PORTRAITS = {
  "legacy-lin-xia": {
    src: artworkPath("/assets/portraits/legacy/legacy-lin-xia.webp"),
    alt: "玫红线稿绘制的短发青年林夏头像",
    width: 1024,
    height: 1024,
    srcSet: webpSrcSet(
      artworkPath("/assets/portraits/legacy/legacy-lin-xia.webp"),
      [256, 512],
      1024,
    ),
    sizes: "64px",
    focalPoint: "50% 36%",
  },
  "legacy-zhou-hang": {
    src: artworkPath("/assets/portraits/legacy/legacy-zhou-hang.webp"),
    alt: "青色线稿绘制的蓬松短发青年周航头像",
    width: 1024,
    height: 1024,
    srcSet: webpSrcSet(
      artworkPath("/assets/portraits/legacy/legacy-zhou-hang.webp"),
      [256, 512],
      1024,
    ),
    sizes: "64px",
    focalPoint: "50% 36%",
  },
  "legacy-tang-ye": {
    src: artworkPath("/assets/portraits/legacy/legacy-tang-ye.webp"),
    alt: "琥珀线稿绘制的卷发青年唐野头像",
    width: 1024,
    height: 1024,
    srcSet: webpSrcSet(
      artworkPath("/assets/portraits/legacy/legacy-tang-ye.webp"),
      [256, 512],
      1024,
    ),
    sizes: "64px",
    focalPoint: "50% 36%",
  },
  "legacy-keyboard": {
    src: artworkPath("/assets/portraits/legacy/legacy-keyboard.webp"),
    alt: "紫色线稿绘制的长发青年许澄头像",
    width: 1024,
    height: 1024,
    srcSet: webpSrcSet(
      artworkPath("/assets/portraits/legacy/legacy-keyboard.webp"),
      [256, 512],
      1024,
    ),
    sizes: "64px",
    focalPoint: "50% 36%",
  },
} as const satisfies Readonly<Record<string, ArtworkResource>>;

export type AlbumCoverVariant =
  | "stage-light"
  | "city-noise"
  | "night-route"
  | "attic-skylight"
  | "cassette-deck"
  | "coastal-pier"
  | "dusk-court"
  | "faded-cinema"
  | "midnight-mart"
  | "rainy-overpass"
  | "snowy-bus-stop"
  | "train-window";

export type AlbumCoverId = `${GenreId}-${AlbumCoverVariant}`;

interface AlbumCoverMetadata {
  label: string;
  alt: string;
}

const ALBUM_COVER_METADATA: Readonly<
  Record<AlbumCoverVariant, AlbumCoverMetadata>
> = {
  "stage-light": {
    label: "舞台残光",
    alt: "独立摇滚风格的舞台残光无字专辑封面，海盐青与暖琥珀追光散落在散场后的舞台雾气中",
  },
  "city-noise": {
    label: "城市噪点",
    alt: "独立摇滚风格的城市噪点无字专辑封面，夜色楼宇灯火与微粒噪点构成的城市频谱剪影",
  },
  "night-route": {
    label: "夜间公路",
    alt: "独立摇滚风格的夜间公路无字专辑封面，延伸向青蓝天际与微光地平线的深夜公路",
  },
  "attic-skylight": {
    label: "阁楼天窗",
    alt: "独立摇滚风格的阁楼天窗无字专辑封面，破晓青蓝天光穿过斜顶旧阁楼天窗洒在木地板与落地灯旁",
  },
  "cassette-deck": {
    label: "磁带卡座",
    alt: "独立摇滚风格的磁带卡座无字专辑封面，昏暗房间里亮着暖琥珀表盘灯与青色磁带轴的复古卡座特写",
  },
  "coastal-pier": {
    label: "雾中海堤",
    alt: "独立摇滚风格的雾中海堤无字专辑封面，一盏暖金港灯静立在没入青雾与海浪的潮湿水泥码头尽头",
  },
  "dusk-court": {
    label: "黄昏球场",
    alt: "独立摇滚风格的黄昏球场无字专辑封面，晚霞与海盐青暮色笼罩下的空荡水泥篮球场与微锈篮架",
  },
  "faded-cinema": {
    label: "褪色影院",
    alt: "独立摇滚风格的褪色影院无字专辑封面，冷青放映光束穿透尘埃照亮老影院一排酒红绒布座椅",
  },
  "midnight-mart": {
    label: "凌晨便利店",
    alt: "独立摇滚风格的凌晨便利店无字专辑封面，雨后三点独自亮着青白与暖黄橱窗光的街角便利店",
  },
  "rainy-overpass": {
    label: "雨夜立交桥",
    alt: "独立摇滚风格的雨夜立交桥无字专辑封面，细雨中蜿蜒掠过夜空的城市高架桥与长条钠灯倒影",
  },
  "snowy-bus-stop": {
    label: "雪夜公交站",
    alt: "独立摇滚风格的雪夜公交站无字专辑封面，孤灯微雪下亮着清冷雾光玻璃灯箱的静谧冬夜站台",
  },
  "train-window": {
    label: "夜行车窗",
    alt: "独立摇滚风格的夜行车窗无字专辑封面，绿皮卧铺车厢静谧窗台与窗外飞逝成光带的乡野夜灯",
  },
};

export const ALBUM_COVER_VARIANTS = (
  Object.entries(ALBUM_COVER_METADATA) as [
    AlbumCoverVariant,
    AlbumCoverMetadata,
  ][]
).map(([id, { label }]) => ({ id, label }));

const GENRE_IDS: readonly GenreId[] = ["indie"];

const LEGACY_COVER_PREFIX_RE = /^(?:pop|punk|metal)-/u;

export const ALBUM_COVERS = Object.fromEntries(
  GENRE_IDS.flatMap((genre) =>
    ALBUM_COVER_VARIANTS.map(({ id: variant }) => {
      const coverId: AlbumCoverId = `${genre}-${variant}`;
      const src = artworkPath(`/assets/albums/${genre}/${variant}.webp`);
      return [
        coverId,
        {
          src,
          alt: ALBUM_COVER_METADATA[variant].alt,
          width: 1024,
          height: 1024,
          srcSet: webpSrcSet(src, [256, 512], 1024),
          sizes: "(max-width: 720px) 42vw, 220px",
          focalPoint: "50% 50%",
        } satisfies ArtworkResource,
      ];
    }),
  ),
) as Readonly<Record<AlbumCoverId, ArtworkResource>>;

export function resolveAlbumCover(
  coverId: string | null | undefined,
): ArtworkResource | undefined {
  if (!coverId) {
    return undefined;
  }
  const normalized = coverId.trim().toLowerCase();
  if (Object.hasOwn(ALBUM_COVERS, normalized)) {
    return ALBUM_COVERS[normalized as AlbumCoverId];
  }
  const migrated = normalized.replace(LEGACY_COVER_PREFIX_RE, "indie-");
  if (Object.hasOwn(ALBUM_COVERS, migrated)) {
    return ALBUM_COVERS[migrated as AlbumCoverId];
  }
  const withIndiePrefix = `indie-${normalized}`;
  return Object.hasOwn(ALBUM_COVERS, withIndiePrefix)
    ? ALBUM_COVERS[withIndiePrefix as AlbumCoverId]
    : undefined;
}

export type EquipmentArtworkId = `${EquipmentSlot}-${EquipmentTier}`;

const EQUIPMENT_ARTWORK_ALTS: Readonly<Record<EquipmentArtworkId, string>> = {
  "guitar-starter":
    "倚靠在旧地下排练室墙边的淡奶油色入门练习电吉他与卷曲连接线静物插画",
  "guitar-advanced":
    "稳立在 Livehouse 木质舞台支架上的海盐青漆面进阶舞台电吉他静物插画",
  "guitar-professional":
    "置身木质吸音录音棚聚光灯下的酒红渐变半空心专业录音电吉他静物插画",
  "guitar-top":
    "安放于深靛蓝丝绒琴箱内、泛着暗青虎纹枫木光泽的定制级旗舰电吉他静物插画",
  "pedals-starter":
    "排练室旧木地板上亮起红琥珀微灯的两块基础单块效果器静物插画",
  "pedals-advanced":
    "Livehouse 舞台边排列整齐的五块模拟单块组合效果器板静物插画",
  "pedals-professional":
    "装在铝框航空箱内的双层八块专业舞台效果器组与表情踏板静物插画",
  "pedals-top":
    "配备可编程回路切换器与发光真空管前级的旗舰定制效果器系统静物插画",
  "amplifier-starter":
    "摆在宿舍旧地毯上的黑色小型练习吉他音箱与卷曲乐器线静物插画",
  "amplifier-advanced":
    "配有复古粗花呢箱体与拾音动圈麦的可靠舞台音箱静物插画",
  "amplifier-professional":
    "散热格栅后透出四只暖橙发光电子管的专业真空管吉他音箱静物插画",
  "amplifier-top":
    "耸立在大型场馆舞台光雾中的手焊管箱头与 4x12 旗舰级巡演音箱静物插画",
};

export const EQUIPMENT_ARTWORK = Object.fromEntries(
  (Object.entries(EQUIPMENT_ARTWORK_ALTS) as [EquipmentArtworkId, string][]).map(
    ([id, alt]) => {
      const src = artworkPath(`/assets/equipment/${id}.webp`);
      return [
        id,
        {
          src,
          alt,
          width: 1024,
          height: 1024,
          srcSet: webpSrcSet(src, [256, 512], 1024),
          sizes: "(max-width: 720px) 44vw, 220px",
          focalPoint: "50% 50%",
        } satisfies ArtworkResource,
      ];
    },
  ),
) as Readonly<Record<EquipmentArtworkId, ArtworkResource>>;

export function resolveEquipmentArtwork(
  slot: EquipmentSlot,
  tier: EquipmentTier,
): ArtworkResource;
export function resolveEquipmentArtwork(
  equipmentId: EquipmentArtworkId,
): ArtworkResource;
export function resolveEquipmentArtwork(
  equipmentId: string | null | undefined,
): ArtworkResource | undefined;
export function resolveEquipmentArtwork(
  slotOrId: string | null | undefined,
  tier?: EquipmentTier,
): ArtworkResource | undefined {
  if (!slotOrId) {
    return undefined;
  }
  const key = tier
    ? `${slotOrId.trim().toLowerCase()}-${tier}`
    : slotOrId.trim().toLowerCase();
  return Object.hasOwn(EQUIPMENT_ARTWORK, key)
    ? EQUIPMENT_ARTWORK[key as EquipmentArtworkId]
    : undefined;
}

const GENRE_ARTWORK_ALTS: Readonly<Record<GenreId, string>> = {
  indie: "独立摇滚乐队在海盐青绿月光与暖钨丝灯模拟录音室里的插画",
};

export const GENRE_ARTWORK = Object.fromEntries(
  GENRE_IDS.map((genre) => {
    const src = artworkPath(`/assets/illustrations/genres/${genre}.webp`);
    return [
      genre,
      {
        src,
        alt: GENRE_ARTWORK_ALTS[genre],
        width: 1536,
        height: 1024,
        srcSet: webpSrcSet(src, [512], 1536),
        sizes: "(max-width: 720px) 88vw, 420px",
        focalPoint: "50% 50%",
      } satisfies ArtworkResource,
    ];
  }),
) as Readonly<Record<GenreId, ArtworkResource>>;

export const OPENING_ARTWORK = {
  graduationNight: {
    src: artworkPath("/assets/illustrations/opening/graduation-night.webp"),
    alt: "夏日黄昏的大学教学楼天台，栏杆旁斜倚着一把琴盒",
    width: 1536,
    height: 1024,
    srcSet: webpSrcSet(
      artworkPath("/assets/illustrations/opening/graduation-night.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 720px",
    focalPoint: "58% 48%",
  },
  firstRehearsal: {
    src: artworkPath("/assets/illustrations/opening/first-rehearsal.webp"),
    alt: "温暖钨丝灯照亮的排练室里，五位年轻乐队成员围在一起初次合奏",
    width: 1536,
    height: 1024,
    srcSet: webpSrcSet(
      artworkPath("/assets/illustrations/opening/first-rehearsal.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 720px",
    focalPoint: "50% 52%",
  },
} as const satisfies Readonly<Record<string, ArtworkResource>>;

export const OG_HERO_ARTWORK: ArtworkResource = {
  src: artworkPath("/og.png"),
  alt: "暮色城市天台排练露台上，五位年轻独立摇滚乐队成员立于暖琥珀串灯与海盐青晚霞之间的主视觉剪影",
  width: 1200,
  height: 630,
  focalPoint: "56% 50%",
};

export const ERA_ARTWORK: Readonly<Record<MusicEraId, ArtworkResource>> = {
  indieLivehouse: {
    src: artworkPath("/assets/eras/era-1.webp"),
    alt: "雨夜巷口停满琴箱的面包车与亮起琥珀青绿烟雾灯光的地下 Livehouse 铁门",
    width: 1536,
    height: 1024,
    srcSet: webpSrcSet(artworkPath("/assets/eras/era-1.webp"), [512], 1536),
    sizes: "(max-width: 720px) 100vw, 1100px",
    focalPoint: "50% 48%",
  },
  shortVideoBoom: {
    src: artworkPath("/assets/eras/era-2.webp"),
    alt: "洋红与暖金灯光交错的现代音综录影棚后台、环形补光灯与摄像机轨道",
    width: 1536,
    height: 1024,
    srcSet: webpSrcSet(artworkPath("/assets/eras/era-2.webp"), [512], 1536),
    sizes: "(max-width: 720px) 100vw, 1100px",
    focalPoint: "52% 48%",
  },
  festivalRevival: {
    src: artworkPath("/assets/eras/era-3.webp"),
    alt: "盛夏晚霞下的大型户外草地音乐节主舞台与挥舞彩旗欢呼的数万乐迷",
    width: 1536,
    height: 1024,
    srcSet: webpSrcSet(artworkPath("/assets/eras/era-3.webp"), [512], 1536),
    sizes: "(max-width: 720px) 100vw, 1100px",
    focalPoint: "50% 54%",
  },
  aiAndLegacy: {
    src: artworkPath("/assets/eras/era-4.webp"),
    alt: "冷蓝波形数字控制台与复古真空管音箱、黑胶墙及旧电吉他并置的深夜母带棚",
    width: 1536,
    height: 1024,
    srcSet: webpSrcSet(artworkPath("/assets/eras/era-4.webp"), [512], 1536),
    sizes: "(max-width: 720px) 100vw, 1100px",
    focalPoint: "50% 50%",
  },
};

export function resolveEraArtwork(eraId: MusicEraId): ArtworkResource {
  return ERA_ARTWORK[eraId];
}

export const ANNUAL_AWARDS_ARTWORK: ArtworkResource = {
  src: artworkPath("/assets/awards/annual-awards.webp"),
  alt: "温暖金色聚光灯洒向舞台中央复古麦克风与黑胶造型奖杯的年度金曲大赏颁奖夜",
  width: 1536,
  height: 1024,
  srcSet: webpSrcSet(
    artworkPath("/assets/awards/annual-awards.webp"),
    [512],
    1536,
  ),
  sizes: "(max-width: 720px) 92vw, 760px",
  focalPoint: "50% 46%",
};

export const EVENT_POOL_ARTWORK: Readonly<Record<EventPool, ArtworkResource>> = {
  member: {
    src: artworkPath("/assets/events/pools/member.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/member.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "深夜排练室里围绕新旋律讨论的乐队成员",
    width: 1536,
    height: 864,
    focalPoint: "50% 48%",
  },
  album: {
    src: artworkPath("/assets/events/pools/album.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/album.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "铺满歌词纸和录音设备的专辑制作台",
    width: 1536,
    height: 864,
    focalPoint: "50% 52%",
  },
  performance: {
    src: artworkPath("/assets/events/pools/performance.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/performance.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "演出开始前被舞台灯照亮的空舞台",
    width: 1536,
    height: 864,
    focalPoint: "50% 50%",
  },
  equipment: {
    src: artworkPath("/assets/events/pools/equipment.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/equipment.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "排练室地面上的效果器、线材和工具箱",
    width: 1536,
    height: 864,
    focalPoint: "50% 58%",
  },
  publicOpinion: {
    src: artworkPath("/assets/events/pools/public-opinion.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/public-opinion.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "手机屏幕光映照着散落的乐队评论和海报",
    width: 1536,
    height: 864,
    focalPoint: "50% 50%",
  },
  industry: {
    src: artworkPath("/assets/events/pools/industry.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/industry.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "音乐行业会面桌上的耳机、文件和试听设备",
    width: 1536,
    height: 864,
    focalPoint: "50% 50%",
  },
  life: {
    src: artworkPath("/assets/events/pools/life.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/life.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "城市雨夜里背着乐器赶往排练的身影",
    width: 1536,
    height: 864,
    focalPoint: "56% 46%",
  },
  genre: {
    src: artworkPath("/assets/events/pools/genre.webp"),
    srcSet: webpSrcSet(
      artworkPath("/assets/events/pools/genre.webp"),
      [512],
      1536,
    ),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: "暖琥珀与海盐青绿舞台灯交汇在独立摇滚乐器上",
    width: 1536,
    height: 864,
    focalPoint: "50% 50%",
  },
};

export const SPECIAL_EVENT_IDS: ReadonlySet<string> = new Set([
  // Phase 1: 12 candidate stories + 2 indie genre events + 8 story chain events
  "candidate-gu-yanchuan-annotated-score",
  "candidate-lin-jianxia-first-bend",
  "candidate-zhou-jibai-two-guitar-letter",
  "candidate-xu-zhiyao-warehouse-key",
  "candidate-tang-wenzhou-four-beats",
  "candidate-shen-anning-fifteen-seconds",
  "candidate-wei-xingzhi-tempo-log",
  "candidate-su-tang-one-listen-rescue",
  "candidate-han-zimo-three-endings",
  "candidate-chen-xingyao-breathing-chords",
  "candidate-song-qinghe-backup-routing",
  "candidate-lu-sixian-night-road-intro",
  "indie-zine-interview",
  "indie-room-take",
  "creative-split-session",
  "creative-split-follow-up",
  "old-venue-message",
  "old-venue-return-night",
  "sponsor-revision-request",
  "sponsor-release-review",
  "bandmate-relocation-offer",
  "bandmate-schedule-decision",
  // Phase 2B-1: 24 era realism events
  "era1-rent-hike",
  "era1-exposure-fee",
  "era1-civil-service",
  "era1-first-review",
  "era1-cloudburst",
  "era1-vintage-amp",
  "era2-cabbage-cut",
  "era2-scripted-feud",
  "era2-cart-jingle",
  "era2-fan-seniority",
  "era2-keyboard-offer",
  "era2-critic-loop",
  "era3-noon-slot",
  "era3-wedding-encore",
  "era3-venue-hotpot",
  "era3-scalper-refunds",
  "era3-vinyl-delay",
  "era3-drummer-stairs",
  "era4-ai-double",
  "era4-debut-cover",
  "era4-catalog-buyout",
  "era4-documentary",
  "era4-backstage-homework",
  "era4-last-supper",
  // Phase 2B-2: 32 base & early/mid monthly events
  "late-night-demo",
  "broken-cable",
  "short-video-comment",
  "rainy-rehearsal",
  "album-opinion-gap",
  "empty-stage-photo",
  "extra-take-at-midnight",
  "front-row-dare",
  "bass-keeps-the-room",
  "synth-color-dispute",
  "melodic-bass-rewrite",
  "click-track-debate",
  "synth-layer-ledger",
  "old-chorus-rewrite",
  "compressed-soundcheck",
  "encore-without-rehearsal",
  "failed-click-rehearsal",
  "silent-front-row",
  "pedalboard-labels",
  "borrowed-vintage-amp",
  "backup-synth-patches",
  "bass-strap-failure",
  "wrong-genre-label",
  "fan-cover-video",
  "one-star-review",
  "club-room-reunion",
  "moving-day",
  "overtime-week",
  "compilation-invitation",
  "promoter-payment-delay",
  "producer-listening-session",
  "playlist-editor-meeting",
  // Phase 2B-3: 14 turning-point, mature, late-career & special-ending events
  "turning-point-marriage-mortgage",
  "turning-point-viral-typecast",
  "turning-point-variety-show",
  "turning-point-album-overhaul",
  "mature-debut-ten-year-reissue",
  "mature-festival-headliner-tribute",
  "mature-young-band-cover",
  "mature-studio-upgrade-bet",
  "mature-member-burnout-talk",
  "late-career-body-and-tour",
  "late-career-era-shift",
  "late-career-mentor-offer",
  "special-farewell-encore-proposal",
  "special-indie-label-founding",
] as const);

export function resolveEventArtwork(
  event: Pick<EventContent, "id" | "pool" | "title">,
): ArtworkResource {
  if (!SPECIAL_EVENT_IDS.has(event.id)) {
    return EVENT_POOL_ARTWORK[event.pool];
  }
  const src = artworkPath(`/assets/events/special/${event.id}.webp`);

  return {
    src,
    srcSet: webpSrcSet(src, [512], 1536),
    sizes: "(max-width: 720px) 92vw, 640px",
    alt: `事件“${event.title}”的情境插图`,
    width: 1536,
    height: 864,
    focalPoint: "50% 50%",
  };
}

export const VENUE_ARTWORK = Object.fromEntries(
  ([1, 2, 3, 4, 5] as const).map((level) => {
    const src = artworkPath(`/assets/venues/level-${level}.webp`);

    return [
      level,
      {
        src,
        srcSet: webpSrcSet(src, [512], 1536),
        sizes: "(max-width: 720px) 86vw, 420px",
        alt: `${level}级演出场地场景`,
        width: 1536,
        height: 960,
        focalPoint: "50% 50%",
      } satisfies ArtworkResource,
    ];
  }),
) as Readonly<Record<VenueLevel, ArtworkResource>>;

export type SpecificVenueId =
  | "coastline-bar"
  | "north-city-hall"
  | "distortion-warehouse";

const SPECIFIC_VENUE_ALTS: Readonly<Record<SpecificVenueId, string>> = {
  "coastline-bar":
    "旧城南街的海岸线酒吧驻唱角落，两级木阶小舞台沐浴在暖橙吊灯与窗外青色细雨中",
  "north-city-hall":
    "大学城北城大学礼堂的秋夜校园舞台，折叠椅推向两旁、临时灯架在烟雾里打出海盐青与琥珀光束",
  "distortion-warehouse":
    "东郊创意园失真仓库的狭长红砖旧厂房舞台，贴满重叠演出海报的墙前挤满安静聆听的地下乐迷",
};

export const SPECIFIC_VENUE_ARTWORK = Object.fromEntries(
  (Object.entries(SPECIFIC_VENUE_ALTS) as [SpecificVenueId, string][]).map(
    ([id, alt]) => {
      const src = artworkPath(`/assets/venues/level-1-${id}.webp`);
      return [
        id,
        {
          src,
          srcSet: webpSrcSet(src, [512], 1536),
          sizes: "(max-width: 720px) 86vw, 420px",
          alt,
          width: 1536,
          height: 960,
          focalPoint: "50% 50%",
        } satisfies ArtworkResource,
      ];
    },
  ),
) as Readonly<Record<SpecificVenueId, ArtworkResource>>;

export function resolveVenueArtwork(
  venueIdOrLevel: string | VenueLevel | null | undefined,
  fallbackLevel: VenueLevel = 1,
): ArtworkResource {
  if (typeof venueIdOrLevel === "number") {
    return VENUE_ARTWORK[venueIdOrLevel] ?? VENUE_ARTWORK[fallbackLevel];
  }
  if (typeof venueIdOrLevel === "string") {
    const normalized = venueIdOrLevel.trim().toLowerCase();
    if (Object.hasOwn(SPECIFIC_VENUE_ARTWORK, normalized)) {
      return SPECIFIC_VENUE_ARTWORK[normalized as SpecificVenueId];
    }
    const levelMatch = /^(?:venue-)?level-([1-5])$/u.exec(normalized);
    if (levelMatch) {
      return VENUE_ARTWORK[Number(levelMatch[1]) as VenueLevel];
    }
  }
  return VENUE_ARTWORK[fallbackLevel];
}

export type LiveMomentArtworkId =
  | "handmade-banner"
  | "indie-lyric-resonance"
  | "outdoor-downpour"
  | "pop-chorus-singalong"
  | "power-flicker-encore-tease"
  | "snapped-high-e";

const LIVE_MOMENT_ALTS: Readonly<Record<LiveMomentArtworkId, string>> = {
  "handmade-banner":
    "Livehouse 台沿视角，前排乐迷举起暖琥珀手写灯牌与俯身凑近的主唱隔空相望",
  "indie-lyric-resonance":
    "清冷海盐青单束追光洒在克制弹奏分解和弦的乐队身上，全场在寂静呼吸中凝神聆听",
  "outdoor-downpour":
    "户外音乐节突降骤雨，主唱冲出雨棚在暴雨与青橙光束中嘶吼副歌，台下雨衣乐迷齐声回应",
  "pop-chorus-singalong":
    "剧场主灯渐暗，台下数千点摇曳的手机白光汇成银河，五人乐队并肩带领全场大合唱",
  "power-flicker-encore-tease":
    "顶灯骤暗三秒的电压闪烁瞬间，乐器指示灯微光勾勒出乐队在黑暗中齐声倒数的剪影",
  "snapped-high-e":
    "副歌前夕电吉他高音弦猛然崩断卷起，主音吉他手在炽烈舞台追光下凝神临场救场",
};

export const LIVE_MOMENT_ARTWORK = Object.fromEntries(
  (Object.entries(LIVE_MOMENT_ALTS) as [LiveMomentArtworkId, string][]).map(
    ([id, alt]) => {
      const src = artworkPath(`/assets/live/${id}.webp`);
      return [
        id,
        {
          src,
          srcSet: webpSrcSet(src, [512], 1536),
          sizes: "(max-width: 720px) 92vw, 720px",
          alt,
          width: 1536,
          height: 864,
          focalPoint: "50% 48%",
        } satisfies ArtworkResource,
      ];
    },
  ),
) as Readonly<Record<LiveMomentArtworkId, ArtworkResource>>;

export function resolveLiveMomentArtwork(
  momentId: LiveMomentArtworkId,
): ArtworkResource;
export function resolveLiveMomentArtwork(
  momentId: string | null | undefined,
): ArtworkResource | undefined;
export function resolveLiveMomentArtwork(
  momentId: string | null | undefined,
): ArtworkResource | undefined {
  if (!momentId) {
    return undefined;
  }
  const normalized = momentId.trim().toLowerCase();
  return Object.hasOwn(LIVE_MOMENT_ARTWORK, normalized)
    ? LIVE_MOMENT_ARTWORK[normalized as LiveMomentArtworkId]
    : undefined;
}

export type SurpriseArtworkId =
  | "bathhouse-nap"
  | "closing-studio-portraits"
  | "dorm-burned-demos"
  | "festival-laundry"
  | "full-song-stairwell"
  | "hometown-brass-band"
  | "last-bar-tab"
  | "museum-rehearsal-door"
  | "silent-film-live-score"
  | "wet-market-duet";

const SURPRISE_ARTWORK_ALTS: Readonly<Record<SurpriseArtworkId, string>> = {
  "bathhouse-nap":
    "核销快过期的洗浴券：五位乐队成员穿着浴服并排倒在昏暗休息厅躺椅上集体沉沉补觉",
  "closing-studio-portraits":
    "蹭照相馆的清仓布景：五人一本正经地挤在老照相馆假马与草原幕布前拍摄怪趣新宣传照",
  "dorm-burned-demos":
    "借宿舍光驱刻小样：毕业季宿舍灯下五人围着旧台式机赶刻空白光盘并手绘试盘封面",
  "festival-laundry":
    "包下县城自助洗衣店：暴雨音乐节后的深夜，五人抱着刚烘干的暖乎乎黑短袖静坐在烘干机前",
  "full-song-stairwell":
    "补录被音综剪掉的两分半：退房前的酒店水泥防火楼梯间里，五人对着架在台阶上的手机完整合唱",
  "hometown-brass-band":
    "跟县文化馆的吹打班联排：洒满阳光的县文化馆排练厅里，乐队与唢呐老师傅和民间打击乐热火合奏",
  "last-bar-tab":
    "陪海岸线酒吧告别老店：搬迁前的告别夜，白发酒吧老板笑着往乐队手背盖下收讫印章举杯道别",
  "museum-rehearsal-door":
    "给音乐博物馆捐一扇门：五位走过二十年的乐队成员微笑凝视着玻璃展柜里贴满岁月涂鸦的旧排练室木门",
  "silent-film-live-score":
    "在工人电影院给默片配乐：老影院银幕前五位乐手仰望黑白默片，随画面即兴飙出鼓点与吉他",
  "wet-market-duet":
    "跟卖鱼大姐隔屏合奏：排练室谱架上的平板播着敲盆打拍的卖鱼大姐，五位乐手笑着与她隔屏律动合拍",
};

export const SURPRISE_ARTWORK = Object.fromEntries(
  (Object.entries(SURPRISE_ARTWORK_ALTS) as [SurpriseArtworkId, string][]).map(
    ([id, alt]) => {
      const src = artworkPath(`/assets/surprises/${id}.webp`);
      return [
        id,
        {
          src,
          srcSet: webpSrcSet(src, [512], 1536),
          sizes: "(max-width: 720px) 92vw, 560px",
          alt,
          width: 1536,
          height: 1024,
          focalPoint: "50% 48%",
        } satisfies ArtworkResource,
      ];
    },
  ),
) as Readonly<Record<SurpriseArtworkId, ArtworkResource>>;

export function resolveSurpriseArtwork(
  templateId: SurpriseArtworkId,
): ArtworkResource;
export function resolveSurpriseArtwork(
  templateId: string | null | undefined,
): ArtworkResource | undefined;
export function resolveSurpriseArtwork(
  templateId: string | null | undefined,
): ArtworkResource | undefined {
  if (!templateId) {
    return undefined;
  }
  const normalized = templateId.trim().toLowerCase();
  return Object.hasOwn(SURPRISE_ARTWORK, normalized)
    ? SURPRISE_ARTWORK[normalized as SurpriseArtworkId]
    : undefined;
}

export const ENDING_ARTWORK = {
  商业巨星: {
    slug: "commercial-superstar",
    alt: "聚光灯和城市广告屏中的商业巨星结局海报",
  },
  现场之王: {
    slug: "live-king",
    alt: "万人合唱与舞台灯海中的现场之王结局海报",
  },
  技术标杆: {
    slug: "technical-benchmark",
    alt: "精密设备和复杂演奏剪影构成的技术标杆结局海报",
  },
  创作名团: {
    slug: "creative-icons",
    alt: "堆叠手稿与录音母带中的创作名团结局海报",
  },
  地下传奇: {
    slug: "underground-legend",
    alt: "贴满海报的地下现场构成的地下传奇结局海报",
  },
  长青乐队: {
    slug: "evergreen-band",
    alt: "跨越多年舞台记忆的长青乐队结局海报",
  },
  失落天才: {
    slug: "lost-genius",
    alt: "空旷录音室里未被听见的母带构成的失落天才结局海报",
  },
  昙花一现: {
    slug: "one-hit-wonder",
    alt: "闪光灯散去后空舞台构成的昙花一现结局海报",
  },
  自己的声音: {
    slug: "own-voice",
    alt: "清晨排练室里仍亮着灯的自己的声音结局海报",
  },
} as const;

export type EndingArtworkTitle = keyof typeof ENDING_ARTWORK;

export function resolveEndingArtwork(title: string): ArtworkResource {
  const entry =
    Object.hasOwn(ENDING_ARTWORK, title)
      ? ENDING_ARTWORK[title as EndingArtworkTitle]
      : ENDING_ARTWORK.自己的声音;
  const src = artworkPath(`/assets/endings/${entry.slug}.webp`);

  return {
    src,
    srcSet: webpSrcSet(src, [512], 1536),
    sizes: "(max-width: 720px) 100vw, 1100px",
    alt: entry.alt,
    width: 1536,
    height: 960,
    focalPoint: "50% 50%",
  };
}
