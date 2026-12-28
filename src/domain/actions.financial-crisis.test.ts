import { describe, expect, it } from "vitest";
import { createTestGame } from "../test/fixtures";
import { executeAction } from "./actions";

describe("负余额行动规则（v4）", () => {
  it("负余额时仍可接活赚钱、排练和免费混圈，但不能执行付费行动", () => {
    const game = createTestGame();
    game.band.funds = -5_000;

    const sideGig = executeAction(game, { type: "sideGig" });
    expect(sideGig.ok).toBe(true);
    if (!sideGig.ok) return;
    expect(sideGig.state.band.funds).toBeGreaterThan(game.band.funds);

    const network = executeAction(sideGig.state, {
      type: "promoteNetwork",
      mode: "network",
    });
    expect(network.ok).toBe(true);

    const promote = executeAction(game, {
      type: "promoteNetwork",
      mode: "promote",
    });
    expect(promote.ok).toBe(false);
    if (!promote.ok) {
      expect(promote.error.code).toBe("NOT_ENOUGH_FUNDS");
    }

    const hangout = executeAction(game, { type: "hangoutRest" });
    expect(hangout.ok).toBe(false);
    if (!hangout.ok) {
      expect(hangout.error.code).toBe("NOT_ENOUGH_FUNDS");
    }
  });
});
