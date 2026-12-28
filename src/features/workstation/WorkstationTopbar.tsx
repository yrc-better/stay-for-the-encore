import {
  CrownSimpleIcon,
  FloppyDiskIcon,
  GearSixIcon,
  GuitarIcon,
  HouseIcon,
  QuestionIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button, StatusBadge } from "../../components";
import { getBandRankByLevel, getMusicEraById } from "../../data/eras";
import type { BandRankLevel, MusicEraId } from "../../domain";
import { ERA_SHORT_LABELS } from "./workstationHelpers";

export interface WorkstationTopbarProps {
  bandName: string;
  genreLabel: string;
  eraId: MusicEraId;
  rankLevel: BandRankLevel;
  year: number;
  month: number;
  settingsOpen: boolean;
  onQuickSave: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onReturnHome?: () => void;
  audioSlot?: ReactNode;
}

export function WorkstationTopbar({
  bandName,
  genreLabel,
  eraId,
  rankLevel,
  year,
  month,
  settingsOpen,
  onQuickSave,
  onOpenRules,
  onOpenSettings,
  onReturnHome,
  audioSlot,
}: WorkstationTopbarProps) {
  const era = getMusicEraById(eraId);
  const rank = getBandRankByLevel(rankLevel);
  const eraShortLabel = ERA_SHORT_LABELS[eraId];

  return (
    <header className="ws-topbar">
      <div className="ws-topbar__brand">
        <span className="ws-topbar__mark" aria-hidden="true">
          <GuitarIcon size={21} weight="fill" />
        </span>
        <div>
          <p>乐队后台工作站 · v3.0</p>
          <h1>{bandName}</h1>
        </div>
      </div>

      <div className="ws-topbar__meta">
        <StatusBadge tone="accent">{genreLabel}</StatusBadge>
        <span title={`${era.title}：${era.subtitle}`}>
          <StatusBadge
            tone="info"
            icon={<SparkleIcon size={12} weight="fill" aria-hidden="true" />}
            className="ws-stage-badge"
            aria-label={`当前音乐时代：${eraShortLabel}`}
          >
            {eraShortLabel}
          </StatusBadge>
        </span>
        <span title={`${rank.title}（${rank.level}/6）：${rank.tagline}`}>
          <StatusBadge
            tone="warning"
            icon={<CrownSimpleIcon size={12} weight="fill" aria-hidden="true" />}
            className="ws-rank-badge"
            aria-label={`当前乐队咖位：${rank.level}/6 ${rank.title}`}
          >
            {rank.level}/6 {rank.title}
          </StatusBadge>
        </span>
        <span className="ws-topbar__calendar" title={era.title}>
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
