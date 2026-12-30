import React, { useEffect, useMemo, useState } from 'react';
import { Download, SlidersHorizontal, X } from 'lucide-react';
import { PlanInputs, SavedPlan } from './types/plan';
import { calculateAdPlan, DEFAULT_INPUTS, exportPlanToCsv } from './utils/adPlanCalculator';
import {
  loadChecklist,
  loadDraftInputs,
  loadSavedPlans,
  persistSavedPlans,
  saveChecklist,
  saveDraftInputs,
} from './utils/storage';
import { InputsSidebar } from './components/InputsSidebar';
import { OverviewSection } from './components/OverviewSection';
import { TestingPlaybook } from './components/TestingPlaybook';
import { CampaignStructure } from './components/CampaignStructure';
import { AllocationForecast } from './components/AllocationForecast';
import { SavedPlansDrawer } from './components/SavedPlansDrawer';

type TabKey = 'overview' | 'playbook' | 'campaigns' | 'tables';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'playbook', label: 'Quy trình test' },
  { key: 'campaigns', label: 'Cấu trúc camp' },
  { key: 'tables', label: 'Bảng số liệu' },
];

export default function App() {
  const [inputs, setInputs] = useState<PlanInputs>(() => loadDraftInputs());
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadChecklist());
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>(() => loadSavedPlans());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileInputsOpen, setMobileInputsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const plan = useMemo(() => calculateAdPlan(inputs), [inputs]);

  useEffect(() => {
    saveDraftInputs(inputs);
  }, [inputs]);

  useEffect(() => {
    saveChecklist(checkedIds);
  }, [checkedIds]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUpdateInputs = (patch: Partial<PlanInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setInputs(DEFAULT_INPUTS);
    setCheckedIds([]);
    showToast('Đã khôi phục số liệu mặc định Motius');
  };

  const handleToggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSavePlan = () => {
    const cleanName = inputs.productName.trim() || 'Sản phẩm chưa đặt tên';
    const now = new Date();
    const savedAt = now.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    const newPlan: SavedPlan = {
      id: `plan-${Date.now()}`,
      name: cleanName,
      savedAt,
      inputs: { ...inputs },
      checkedIds: [...checkedIds],
    };

    const next = [newPlan, ...savedPlans];
    setSavedPlans(next);
    persistSavedPlans(next);
    showToast(`Đã lưu kế hoạch “${cleanName}”`);
  };

  const handleLoadPlan = (saved: SavedPlan) => {
    setInputs({ ...saved.inputs });
    setCheckedIds([...saved.checkedIds]);
    setDrawerOpen(false);
    showToast(`Đã mở kế hoạch “${saved.name}”`);
  };

  const handleDeletePlan = (id: string) => {
    const next = savedPlans.filter((p) => p.id !== id);
    setSavedPlans(next);
    persistSavedPlans(next);
    showToast('Đã xóa kế hoạch đã lưu');
  };

  const handleExportCsv = () => {
    exportPlanToCsv(plan);
    showToast('Đã tải xuống file CSV kế hoạch 30 ngày');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: đúng 3 vùng (Brand — 4 nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Motius Ads Plan
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Điều hướng chính">
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-blue-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất CSV
          </button>
        </div>

        {/* Thanh tab cho mobile */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setMobileInputsOpen(true)}
            className="px-3 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Thông số
          </button>
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main 2-column Workbench */}
      <main
        id="top"
        className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 print-full-width"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[356px_minmax(0,1fr)] gap-6 items-start">
          {/* Desktop sidebar */}
          <div className="hidden lg:block sticky top-[88px] no-print">
            <InputsSidebar
              inputs={inputs}
              productSlug={plan.productSlug}
              opsFeeAmount={plan.thresholds.opsFeeAmount}
              grossMarginBeforeAds={plan.thresholds.grossMarginBeforeAds}
              breakEvenCpa={plan.thresholds.breakEvenCpa}
              savedCount={savedPlans.length}
              onChange={handleUpdateInputs}
              onReset={handleReset}
              onSavePlan={handleSavePlan}
              onOpenSaved={() => setDrawerOpen(true)}
            />
          </div>

          {/* Right active viewport */}
          <div className="min-w-0">
            {activeTab === 'overview' && (
              <OverviewSection
                plan={plan}
                onJumpToTab={setActiveTab}
                onSetCloseRate={(pct) => handleUpdateInputs({ closeRatePct: pct })}
              />
            )}
            {activeTab === 'playbook' && (
              <TestingPlaybook
                plan={plan}
                checkedIds={checkedIds}
                onToggleCheck={handleToggleCheck}
              />
            )}
            {activeTab === 'campaigns' && (
              <CampaignStructure plan={plan} onNotify={showToast} />
            )}
            {activeTab === 'tables' && (
              <AllocationForecast
                plan={plan}
                onExportCsv={handleExportCsv}
                onPrint={handlePrint}
              />
            )}
          </div>
        </div>
      </main>

      {/* Mobile inputs drawer */}
      {mobileInputsOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMobileInputsOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm bg-slate-50 h-full overflow-y-auto p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-slate-900">Chỉnh thông số</span>
              <button
                type="button"
                onClick={() => setMobileInputsOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Đóng bảng thông số"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <InputsSidebar
              inputs={inputs}
              productSlug={plan.productSlug}
              opsFeeAmount={plan.thresholds.opsFeeAmount}
              grossMarginBeforeAds={plan.thresholds.grossMarginBeforeAds}
              breakEvenCpa={plan.thresholds.breakEvenCpa}
              savedCount={savedPlans.length}
              onChange={handleUpdateInputs}
              onReset={handleReset}
              onSavePlan={handleSavePlan}
              onOpenSaved={() => {
                setMobileInputsOpen(false);
                setDrawerOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Saved plans drawer */}
      <SavedPlansDrawer
        open={drawerOpen}
        plans={savedPlans}
        onClose={() => setDrawerOpen(false)}
        onLoad={handleLoadPlan}
        onDelete={handleDeletePlan}
      />

      {/* Quiet Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
