import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { CalculatedPlan, ValidationStatus } from '../types/plan';
import { formatCompactVND, formatNumber, formatVND } from '../utils/adPlanCalculator';

interface OverviewSectionProps {
  plan: CalculatedPlan;
  onJumpToTab: (tab: 'playbook' | 'campaigns' | 'tables') => void;
  onSetCloseRate: (pct: number) => void;
}

const STATUS_STYLES: Record<ValidationStatus, { bg: string; border: string; text: string; Icon: typeof CheckCircle2 }> = {
  valid: { bg: 'bg-emerald-50/70', border: 'border-emerald-200', text: 'text-emerald-800', Icon: CheckCircle2 },
  warning: { bg: 'bg-amber-50/70', border: 'border-amber-200', text: 'text-amber-800', Icon: AlertTriangle },
  error: { bg: 'bg-rose-50/70', border: 'border-rose-200', text: 'text-rose-800', Icon: XCircle },
};

const BAR_COLORS = {
  creative: 'bg-blue-700',
  audience: 'bg-sky-500',
  scale: 'bg-slate-900',
  retarget: 'bg-amber-500',
};

export function OverviewSection({ plan, onJumpToTab, onSetCloseRate }: OverviewSectionProps) {
  const { inputs, thresholds, tier, allocationRows, weeklySummary, forecasts } = plan;
  const good = forecasts[0];

  const targetStyle = STATUS_STYLES[thresholds.targetStatus];
  const budgetStyle = STATUS_STYLES[tier.budgetStatus];
  const TargetIcon = targetStyle.Icon;
  const BudgetIcon = budgetStyle.Icon;

  const creativeRow = allocationRows.find((r) => r.key === 'creative')!;
  const audienceRow = allocationRows.find((r) => r.key === 'audience')!;
  const scaleRow = allocationRows.find((r) => r.key === 'scale')!;
  const retargetRow = allocationRows.find((r) => r.key === 'retarget')!;

  const weekBars = [
    {
      label: 'Tuần 1',
      range: 'Ngày 1–7',
      total: weeklySummary.w1,
      daily: weeklySummary.dailyW1,
      segments: [{ key: 'creative' as const, label: 'Thử nội dung', amount: creativeRow.w1 }],
    },
    {
      label: 'Tuần 2',
      range: 'Ngày 8–14',
      total: weeklySummary.w2,
      daily: weeklySummary.dailyW2,
      segments: [{ key: 'audience' as const, label: 'Thử tệp khách', amount: audienceRow.w2 }],
    },
    {
      label: 'Tuần 3',
      range: 'Ngày 15–21',
      total: weeklySummary.w3,
      daily: weeklySummary.dailyW3,
      segments: [
        { key: 'scale' as const, label: 'Tăng trưởng', amount: scaleRow.w3 },
        { key: 'retarget' as const, label: 'Bám đuổi', amount: retargetRow.w3 },
      ],
    },
    {
      label: 'Tuần 4',
      range: 'Ngày 22–30 (9 ngày)',
      total: weeklySummary.w4,
      daily: weeklySummary.dailyW4,
      segments: [
        { key: 'scale' as const, label: 'Tăng trưởng', amount: scaleRow.w4 },
        { key: 'retarget' as const, label: 'Bám đuổi', amount: retargetRow.w4 },
      ],
    },
  ];

  const maxWeekTotal = Math.max(...weekBars.map((w) => w.total), 1);

  // Cơ cấu 1 đơn hàng (theo giá bán)
  const price = Math.max(inputs.price, 1);
  const returnExpectedCost =
    thresholds.grossMarginBeforeAds * (inputs.returnRatePct / 100) +
    inputs.returnPenalty * (inputs.returnRatePct / 100);
  const netProfitPerOrder = thresholds.breakEvenCpa - inputs.targetCpa;

  const unitParts = [
    { label: 'Giá vốn', amount: inputs.cogs, color: 'bg-slate-800' },
    { label: `Vận hành (${inputs.opsFeePct}%)`, amount: thresholds.opsFeeAmount, color: 'bg-slate-500' },
    { label: 'Ship + đóng gói', amount: inputs.shipping + inputs.packaging, color: 'bg-slate-400' },
    { label: `Dự phòng hoàn (${inputs.returnRatePct}%)`, amount: returnExpectedCost, color: 'bg-amber-500' },
    { label: 'CPA mục tiêu', amount: inputs.targetCpa, color: 'bg-blue-700' },
    ...(netProfitPerOrder > 0
      ? [{ label: 'Lãi ròng/đơn', amount: netProfitPerOrder, color: 'bg-emerald-600' }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Tóm tắt đầu trang */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
              <span>Mức {tier.level}</span>
              <span aria-hidden="true">·</span>
              <span>{tier.name}</span>
              <span aria-hidden="true">·</span>
              <span>{tier.creativeGroups} nhóm creative</span>
              <span aria-hidden="true">·</span>
              <span>{tier.audienceGroups} tệp khách</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1.5 text-balance">
              {inputs.productName.trim() || 'Sản phẩm mới'}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              {tier.objectiveNote}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onJumpToTab('playbook')}
            className="h-10 px-4 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            Xem quy trình test 4 tuần
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 KPI Strip — hairline dividers, không lồng card */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-5 mt-6 pt-6 border-t border-slate-200">
          <div>
            <p className="text-xs text-slate-500">CPA hòa vốn (đã tính hoàn)</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {formatVND(thresholds.breakEvenCpa)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              ROAS hòa vốn {formatNumber(thresholds.breakEvenRoas, 2)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">CPA mục tiêu</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {formatVND(inputs.targetCpa)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              ROAS mục tiêu {formatNumber(thresholds.targetRoas, 2)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Trần giá tin nhắn (mục tiêu)</p>
            {thresholds.maxMsgCostTarget !== null ? (
              <>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {formatVND(thresholds.maxMsgCostTarget)}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Hòa vốn: {formatVND(thresholds.maxMsgCostBreakEven!)}/tin
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-semibold text-amber-700 mt-1.5">Chưa nhập tỷ lệ chốt</p>
                <button
                  type="button"
                  onClick={() => onSetCloseRate(15)}
                  className="text-xs font-medium text-blue-700 hover:underline mt-0.5"
                >
                  Thử tạm mức 15% →
                </button>
              </>
            )}
          </div>

          <div>
            <p className="text-xs text-slate-500">Lãi sau ads (kịch bản Tốt)</p>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                good.profitAfterAds >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatVND(good.profitAfterAds)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {formatNumber(good.ordersPlaced)} đơn · {formatCompactVND(good.deliveredRevenue)} giao TC
            </p>
          </div>
        </div>
      </div>

      {/* 2 Kiểm tra tự động: Mục tiêu & Ngân sách */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`border rounded-xl p-4 flex items-start gap-3 ${targetStyle.bg} ${targetStyle.border}`}>
          <TargetIcon className={`w-5 h-5 shrink-0 mt-0.5 ${targetStyle.text}`} />
          <div>
            <p className={`text-sm font-semibold ${targetStyle.text}`}>
              Kiểm tra mục tiêu: {thresholds.targetCheckLabel}
            </p>
            <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
              {thresholds.targetCheckDetail}
            </p>
          </div>
        </div>

        <div className={`border rounded-xl p-4 flex items-start gap-3 ${budgetStyle.bg} ${budgetStyle.border}`}>
          <BudgetIcon className={`w-5 h-5 shrink-0 mt-0.5 ${budgetStyle.text}`} />
          <div>
            <p className={`text-sm font-semibold ${budgetStyle.text}`}>
              Kiểm tra ngân sách: {tier.budgetCheckLabel}
            </p>
            <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
              {tier.budgetCheckDetail}
            </p>
          </div>
        </div>
      </div>

      {/* Biểu đồ phân bổ ngân sách 4 tuần */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Phân bổ ngân sách 30 ngày</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Tổng {formatVND(weeklySummary.total)} · Trung bình {formatVND(weeklySummary.dailyAvg)}/ngày
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-700" aria-hidden="true" />
              Thử nội dung
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" aria-hidden="true" />
              Thử tệp khách
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-900" aria-hidden="true" />
              Tăng trưởng
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
              Bám đuổi
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {weekBars.map((week) => {
            const pctWidth = Math.max(4, Math.round((week.total / maxWeekTotal) * 100));
            return (
              <div key={week.label} className="grid grid-cols-1 sm:grid-cols-[150px_1fr_140px] gap-2 sm:gap-4 items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{week.label}</p>
                  <p className="text-xs text-slate-500">{week.range}</p>
                </div>

                <div className="h-9 bg-slate-100 rounded-lg overflow-hidden p-0.5 flex items-center">
                  <div
                    className="h-full flex rounded-md overflow-hidden transition-all duration-300"
                    style={{ width: `${pctWidth}%` }}
                  >
                    {week.segments
                      .filter((s) => s.amount > 0)
                      .map((seg) => {
                        const segPct = (seg.amount / Math.max(week.total, 1)) * 100;
                        return (
                          <div
                            key={seg.key}
                            title={`${seg.label}: ${formatVND(seg.amount)}`}
                            className={`${BAR_COLORS[seg.key]} h-full flex items-center justify-center text-[11px] font-medium text-white px-1.5 overflow-hidden whitespace-nowrap`}
                            style={{ width: `${segPct}%` }}
                          >
                            {segPct >= 26 ? `${seg.label} (${formatCompactVND(seg.amount)})` : ''}
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="sm:text-right flex sm:flex-col justify-between items-baseline sm:items-end tabular-nums">
                  <span className="text-sm font-mono font-semibold text-slate-900">
                    {formatVND(week.total)}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    {formatVND(week.daily)}/ngày
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2-col lower summary: Dự kiến kết quả & Cơ cấu 1 đơn */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col print-break-inside-avoid">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">5. Kết quả dự kiến (30 ngày)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                So sánh 3 kịch bản theo giá bán {formatVND(inputs.price)} và hoàn {inputs.returnRatePct}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTab('tables')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              Xem bảng chi tiết →
            </button>
          </div>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="text-left font-medium py-2.5 pr-3">Kịch bản</th>
                  <th className="text-right font-medium py-2.5 px-2 whitespace-nowrap">CPA</th>
                  <th className="text-right font-medium py-2.5 px-2 whitespace-nowrap">Đơn đặt</th>
                  <th className="text-right font-medium py-2.5 px-2 whitespace-nowrap">DT giao TC</th>
                  <th className="text-right font-medium py-2.5 pl-2 whitespace-nowrap">Lãi sau ads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {forecasts.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pr-3 font-medium text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatVND(row.cpa)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatNumber(row.ordersPlaced)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatVND(row.deliveredRevenue)}
                    </td>
                    <td
                      className={`py-3 pl-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        row.profitAfterAds > 0
                          ? 'text-emerald-700'
                          : row.profitAfterAds < 0
                          ? 'text-rose-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {formatVND(row.profitAfterAds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between print-break-inside-avoid">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Cơ cấu 1 đơn hàng</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Từ giá bán {formatVND(inputs.price)}/đơn (lãi trước ads {formatVND(thresholds.grossMarginBeforeAds)})
            </p>

            {/* Stacked unit economics bar */}
            <div className="h-4 rounded-md overflow-hidden flex bg-slate-100 mt-4">
              {unitParts.map((part) => {
                const width = Math.max(0, (part.amount / price) * 100);
                return (
                  <div
                    key={part.label}
                    className={`${part.color} h-full`}
                    style={{ width: `${width}%` }}
                    title={`${part.label}: ${formatVND(part.amount)}`}
                  />
                );
              })}
            </div>

            <div className="mt-4 space-y-2">
              {unitParts.map((part) => (
                <div key={part.label} className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-slate-600">
                    <span className={`w-2 h-2 rounded-sm ${part.color}`} aria-hidden="true" />
                    {part.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">
                    {formatVND(part.amount)} ({Math.round((part.amount / price) * 100)}%)
                  </span>
                </div>
              ))}
              {netProfitPerOrder < 0 && (
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                  <span className="font-medium text-rose-700">Lỗ dự kiến mỗi đơn</span>
                  <span className="font-mono tabular-nums text-rose-700 font-semibold">
                    {formatVND(netProfitPerOrder)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onJumpToTab('campaigns')}
            className="mt-5 w-full h-9 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            Xem cấu trúc chiến dịch & tên camp copy ngay
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
