import React, { useState } from 'react';
import { Check, CheckSquare, Square, Calendar, ShieldAlert, TrendingUp } from 'lucide-react';
import { CalculatedPlan } from '../types/plan';
import { formatVND } from '../utils/adPlanCalculator';

interface TestingPlaybookProps {
  plan: CalculatedPlan;
  checkedIds: string[];
  onToggleCheck: (id: string) => void;
}

const RULE_TONE = {
  error: 'text-rose-700 font-semibold',
  warning: 'text-amber-700 font-semibold',
  neutral: 'text-slate-700 font-semibold',
  valid: 'text-emerald-700 font-semibold',
};

export function TestingPlaybook({ plan, checkedIds, onToggleCheck }: TestingPlaybookProps) {
  const [selectedWeek, setSelectedWeek] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const { phases, creativeAngles, audiences, decisionRules, inputs, tier } = plan;

  const allChecklistIds = phases.flatMap((p) => p.checklist.map((c) => c.id));
  const completedCount = allChecklistIds.filter((id) => checkedIds.includes(id)).length;
  const totalCount = allChecklistIds.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const visiblePhases =
    selectedWeek === 'all' ? phases : phases.filter((p) => p.week === selectedWeek);

  return (
    <div className="space-y-6">
      {/* Header bar + Filter controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Quy trình test & triển khai 30 ngày — {inputs.productName.trim() || 'Sản phẩm mới'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Lộ trình tự tính theo mức {tier.level} ({tier.name}) · {tier.creativeGroups} nhóm creative · {tier.audienceGroups} tệp khách · Tiến độ checklist {completedCount}/{totalCount} ({progressPct}%)
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar self-start lg:self-auto no-print">
          {(
            [
              { id: 'all', label: 'Cả 4 tuần' },
              { id: 1, label: 'Tuần 1' },
              { id: 2, label: 'Tuần 2' },
              { id: 3, label: 'Tuần 3' },
              { id: 4, label: 'Tuần 4' },
            ] as const
          ).map((item) => {
            const active = selectedWeek === item.id;
            return (
              <button
                key={String(item.id)}
                type="button"
                onClick={() => setSelectedWeek(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Thanh tiến độ checklist */}
      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden -mt-4 mx-1 no-print">
        <div
          className="h-full bg-blue-700 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Chi tiết từng tuần */}
      <div className="space-y-5">
        {visiblePhases.map((phase) => {
          const doneInPhase = phase.checklist.filter((c) => checkedIds.includes(c.id)).length;
          return (
            <section
              key={phase.week}
              className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid"
            >
              {/* Top row */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      Tuần {phase.week}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{phase.dateRange} ({phase.days} ngày)</span>
                    <span aria-hidden="true">·</span>
                    <span>{phase.focusLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doneInPhase}/{phase.checklist.length} việc xong</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mt-1.5">{phase.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
                    {phase.goal}
                  </p>
                </div>

                <div className="md:text-right shrink-0 tabular-nums">
                  <p className="text-xs text-slate-500">Ngân sách tuần {phase.week}</p>
                  <p className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                    {formatVND(phase.totalBudget)}
                  </p>
                  <p className="text-xs font-mono text-blue-700 mt-0.5">
                    TB {formatVND(phase.dailyBudget)}/ngày
                  </p>
                  {phase.retargetBudget > 0 && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Scale {formatVND(Math.round(phase.primarySpendBudget / phase.days))}/ng · Bám đuổi {formatVND(phase.retargetDailyBudget)}/ng
                    </p>
                  )}
                </div>
              </div>

              {/* Thiết lập & Tiêu chí */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
                      Cách thiết lập chiến dịch
                    </h4>
                    <p className="text-sm text-slate-800 leading-relaxed">{phase.setupSummary}</p>
                    <p className="text-xs text-slate-500 mt-2">
                      Cấu trúc: <span className="text-slate-800 font-medium">{phase.campaignType}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Mục tiêu tối ưu: <span className="text-slate-800 font-medium">{phase.optimizationGoal}</span>
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 mb-2">
                      Tiêu chí đạt ({phase.decisionCheckDay})
                    </h4>
                    <ul className="space-y-1.5">
                      {phase.passCriteria.map((criterion, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{criterion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Checklist tương tác */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">
                    Danh sách việc cần làm
                  </h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                    {phase.checklist.map((item) => {
                      const checked = checkedIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleCheck(item.id)}
                          className={`w-full text-left p-3 flex items-start gap-2.5 transition-colors ${
                            checked ? 'bg-slate-50' : 'bg-white hover:bg-slate-50/70'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-[13px] font-medium ${
                                checked ? 'text-slate-400 line-through' : 'text-slate-900'
                              }`}
                            >
                              {item.text}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Creative matrix for Week 1 */}
              {phase.week === 1 && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <h4 className="text-xs font-semibold text-slate-900 mb-3">
                    Gợi ý {creativeAngles.length} nhóm nội dung (Creative) cần chuẩn bị cho Tuần 1
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {creativeAngles.map((cr) => (
                      <div key={cr.code} className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/80">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-blue-700">
                            {cr.code} · {formatVND(cr.dailyBudget)}/ngày
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 mt-1">{cr.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{cr.format}</p>
                        <p className="text-xs text-slate-700 mt-2 leading-relaxed">{cr.hookIdea}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Audience matrix for Week 2 */}
              {phase.week === 2 && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <h4 className="text-xs font-semibold text-slate-900 mb-3">
                    Gợi ý {audiences.length} tệp khách hàng cần tách nhóm ở Tuần 2
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {audiences.map((aud) => (
                      <div key={aud.code} className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/80">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-blue-700">
                            {aud.code} · {aud.type}
                          </span>
                          <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                            {formatVND(aud.dailyBudget)}/ng
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 mt-1">{aud.name}</p>
                        <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                          {aud.targeting}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Khi nào tắt / Khi nào giữ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5 pt-5 border-t border-slate-100">
                <div className="bg-rose-50/60 border border-rose-200/80 rounded-lg p-3.5 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-800 leading-relaxed">
                    <span className="font-semibold text-rose-800">Khi nào tắt / hạ tiền: </span>
                    {phase.killAction}
                  </p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-lg p-3.5 flex items-start gap-2.5">
                  <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-800 leading-relaxed">
                    <span className="font-semibold text-emerald-800">Khi nào giữ / nhân rộng: </span>
                    {phase.keepAction}
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Bảng quy tắc ra quyết định theo ngưỡng tiền thực tế */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Bảng quy tắc ra quyết định (Tắt / Giữ / Tăng ngân sách)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tự động quy đổi theo CPA mục tiêu và CPA hòa vốn của sản phẩm hiện tại
          </p>
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="text-left font-medium py-2.5 pr-3">Giai đoạn</th>
                <th className="text-left font-medium py-2.5 px-3">Điều kiện chỉ số</th>
                <th className="text-left font-medium py-2.5 px-3 whitespace-nowrap">Hành động</th>
                <th className="text-left font-medium py-2.5 pl-3">Lý do & thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {decisionRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pr-3 text-xs font-medium text-slate-900 whitespace-nowrap align-top">
                    {rule.stage}
                  </td>
                  <td className="py-3 px-3 text-xs font-mono text-slate-800 align-top">
                    {rule.trigger}
                  </td>
                  <td className={`py-3 px-3 text-xs whitespace-nowrap align-top ${RULE_TONE[rule.tone]}`}>
                    {rule.action}
                  </td>
                  <td className="py-3 pl-3 text-xs text-slate-600 align-top leading-relaxed">
                    {rule.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
