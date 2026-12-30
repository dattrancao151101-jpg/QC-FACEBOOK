import React from 'react';
import { X, Trash2, ArrowUpRight, FolderOpen } from 'lucide-react';
import { SavedPlan } from '../types/plan';
import { calculateAdPlan, formatVND } from '../utils/adPlanCalculator';

interface SavedPlansDrawerProps {
  open: boolean;
  plans: SavedPlan[];
  onClose: () => void;
  onLoad: (plan: SavedPlan) => void;
  onDelete: (id: string) => void;
}

export function SavedPlansDrawer({
  open,
  plans,
  onClose,
  onLoad,
  onDelete,
}: SavedPlansDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="absolute inset-0 bg-slate-900/30 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Kế hoạch đã lưu</h2>
            <p className="text-xs text-slate-500 mt-0.5">Lưu trữ cục bộ ngay trên trình duyệt này</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Đóng danh sách"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {plans.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <FolderOpen className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-sm font-medium text-slate-900">Chưa có kế hoạch nào được lưu</p>
              <p className="text-xs text-slate-500 mt-1 max-w-[240px]">
                Bấm “Lưu kế hoạch” ở bảng thông số để giữ lại cấu hình từng dòng sản phẩm mới.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {plans.map((plan) => {
                const preview = calculateAdPlan(plan.inputs);
                const goodProfit = preview.forecasts[0]?.profitAfterAds ?? 0;
                return (
                  <div
                    key={plan.id}
                    className="p-4 bg-white hover:bg-slate-50/80 transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {plan.name || plan.inputs.productName || 'Sản phẩm chưa đặt tên'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1 tabular-nums">
                        <span>{formatVND(plan.inputs.budget)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{preview.tier.name}</span>
                        <span aria-hidden="true">·</span>
                        <span>CPA {formatVND(plan.inputs.targetCpa)}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        Lãi dự kiến: {formatVND(goodProfit)} · Lưu {plan.savedAt}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoad(plan)}
                        className="h-8 px-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        Mở
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(plan.id)}
                        className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center justify-center"
                        title="Xóa kế hoạch"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
