import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, BookmarkPlus, FolderOpen } from 'lucide-react';
import { PlanInputs } from '../types/plan';
import { BUDGET_PRESETS, formatCompactVND, formatVND } from '../utils/adPlanCalculator';

interface InputsSidebarProps {
  inputs: PlanInputs;
  productSlug: string;
  opsFeeAmount: number;
  grossMarginBeforeAds: number;
  breakEvenCpa: number;
  savedCount: number;
  onChange: (next: Partial<PlanInputs>) => void;
  onReset: () => void;
  onSavePlan: () => void;
  onOpenSaved: () => void;
}

interface CurrencyInputProps {
  id: string;
  label: string;
  value: number;
  hint?: string;
  step?: number;
  onChange: (val: number) => void;
}

function CurrencyInput({ id, label, value, hint, step = 1000, onChange }: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const handleFocus = () => {
    setFocused(true);
    setDraft(value === 0 ? '' : String(Math.round(value)));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    setDraft(raw);
    onChange(raw === '' ? 0 : Number(raw));
  };

  const handleBlur = () => {
    setFocused(false);
  };

  const displayValue = focused ? draft : value === 0 ? '0' : new Intl.NumberFormat('vi-VN').format(Math.round(value));

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <label htmlFor={id} className="text-[13px] font-medium text-slate-700">
          {label}
        </label>
        {hint && (
          <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
            {hint}
          </span>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          step={step}
          value={displayValue}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          className="sheet-input w-full h-10 rounded-lg border px-3 pr-8 text-sm font-mono tabular-nums text-slate-900 text-right"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
          đ
        </span>
      </div>
    </div>
  );
}

interface PercentInputProps {
  id: string;
  label: string;
  value: number | null;
  placeholder?: string;
  hint?: string;
  allowEmpty?: boolean;
  onChange: (val: number | null) => void;
}

function PercentInput({
  id,
  label,
  value,
  placeholder = '0',
  hint,
  allowEmpty = false,
  onChange,
}: PercentInputProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <label htmlFor={id} className="text-[13px] font-medium text-slate-700">
          {label}
        </label>
        {hint && (
          <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
            {hint}
          </span>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          type="number"
          min={0}
          max={100}
          step="0.5"
          value={value === null ? '' : value}
          placeholder={placeholder}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') {
              onChange(allowEmpty ? null : 0);
              return;
            }
            const num = Number(raw);
            if (Number.isFinite(num)) {
              onChange(Math.max(0, Math.min(100, num)));
            }
          }}
          className="sheet-input w-full h-10 rounded-lg border px-3 pr-8 text-sm font-mono tabular-nums text-slate-900 text-right"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
          %
        </span>
      </div>
    </div>
  );
}

export function InputsSidebar({
  inputs,
  productSlug,
  opsFeeAmount,
  grossMarginBeforeAds,
  breakEvenCpa,
  savedCount,
  onChange,
  onReset,
  onSavePlan,
  onOpenSaved,
}: InputsSidebarProps) {
  const [showCostDetails, setShowCostDetails] = useState(true);

  return (
    <aside className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5 no-print">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">1. Thông tin nhập</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chỉ sửa các ô nền vàng. Mọi con số & quy trình tự cập nhật.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Khôi phục mặc định Motius"
          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Nhóm chính: Tên sản phẩm & Ngân sách */}
      <div className="space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <label htmlFor="product-name" className="text-[13px] font-medium text-slate-700">
              Tên sản phẩm
            </label>
            <span className="text-[11px] font-mono text-slate-400 truncate max-w-[140px]">
              {productSlug}
            </span>
          </div>
          <input
            id="product-name"
            type="text"
            value={inputs.productName}
            onChange={(e) => onChange({ productName: e.target.value })}
            placeholder="Ví dụ: Áo polo chống nhăn M2"
            className="sheet-input w-full h-10 rounded-lg border px-3 text-sm font-medium text-slate-900"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Dùng để tạo tên chiến dịch, nhóm test và kịch bản nội dung.
          </p>
        </div>

        <div>
          <CurrencyInput
            id="budget-30d"
            label="Ngân sách quảng cáo 30 ngày"
            value={inputs.budget}
            hint={`~${formatCompactVND(inputs.budget / 30)}/ngày`}
            step={500000}
            onChange={(val) => onChange({ budget: val })}
          />
          <div className="grid grid-cols-5 gap-1.5 mt-2">
            {BUDGET_PRESETS.map((preset) => {
              const active = inputs.budget === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChange({ budget: preset.value })}
                  className={`h-8 rounded-md text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <CurrencyInput
          id="target-cpa"
          label="Chi phí mỗi đơn mục tiêu (CPA)"
          value={inputs.targetCpa}
          hint={breakEvenCpa > 0 ? `Hòa vốn: ${formatCompactVND(breakEvenCpa)}` : undefined}
          step={5000}
          onChange={(val) => onChange({ targetCpa: val })}
        />

        <div>
          <PercentInput
            id="close-rate"
            label="Tỷ lệ chốt đơn từ tin nhắn"
            value={inputs.closeRatePct}
            placeholder="Để trống nếu chưa có"
            allowEmpty
            hint={inputs.closeRatePct === null ? 'Tùy chọn' : undefined}
            onChange={(val) => onChange({ closeRatePct: val })}
          />
          <div className="flex items-center justify-between gap-2 mt-1.5">
            <span className="text-[11px] text-slate-500">Điền nhanh giả định:</span>
            <div className="flex items-center gap-1">
              {[10, 15, 20, 25].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onChange({ closeRatePct: pct })}
                  className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded transition-colors ${
                    inputs.closeRatePct === pct
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Divider + Accordion chi phí sản phẩm */}
      <div className="border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={() => setShowCostDetails((prev) => !prev)}
          className="w-full flex items-center justify-between text-left group"
        >
          <div>
            <span className="text-[13px] font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
              Giá bán & Chi phí mỗi đơn
            </span>
            <span className="block text-[11px] text-slate-500 tabular-nums mt-0.5">
              Lãi trước ads: {formatVND(grossMarginBeforeAds)} · Hòa vốn: {formatVND(breakEvenCpa)}
            </span>
          </div>
          {showCostDetails ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showCostDetails && (
          <div className="mt-4 space-y-3">
            <CurrencyInput
              id="price"
              label="Giá bán mỗi đơn"
              value={inputs.price}
              hint="TB Motius"
              onChange={(val) => onChange({ price: val })}
            />
            <CurrencyInput
              id="cogs"
              label="Giá vốn mỗi đơn"
              value={inputs.cogs}
              onChange={(val) => onChange({ cogs: val })}
            />
            <div className="grid grid-cols-2 gap-3">
              <PercentInput
                id="ops-fee"
                label="Phí vận hành"
                value={inputs.opsFeePct}
                hint={formatCompactVND(opsFeeAmount)}
                onChange={(val) => onChange({ opsFeePct: val ?? 0 })}
              />
              <PercentInput
                id="return-rate"
                label="Tỷ lệ hoàn"
                value={inputs.returnRatePct}
                onChange={(val) => onChange({ returnRatePct: val ?? 0 })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <CurrencyInput
                id="shipping"
                label="Phí vận chuyển"
                value={inputs.shipping}
                onChange={(val) => onChange({ shipping: val })}
              />
              <CurrencyInput
                id="packaging"
                label="Phí đóng gói"
                value={inputs.packaging}
                onChange={(val) => onChange({ packaging: val })}
              />
            </div>
            <CurrencyInput
              id="return-penalty"
              label="Tiền mất thêm mỗi đơn hoàn"
              value={inputs.returnPenalty}
              hint="Phí ship hoàn"
              onChange={(val) => onChange({ returnPenalty: val })}
            />
          </div>
        )}
      </div>

      {/* Save / Open saved plans */}
      <div className="border-t border-slate-200 pt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onSavePlan}
          className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
          Lưu kế hoạch
        </button>
        <button
          type="button"
          onClick={onOpenSaved}
          className="h-9 px-3 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums"
        >
          <FolderOpen className="w-3.5 h-3.5 shrink-0" />
          Đã lưu ({savedCount})
        </button>
      </div>
    </aside>
  );
}
