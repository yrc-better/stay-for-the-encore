import {
  CalendarBlankIcon,
  FloppyDiskIcon,
  GearSixIcon,
  GuitarIcon,
  HouseIcon,
  QuestionIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../../components";
import { formatCurrency } from "./workstationHelpers";

export interface WorkstationTopbarProps {
  gameId: string;
  bandName: string;
  year: number;
  month: number;
  funds: number;
  remainingAp: number;
  maxAp?: number;
  canEndMonth: boolean;
  settingsOpen: boolean;
  onEndMonth: () => void;
  onQuickSave: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onReturnHome?: () => void;
  audioSlot?: ReactNode;
}

export function WorkstationTopbar({
  gameId,
  bandName,
  year,
  month,
  funds,
  remainingAp,
  maxAp = 3,
  canEndMonth,
  settingsOpen,
  onEndMonth,
  onQuickSave,
  onOpenRules,
  onOpenSettings,
  onReturnHome,
  audioSlot,
}: WorkstationTopbarProps) {
  const [fundsDelta, setFundsDelta] = useState<{
    delta: number;
    nonce: number;
  } | null>(null);
  const previousRef = useRef<{ gameId: string; funds: number } | null>(null);
  const nonceRef = useRef(0);

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { gameId, funds };

    if (!previous || previous.gameId !== gameId) {
      setFundsDelta(null);
      return;
    }

    const diff = Math.round(funds - previous.funds);
    if (diff === 0) {
      return;
    }

    nonceRef.current += 1;
    const currentNonce = nonceRef.current;
    setFundsDelta({ delta: diff, nonce: currentNonce });

    const timer = window.setTimeout(() => {
      setFundsDelta((existing) =>
        existing?.nonce === currentNonce ? null : existing,
      );
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [funds, gameId]);

  return (
    <header className="ws-topbar" aria-label="工作站顶栏">
      <div className="ws-topbar__brand">
        <span className="ws-topbar__mark" aria-hidden="true">
          <GuitarIcon size={19} weight="fill" />
        </span>
        <h1>{bandName}</h1>
      </div>

      <div className="ws-topbar__hud" aria-label="核心状态栏">
        <span className="ws-topbar__calendar bb-mono-number">
          第 {year} 年 {month} 月
        </span>

        <span
          className="ws-topbar__funds"
          data-negative={funds < 0}
          aria-label={`公共资金 ${formatCurrency(funds)}`}
          title="乐队公共资金"
        >
          <strong className="bb-mono-number">{formatCurrency(funds)}</strong>
          {fundsDelta && (
            <span
              key={fundsDelta.nonce}
              className="ws-delta-badge ws-topbar__funds-delta"
              data-direction={fundsDelta.delta > 0 ? "up" : "down"}
            >
              {fundsDelta.delta > 0 ? "+" : ""}
              {formatCurrency(fundsDelta.delta)}
            </span>
          )}
        </span>

        <span
          className="ws-topbar__ap"
          data-empty={remainingAp === 0}
          aria-label={`剩余行动点 ${remainingAp}/${maxAp}`}
          title="本月剩余行动点（月末余点可额外恢复全队精力）"
        >
          <span className="ws-topbar__ap-label">AP</span>
          <span className="ws-topbar__ap-pips" aria-hidden="true">
            {Array.from({ length: maxAp }, (_, index) => (
              <i key={index} data-active={index < remainingAp} />
            ))}
          </span>
          <strong className="bb-mono-number">
            {remainingAp}/{maxAp}
          </strong>
        </span>
      </div>

      <div className="ws-topbar__controls">
        <Button
          variant="primary"
          size="sm"
          className="ws-topbar__end-month"
          icon={<CalendarBlankIcon size={15} weight="bold" aria-hidden="true" />}
          onClick={onEndMonth}
          disabled={!canEndMonth}
          title="结束本月（快捷键 E）"
        >
          结束本月
        </Button>

        <span className="ws-topbar__divider" aria-hidden="true" />

        <div className="ws-topbar__utils" role="group" aria-label="快捷工具">
          {audioSlot}
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={<FloppyDiskIcon size={16} weight="bold" aria-hidden="true" />}
            aria-label="快捷保存"
            title="快捷保存"
            onClick={onQuickSave}
          />
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={<QuestionIcon size={16} weight="bold" aria-hidden="true" />}
            aria-label="规则"
            title="玩法规则"
            onClick={onOpenRules}
          />
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={<GearSixIcon size={16} weight="bold" aria-hidden="true" />}
            aria-label="设置"
            title="设置与反馈"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            onClick={onOpenSettings}
          />
          {onReturnHome && (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              icon={<HouseIcon size={16} weight="bold" aria-hidden="true" />}
              aria-label="返回首页"
              title="返回首页"
              onClick={onReturnHome}
            />
          )}
        </div>
      </div>
    </header>
  );
}
