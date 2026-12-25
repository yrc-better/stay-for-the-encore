import {
  FloppyDiskIcon,
  GearSixIcon,
  GuitarIcon,
  HouseIcon,
  QuestionIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button, StatusBadge } from "../../components";
import { getCareerStage } from "./workstationHelpers";

export interface WorkstationTopbarProps {
  bandName: string;
  genreLabel: string;
  year: number;
  month: number;
  settingsOpen: boolean;
  onQuickSave: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onReturnHome?: () => void;
  /** Seam for wiring Web Audio mute toggle right after Phase 1 merge. */
  audioSlot?: ReactNode;
}

export function WorkstationTopbar({
  bandName,
  genreLabel,
  year,
  month,
  settingsOpen,
  onQuickSave,
  onOpenRules,
  onOpenSettings,
  onReturnHome,
  audioSlot,
}: WorkstationTopbarProps) {
  const stage = getCareerStage(year);

  return (
    <header className="ws-topbar">
      <div className="ws-topbar__brand">
        <span className="ws-topbar__mark" aria-hidden="true">
          <GuitarIcon size={21} weight="fill" />
        </span>
        <div>
          <p>乐队后台工作站</p>
          <h1>{bandName}</h1>
        </div>
      </div>

      <div className="ws-topbar__meta">
        <StatusBadge tone="accent">{genreLabel}</StatusBadge>
        <StatusBadge
          tone="info"
          showIcon={false}
          className="ws-stage-badge"
          aria-label={`生涯阶段：${stage.label}`}
        >
          {stage.label}
        </StatusBadge>
        <span className="ws-topbar__calendar" title={stage.subtitle}>
          成立第 {year} 年
          <small>第 {month} 月</small>
        </span>
      </div>

      <div className="ws-topbar__actions">
        {audioSlot}
        <Button
          variant="secondary"
          size="sm"
          icon={<FloppyDiskIcon size={16} weight="bold" aria-hidden="true" />}
          onClick={onQuickSave}
        >
          快捷保存
        </Button>
        {onReturnHome && (
          <Button
            variant="ghost"
            size="sm"
            icon={<HouseIcon size={16} weight="bold" aria-hidden="true" />}
            onClick={onReturnHome}
          >
            返回首页
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={<QuestionIcon size={16} weight="bold" aria-hidden="true" />}
          onClick={onOpenRules}
        >
          规则
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<GearSixIcon size={16} weight="bold" aria-hidden="true" />}
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          onClick={onOpenSettings}
        >
          设置
        </Button>
      </div>
    </header>
  );
}
