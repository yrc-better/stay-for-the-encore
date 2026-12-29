import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "../../domain";
import { createTestGame } from "../../test/fixtures";
import {
  downloadEndingPoster,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  renderEndingPosterToCanvas,
  renderEndingPosterToDataUrl,
  sanitizePosterFilename,
  wrapCanvasText,
} from "./exportEndingPoster";

interface MockCanvasContextState {
  fillTextCalls: Array<{ text: string; x: number; y: number }>;
  drawImageCalls: number;
  arcCalls: number;
}

function createMockCanvas2dContext(): {
  ctx: CanvasRenderingContext2D;
  state: MockCanvasContextState;
} {
  const state: MockCanvasContextState = {
    fillTextCalls: [],
    drawImageCalls: 0,
    arcCalls: 0,
  };

  const gradientStub = {
    addColorStop: vi.fn(),
  };

  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    globalAlpha: 1,
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(() => {
      state.arcCalls += 1;
    }),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    createLinearGradient: vi.fn(() => gradientStub),
    createRadialGradient: vi.fn(() => gradientStub),
    measureText: vi.fn((text: string) => ({
      width: Array.from(text).reduce(
        (acc, ch) => acc + (ch.charCodeAt(0) > 255 ? 20 : 11),
        0,
      ),
    })),
    fillText: vi.fn((text: string, x: number, y: number) => {
      state.fillTextCalls.push({ text, x, y });
    }),
    drawImage: vi.fn(() => {
      state.drawImageCalls += 1;
    }),
  } as unknown as CanvasRenderingContext2D;

  return { ctx, state };
}

function createEndedGameForPoster(): GameState {
  const base = createTestGame();
  return {
    ...base,
    status: "ended",
    endingReason: "twentiethAnniversary",
    calendar: {
      ...base.calendar,
      completedMonths: 240,
      year: 20,
      month: 12,
    },
    band: {
      ...base.band,
      rankLevel: 6,
      reputation: 92,
    },
    releasedWorks: [
      {
        id: "work-1",
        kind: "album",
        title: "逆流而上",
        coverId: "indie-night-route",
        direction: "artistic",
        leadWriterMemberId: base.members[1].id,
        inspirationIds: ["basement-wish-list"],
        inspirationNames: ["退租那面墙"],
        featuredSingleIds: [],
        releasedInMonth: 37,
        eraId: "indieLivehouse",
        criticScore: 9.2,
        chartPeak: 1,
        chartLabel: "华语畅销专辑榜 #1",
        comments: [
          {
            author: "唱片行老友",
            stance: "critic",
            text: "独立摇滚代表作，情绪克制而充满穿透力。",
            likes: 2100,
          },
        ],
        streams: 128_000,
        grossRevenue: 98_000,
        netRevenue: 74_000,
        royaltyMonthsRemaining: 0,
        totalRoyalties: 56_000,
        awardWon: "年度最佳专辑",
      },
    ],
    performanceRecords: [
      {
        id: "show-final",
        month: 238,
        title: "万人体育馆二十周年终场",
        kind: "invited",
        venueLevel: 5,
        rating: "legendary",
        difference: 34,
        grossPayment: 190_000,
        upfrontCost: 0,
        netPayment: 190_000,
        popularityChange: 12,
        excellent: true,
        encoreAttempted: true,
        encoreSucceeded: true,
      },
    ],
    history: [
      ...base.history,
      {
        id: "m-2",
        month: 37,
        type: "work",
        title: "发行《逆流而上》",
        description: "首张长尾神专让乐队走进更多人的耳机。",
      },
      {
        id: "m-3",
        month: 238,
        type: "milestone",
        title: "万人体育馆二十周年终场",
        description: "返场安可合唱点亮整座体育馆。",
      },
    ],
    endingSummary: {
      title: "长青乐队",
      reason: "twentiethAnniversary",
      tags: ["返场封神", "铁壁合奏"],
      representativeWorkId: "work-1",
      keyPerformanceId: "show-final",
      finalRankLevel: 6,
      finalRankTitle: "时代传奇",
      awardsWonCount: 3,
      memberSummaries: base.members.map((member, idx) => ({
        memberId: member.id,
        name: member.name,
        role: member.role,
        headline: `第二十年的告别结语 ${idx + 1}`,
        bond: 90 - idx * 6,
      })),
      biography:
        "潮汐背面共同走过了二十年，这支五人阵容在长年磨合里激发出了铁壁合奏与老友压舱的独特化学反应，代表作《逆流而上》与万人体育馆二十周年终场永远留在乐迷记忆里。",
    },
  };
}

describe("exportEndingPoster", () => {
  let mockContext: ReturnType<typeof createMockCanvas2dContext>;
  let toDataUrlSpy: ReturnType<typeof vi.fn>;
  let originalImage: typeof globalThis.Image;

  beforeEach(() => {
    mockContext = createMockCanvas2dContext();
    toDataUrlSpy = vi.fn(() => "data:image/png;base64,MOCKPOSTERDATA");
    originalImage = globalThis.Image;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (contextId: string) => (contextId === "2d" ? mockContext.ctx : null),
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(
      toDataUrlSpy,
    );
  });

  afterEach(() => {
    globalThis.Image = originalImage;
    vi.restoreAllMocks();
  });

  it("安全清理乐队名称并生成标准中文 PNG 文件名", () => {
    expect(sanitizePosterFilename("潮汐背面")).toBe(
      "潮汐背面-乐队生涯纪念海报.png",
    );
    expect(sanitizePosterFilename('  Noise/Rock:*?"<>|  2026 ')).toBe(
      "NoiseRock-2026-乐队生涯纪念海报.png",
    );
    expect(sanitizePosterFilename("///   ...")).toBe(
      "未命名乐队-乐队生涯纪念海报.png",
    );
  });

  it("wrapCanvasText 正确对中英文混排断行并在超过 maxLines 时优雅省略", () => {
    const lines = wrapCanvasText(
      mockContext.ctx,
      "潮汐背面共同走过了二十年，Stay for the Encore 见证了每一次排练与返场。",
      160,
      2,
    );
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith("…")).toBe(true);
    for (const line of lines) {
      expect(mockContext.ctx.measureText(line).width).toBeLessThanOrEqual(160);
    }
  });

  it("按 1080×1920 渲染完整 v4 海报（含咖位、金曲奖杯数、代表作乐评与榜单）并在头像失败时降级为单字徽章", async () => {
    class FailingImage {
      crossOrigin = "";
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => {
          this.onerror?.();
        });
      }
    }
    globalThis.Image = FailingImage as unknown as typeof Image;

    const game = createEndedGameForPoster();
    const canvas = await renderEndingPosterToCanvas(game);

    expect(canvas.width).toBe(POSTER_WIDTH);
    expect(canvas.height).toBe(POSTER_HEIGHT);
    expect(canvas.width).toBe(1080);
    expect(canvas.height).toBe(1920);
    expect(mockContext.state.drawImageCalls).toBe(0);

    const renderedTexts = mockContext.state.fillTextCalls.map((c) => c.text);
    expect(renderedTexts).toContain("STAY FOR THE ENCORE · FINAL ARCHIVE");
    expect(renderedTexts).toContain("潮汐背面");
    expect(renderedTexts).toContain("时代传奇");
    expect(renderedTexts).toContain("长青乐队");
    expect(renderedTexts.some((t) => t.includes("240 个月"))).toBe(true);
    expect(renderedTexts.some((t) => t.includes("3 座"))).toBe(true);
    expect(renderedTexts.some((t) => t.includes("9.2/10"))).toBe(true);
    expect(renderedTexts.some((t) => t.includes("华语畅销专辑榜"))).toBe(true);
    expect(renderedTexts.some((t) => t.includes("¥56,000"))).toBe(true);
    expect(renderedTexts.some((t) => t.includes("ENCORE 返场封神"))).toBe(true);
    expect(renderedTexts).toContain("STAY FOR THE ENCORE · BAND ARCHIVE");
    for (const member of game.members) {
      expect(renderedTexts).toContain(member.name);
    }
  });

  it("当舞台立绘与手绘代表作封面加载成功时在画布绘制全部 5 张舞台头像与 1 张手绘封面", async () => {
    const requestedSrcs: string[] = [];
    class SucceedingImage {
      crossOrigin = "";
      naturalWidth = 256;
      naturalHeight = 256;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(value: string) {
        requestedSrcs.push(value);
        queueMicrotask(() => {
          this.onload?.();
        });
      }
    }
    globalThis.Image = SucceedingImage as unknown as typeof Image;

    const game = createEndedGameForPoster();
    const dataUrl = await renderEndingPosterToDataUrl(game);

    expect(dataUrl).toBe("data:image/png;base64,MOCKPOSTERDATA");
    expect(toDataUrlSpy).toHaveBeenCalledWith("image/png");
    expect(mockContext.state.drawImageCalls).toBe(6);
    expect(
      requestedSrcs.filter((src) => src.includes("/assets/portraits/stage/")),
    ).toHaveLength(5);
    expect(
      requestedSrcs.some((src) =>
        src.endsWith("/assets/albums/indie/night-route.webp"),
      ),
    ).toBe(true);
  });

  it("纯几何封面仅加载 5 张舞台头像，且新增手绘封面在加载成功或失败时均稳定渲染", async () => {
    class SucceedingImage {
      crossOrigin = "";
      naturalWidth = 256;
      naturalHeight = 256;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => {
          this.onload?.();
        });
      }
    }
    globalThis.Image = SucceedingImage as unknown as typeof Image;

    const proceduralGame = createEndedGameForPoster();
    proceduralGame.releasedWorks[0] = {
      ...proceduralGame.releasedWorks[0],
      coverId: "indie-vinyl-ring",
    };
    await renderEndingPosterToCanvas(proceduralGame);
    expect(mockContext.state.drawImageCalls).toBe(5);

    mockContext.state.drawImageCalls = 0;
    const phase2CoverGame = createEndedGameForPoster();
    phase2CoverGame.releasedWorks[0] = {
      ...phase2CoverGame.releasedWorks[0],
      coverId: "indie-rainy-overpass",
    };
    const canvas = await renderEndingPosterToCanvas(phase2CoverGame);
    expect(canvas.width).toBe(1080);
    expect(canvas.height).toBe(1920);
    expect(mockContext.state.drawImageCalls).toBe(6);
  });

  it("downloadEndingPoster 触发 PNG 锚点下载并返回安全文件名", async () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    const game = createEndedGameForPoster();
    const result = await downloadEndingPoster(game, {
      skipExternalImages: true,
    });

    expect(result).toEqual({
      ok: true,
      filename: "潮汐背面-乐队生涯纪念海报.png",
    });
    expect(toDataUrlSpy).toHaveBeenCalledWith("image/png");
    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it("画布 2D 上下文不可用时返回友好错误信息而不抛出未捕获异常", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    const game = createEndedGameForPoster();
    const result = await downloadEndingPoster(game, {
      skipExternalImages: true,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("无法初始化海报画布");
    }
  });

  it("支持多种黑胶封面版式与无作品/无演出/无时间线的旧档安全渲染", async () => {
    const base = createTestGame();
    const templates = [
      "indie-stage-light",
      "indie-city-noise",
      "indie-tape-collage",
      "indie-monolith",
    ] as const;

    for (const coverId of templates) {
      const styledGame: GameState = {
        ...createEndedGameForPoster(),
        band: { ...base.band, genre: "indie" },
        releasedWorks: [
          {
            ...createEndedGameForPoster().releasedWorks[0],
            coverId,
          },
        ],
      };
      const canvas = await renderEndingPosterToCanvas(styledGame, {
        skipExternalImages: true,
      });
      expect(canvas.width).toBe(1080);
      expect(canvas.height).toBe(1920);
    }

    const emptyLegacyGame: GameState = {
      ...base,
      status: "ended",
      endingReason: "playerEnded",
      endingSummary: null,
      releasedWorks: [],
      performanceRecords: [],
      history: [],
    };
    const fallbackCanvas = await renderEndingPosterToCanvas(emptyLegacyGame, {
      skipExternalImages: true,
    });
    expect(fallbackCanvas.width).toBe(1080);
    expect(fallbackCanvas.height).toBe(1920);
  });
});
