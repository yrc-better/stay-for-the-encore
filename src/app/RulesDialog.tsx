import { Dialog, StatusBadge } from "../components";

interface RulesDialogProps {
  open: boolean;
  onClose: () => void;
}

const coreStatRules = [
  ["创作", "决定单曲与专辑的词曲下限与评分上限，配合灵感词条放大爆发。"],
  ["演奏", "决定现场稳健度、编曲扎实度与高难场馆容错。"],
  ["人气", "决定上榜峰位、首发播放量、咖位晋升与邀约档位。"],
  ["口碑", "决定乐评打分权重、年度金曲大赏入围率与长尾评价。"],
  ["精力", "全队共享体力；过低会影响心态与发挥，聚餐休整或余点结算可快速回复。"],
  ["人脉 / 资金", "人脉拉高商演与邀约质量；所有收支统一走乐队公共账户。"],
];

export function RulesDialog({ open, onClose }: RulesDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="工作站规则（v3.0）"
      description="随时查阅核心玩法，不会打断当前月份推进。"
      size="lg"
    >
      <div className="rules-grid">
        <section>
          <h3>每月节奏与 6+2 行动</h3>
          <p>每月拥有 3 点共享行动点（AP），同一种固定行动每月限执行一次。</p>
          <ul>
            <li>6 大固定核心行动：写歌/制作、乐队排练、登台演出、宣发/混圈、接活赚钱、聚餐休整。</li>
            <li>月初根据时代与咖位刷出 0–2 张「本月限定机缘卡」，提供高性价比奇遇与稀有灵感。</li>
            <li>登台演出支持「亲自盯场（3 步 Encore）」与「一键速演」双模式。</li>
            <li>支持「沿用上月常规安排」快捷推进；遇事件、作品完工或低精力时自动停下。</li>
            <li>月末按 1–6 档咖位结算阶梯运营费与流媒体长尾版税，余点加速恢复全队精力。</li>
          </ul>
        </section>

        <section>
          <h3>核心大面板与队友天赋</h3>
          <div className="rules-attributes">
            {coreStatRules.map(([label, text]) => (
              <div key={label}>
                <StatusBadge tone="accent" showIcon={false}>
                  {label}
                </StatusBadge>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3>双轨造物、年度大赏与四大时代</h3>
          <ul>
            <li>排练、演出、接活与事件会掉落具象「灵感词条」（上限 8 条），每条灵感都有最契合的创作方向与情绪标签。</li>
            <li>立项时选择创作方向（商业 / 艺术 / 技术）、勾选 1–3 条灵感并指定主创队友触发专属天赋；单曲 2 步快测、专辑 4 步冲榜（可收录旧单曲主打加成），完工后 0 AP 立刻发行开盲盒看热评墙。</li>
            <li>6 档显性乐队咖位（地下草台 → 时代传奇）随人气、口碑、作品、演出与奖项稳步晋升。</li>
            <li>每年 12 月结算「年度盘点 & 金曲大赏」，争夺四项年度荣誉与奖金。</li>
            <li>每 5 年切换一次独立音乐时代浪潮（独立潮 → 流量潮 → 音乐节 → AI 与殿堂），踩中时代热门创作方向与情绪关键词将放大热度与口碑，完整生涯最长 20 年（240 个月），9 种独立乐队结局由你的路线选择自然谱写。</li>
          </ul>
        </section>
      </div>
    </Dialog>
  );
}
