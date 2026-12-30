import React from 'react';
import { Download, Printer } from 'lucide-react';
import { CalculatedPlan } from '../types/plan';
import { formatNumber, formatVND } from '../utils/adPlanCalculator';

interface AllocationForecastProps {
  plan: CalculatedPlan;
  onExportCsv: () => void;
  onPrint: () => void;
}

export function AllocationForecast({ plan, onExportCsv, onPrint }: AllocationForecastProps) {
  const { thresholds, tier, allocationRows, weeklySummary, forecasts, inputs } = plan;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Bảng số liệu tổng hợp (chuẩn file CSV Motius)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Đầy đủ các mục 2, 3, 4 và 5 đối chiếu chính xác với công thức file gốc
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrint}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            In / Lưu PDF
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="h-9 px-3.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất file CSV
          </button>
        </div>
      </div>

      {/* Mục 2 & Mục 3 song song */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print-break-inside-avoid">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-900">2. Ngưỡng tự tính</h3>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Lãi trước quảng cáo mỗi đơn</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {formatVND(thresholds.grossMarginBeforeAds)}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">
                  Chi phí mỗi đơn hòa vốn <span className="text-slate-400">(đã tính hoàn)</span>
                </td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                  {formatVND(thresholds.breakEvenCpa)}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">ROAS hòa vốn</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {formatNumber(thresholds.breakEvenRoas, 2)}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">ROAS tại mục tiêu</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-blue-700">
                  {formatNumber(thresholds.targetRoas, 2)}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Trần chi phí mỗi tin nhắn (mục tiêu)</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {thresholds.maxMsgCostTarget !== null ? formatVND(thresholds.maxMsgCostTarget) : '0 (chưa nhập tỷ lệ chốt)'}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Trần chi phí mỗi tin nhắn (hòa vốn)</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {thresholds.maxMsgCostBreakEven !== null ? formatVND(thresholds.maxMsgCostBreakEven) : '0 (chưa nhập tỷ lệ chốt)'}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Kiểm tra mục tiêu</td>
                <td
                  className={`py-2.5 px-5 text-right text-xs font-semibold ${
                    thresholds.targetStatus === 'valid'
                      ? 'text-emerald-700'
                      : thresholds.targetStatus === 'warning'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {thresholds.targetCheckLabel}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-900">3. Mức kế hoạch</h3>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Mức ngân sách</td>
                <td className="py-2.5 px-5 text-right text-xs font-semibold text-slate-900">
                  {tier.name}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Số thứ tự mức</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {tier.level}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Số nhóm creative thử</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {tier.creativeGroups}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Số tệp khách thử</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {tier.audienceGroups}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Kiểm tra ngân sách</td>
                <td
                  className={`py-2.5 px-5 text-right text-xs font-semibold ${
                    tier.budgetStatus === 'valid'
                      ? 'text-emerald-700'
                      : tier.budgetStatus === 'warning'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {tier.budgetCheckLabel}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Ngân sách tối thiểu đề xuất</td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                  {formatVND(tier.recommendedMinBudget)}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Tên sản phẩm đang tính</td>
                <td className="py-2.5 px-5 text-right text-xs font-medium text-slate-900 truncate max-w-[200px]">
                  {inputs.productName || 'Chưa đặt tên'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Mục 4: Phân bổ ngân sách */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-semibold text-slate-900">4. Phân bổ ngân sách (đồng)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="text-left font-medium py-3 px-5">Phân bổ tiền</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Tuần 1 (1–7)</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Tuần 2 (8–14)</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Tuần 3 (15–21)</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Tuần 4 (22–30)</th>
                <th className="text-right font-medium py-3 px-5 whitespace-nowrap">Cả tháng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allocationRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5">
                    <span className="font-medium text-slate-900">{row.label}</span>
                    <span className="block text-[11px] text-slate-400">{row.shortDesc}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatVND(row.w1, false)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatVND(row.w2, false)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatVND(row.w3, false)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatVND(row.w4, false)}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatVND(row.total, false)}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold border-t border-slate-200">
                <td className="py-3 px-5 text-slate-900">Tổng</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {formatVND(weeklySummary.w1, false)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {formatVND(weeklySummary.w2, false)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {formatVND(weeklySummary.w3, false)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {formatVND(weeklySummary.w4, false)}
                </td>
                <td className="py-3 px-5 text-right font-mono tabular-nums text-blue-700 whitespace-nowrap">
                  {formatVND(weeklySummary.total, false)}
                </td>
              </tr>
              <tr className="bg-slate-50/60">
                <td className="py-2.5 px-5 text-slate-600 text-xs">Trung bình mỗi ngày</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 text-xs whitespace-nowrap">
                  {formatVND(weeklySummary.dailyW1, false)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 text-xs whitespace-nowrap">
                  {formatVND(weeklySummary.dailyW2, false)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 text-xs whitespace-nowrap">
                  {formatVND(weeklySummary.dailyW3, false)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 text-xs whitespace-nowrap">
                  {formatVND(weeklySummary.dailyW4, false)}
                </td>
                <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-slate-800 text-xs whitespace-nowrap">
                  {formatVND(weeklySummary.dailyAvg, false)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Mục 5: Kết quả dự kiến */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-semibold text-slate-900">5. Kết quả dự kiến</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="text-left font-medium py-3 px-5">Kết quả dự kiến</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Chi phí mỗi đơn</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Số đơn đặt</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Doanh thu giao TC</th>
                <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Lãi sau quảng cáo</th>
                <th className="text-right font-medium py-3 px-5 whitespace-nowrap">Tin nhắn / ngày</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {forecasts.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5">
                    <span className="font-medium text-slate-900">{row.label}</span>
                    <span className="block text-[11px] text-slate-400">{row.note}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatVND(row.cpa, false)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatNumber(row.ordersPlaced)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatVND(row.deliveredRevenue, false)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                      row.profitAfterAds > 0
                        ? 'text-emerald-700'
                        : row.profitAfterAds < 0
                        ? 'text-rose-700'
                        : 'text-slate-700'
                    }`}
                  >
                    {formatVND(row.profitAfterAds, false)}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {row.messagesPerDay !== null
                      ? formatNumber(row.messagesPerDay, 1)
                      : 'Chưa nhập tỷ lệ chốt'}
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
