import React, { useMemo, useState } from 'react';
import {
  Folder,
  LayoutGrid,
  PanelTop,
  Copy,
  Check,
  ChevronRight,
  ChevronDown,
  MapPin,
  Users,
  ShieldBan,
  Smartphone,
  X,
} from 'lucide-react';
import { AdSetBlueprint, CalculatedPlan } from '../types/plan';
import { formatVND } from '../utils/adPlanCalculator';

type LevelTab = 'campaigns' | 'adsets' | 'ads';
type WeekFilter = 'all' | 1 | 2 | 3 | 4;

interface CampaignStructureProps {
  plan: CalculatedPlan;
  onNotify: (message: string) => void;
}

export function CampaignStructure({ plan, onNotify }: CampaignStructureProps) {
  const [levelTab, setLevelTab] = useState<LevelTab>('campaigns');
  const [weekFilter, setWeekFilter] = useState<WeekFilter>('all');
  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);
  const [selectedAdSetIds, setSelectedAdSetIds] = useState<string[]>([]);
  const [expandedAdSetId, setExpandedAdSetId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { campaigns, adSets, ads, productSlug, inputs, weeklySummary } = plan;

  const copyText = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    onNotify(`Đã chép ${label}`);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  // Filtered datasets mirroring Meta Ads Manager drill-down
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => weekFilter === 'all' || c.week === weekFilter);
  }, [campaigns, weekFilter]);

  const filteredAdSets = useMemo(() => {
    return adSets.filter((a) => {
      const matchWeek = weekFilter === 'all' || a.week === weekFilter;
      const matchCamp =
        selectedCampaignIds.length === 0 || selectedCampaignIds.includes(a.campaignId);
      return matchWeek && matchCamp;
    });
  }, [adSets, weekFilter, selectedCampaignIds]);

  const filteredAds = useMemo(() => {
    return ads.filter((ad) => {
      const matchWeek = weekFilter === 'all' || ad.week === weekFilter;
      const matchCamp =
        selectedCampaignIds.length === 0 || selectedCampaignIds.includes(ad.campaignId);
      const matchAdSet =
        selectedAdSetIds.length === 0 || selectedAdSetIds.includes(ad.adSetId);
      return matchWeek && matchCamp && matchAdSet;
    });
  }, [ads, weekFilter, selectedCampaignIds, selectedAdSetIds]);

  const toggleCampaignSelect = (id: string) => {
    setSelectedAdSetIds([]);
    setSelectedCampaignIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAdSetSelect = (id: string) => {
    setSelectedAdSetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const clearSelections = () => {
    setSelectedCampaignIds([]);
    setSelectedAdSetIds([]);
  };

  const drillIntoCampaign = (campaignId: string) => {
    setSelectedCampaignIds([campaignId]);
    setSelectedAdSetIds([]);
    setLevelTab('adsets');
  };

  const drillIntoAdSet = (adSet: AdSetBlueprint) => {
    setSelectedCampaignIds([adSet.campaignId]);
    setSelectedAdSetIds([adSet.id]);
    setLevelTab('ads');
  };

  const handleCopyActiveTab = () => {
    if (levelTab === 'campaigns') {
      const text = filteredCampaigns
        .map(
          (c) =>
            `${c.weekLabel} | ${c.campaignName} | ${c.bidStrategy} | ${formatVND(c.dailyBudget)}/ngày | Tổng ${formatVND(c.totalBudget)} | ${c.adSetCount} nhóm`
        )
        .join('\n');
      copyText('bulk-copy', text, `${filteredCampaigns.length} chiến dịch`);
    } else if (levelTab === 'adsets') {
      const text = filteredAdSets
        .map(
          (a) =>
            `${a.weekLabel} | ${a.adSetName} | ${formatVND(a.dailyBudget)}/ngày (Tổng ${formatVND(a.totalBudget)}) | ${a.ageGender} | ${a.location} | ${a.detailedTargeting} | Loại trừ: ${a.exclusion}`
        )
        .join('\n');
      copyText('bulk-copy', text, `${filteredAdSets.length} nhóm quảng cáo`);
    } else {
      const text = filteredAds
        .map(
          (ad) =>
            `${ad.weekLabel} | ${ad.adName} | Nhóm: ${ad.adSetName} | ${ad.format} | CTA: ${ad.ctaButton} | Hook: ${ad.hook3s}`
        )
        .join('\n');
      copyText('bulk-copy', text, `${filteredAds.length} bài quảng cáo`);
    }
  };

  const handleCopyAdSetSpec = (adSet: AdSetBlueprint) => {
    const spec = [
      `Nhóm quảng cáo: ${adSet.adSetName}`,
      `Thuộc chiến dịch: ${adSet.campaignName}`,
      `Giai đoạn: ${adSet.weekLabel} (${adSet.days} ngày)`,
      `Ngân sách: ${formatVND(adSet.dailyBudget)}/ngày — Tổng ${formatVND(adSet.totalBudget)} (${adSet.budgetOwnerLabel})`,
      `Tối ưu: ${adSet.optimizationEvent}`,
      `Vị trí: ${adSet.location}`,
      `Độ tuổi / Giới tính: ${adSet.ageGender}`,
      `Tệp (${adSet.audienceType}): ${adSet.detailedTargeting}`,
      `Loại trừ: ${adSet.exclusion}`,
      `Vị trí hiển thị: ${adSet.placements}`,
    ].join('\n');
    copyText(`spec-${adSet.id}`, spec, `thông số target ${adSet.adSetName}`);
  };

  const activeTotals = useMemo(() => {
    if (levelTab === 'campaigns') {
      return {
        count: filteredCampaigns.length,
        totalBudget: filteredCampaigns.reduce((acc, c) => acc + c.totalBudget, 0),
        avgDaily:
          weekFilter === 'all'
            ? weeklySummary.dailyAvg
            : Math.round(
                filteredCampaigns.reduce((acc, c) => acc + c.dailyBudget, 0)
              ),
      };
    }
    if (levelTab === 'adsets') {
      return {
        count: filteredAdSets.length,
        totalBudget: filteredAdSets.reduce((acc, a) => acc + a.totalBudget, 0),
        avgDaily:
          weekFilter === 'all'
            ? weeklySummary.dailyAvg
            : filteredAdSets.reduce((acc, a) => acc + a.dailyBudget, 0),
      };
    }
    return {
      count: filteredAds.length,
      totalBudget: filteredAdSets.reduce((acc, a) => acc + a.totalBudget, 0),
      avgDaily: filteredAds.reduce((acc, ad) => acc + ad.estimatedDailyBudget, 0),
    };
  }, [levelTab, filteredCampaigns, filteredAdSets, filteredAds, weekFilter, weeklySummary.dailyAvg]);

  const tabItems: {
    key: LevelTab;
    label: string;
    count: number;
    Icon: typeof Folder;
    selectionCount: number;
  }[] = [
    {
      key: 'campaigns',
      label: 'Chiến dịch',
      count: filteredCampaigns.length,
      Icon: Folder,
      selectionCount: selectedCampaignIds.length,
    },
    {
      key: 'adsets',
      label: 'Nhóm quảng cáo',
      count: filteredAdSets.length,
      Icon: LayoutGrid,
      selectionCount: selectedAdSetIds.length,
    },
    {
      key: 'ads',
      label: 'Quảng cáo',
      count: filteredAds.length,
      Icon: PanelTop,
      selectionCount: 0,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Tóm tắt ngắn gọn phía trên */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Cấu trúc triển khai trên Trình quản lý quảng cáo Facebook
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Sản phẩm <span className="font-mono text-slate-700">{productSlug}</span> · Tổng ngân sách 30 ngày{' '}
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {formatVND(weeklySummary.total)}
            </span>{' '}
            · Chọn 1 chiến dịch hoặc nhóm để lọc xuống cấp con tương ứng.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyActiveTab}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto no-print"
        >
          {copiedId === 'bulk-copy' ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          Chép danh sách đang xem
        </button>
      </div>

      {/* Meta Ads Manager 3-tab folder container */}
      <div>
        {/* Folder tabs matching screenshot: Chiến dịch / Nhóm quảng cáo / Quảng cáo */}
        <div
          role="tablist"
          aria-label="Cấp độ cấu trúc quảng cáo Facebook"
          className="flex items-end gap-1.5 overflow-x-auto no-scrollbar no-print"
        >
          {tabItems.map(({ key, label, count, Icon, selectionCount }) => {
            const active = levelTab === key;
            return (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setLevelTab(key)}
                className={`relative px-4 sm:px-5 h-11 rounded-t-xl border text-[13px] sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white border-slate-200 border-b-white text-[#0A78BE] font-semibold z-10 -mb-px'
                    : 'bg-slate-100/90 border-slate-200/80 text-slate-700 font-medium hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#0A78BE]' : 'text-slate-500'
                  }`}
                />
                <span>{label}</span>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    active ? 'text-[#0A78BE]/80' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
                {selectionCount > 0 && (
                  <span className="text-[11px] font-medium text-[#0A78BE] bg-sky-50 border border-sky-200 px-1.5 py-0.2 rounded">
                    đã chọn {selectionCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main connected white table sheet */}
        <div className="bg-white border border-slate-200 rounded-b-xl rounded-tr-xl overflow-hidden">
          {/* Toolbar: lọc theo tuần + trạng thái lọc theo cấp cha */}
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'all', label: 'Cả 4 tuần' },
                    { id: 1, label: 'Tuần 1' },
                    { id: 2, label: 'Tuần 2' },
                    { id: 3, label: 'Tuần 3' },
                    { id: 4, label: 'Tuần 4' },
                  ] as const
                ).map((item) => {
                  const active = weekFilter === item.id;
                  return (
                    <button
                      key={String(item.id)}
                      type="button"
                      onClick={() => setWeekFilter(item.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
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

              {(selectedCampaignIds.length > 0 || selectedAdSetIds.length > 0) && (
                <button
                  type="button"
                  onClick={clearSelections}
                  className="h-7 px-2.5 rounded-md border border-sky-200 bg-sky-50 text-[#0A78BE] text-xs font-medium inline-flex items-center gap-1 hover:bg-sky-100 transition-colors whitespace-nowrap"
                >
                  Đang lọc {selectedCampaignIds.length > 0 ? `${selectedCampaignIds.length} chiến dịch` : ''}
                  {selectedAdSetIds.length > 0 ? ` / ${selectedAdSetIds.length} nhóm` : ''}
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="text-xs text-slate-500 tabular-nums">
              {activeTotals.count} mục · Tổng giai đoạn{' '}
              <span className="font-mono font-semibold text-slate-900">
                {formatVND(activeTotals.totalBudget)}
              </span>
            </div>
          </div>

          {/* TAB 1: CHIẾN DỊCH */}
          {levelTab === 'campaigns' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[880px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-xs text-slate-500">
                    <th className="w-10 py-3 pl-4 pr-2 text-center">
                      <span className="sr-only">Chọn</span>
                    </th>
                    <th className="text-left font-medium py-3 px-3">Tên chiến dịch & Mục tiêu</th>
                    <th className="text-left font-medium py-3 px-3 whitespace-nowrap">Giai đoạn</th>
                    <th className="text-left font-medium py-3 px-3 whitespace-nowrap">Cách chia NS</th>
                    <th className="text-right font-medium py-3 px-3 whitespace-nowrap">NS / ngày</th>
                    <th className="text-right font-medium py-3 px-3 whitespace-nowrap">Tổng giai đoạn</th>
                    <th className="text-right font-medium py-3 px-4 whitespace-nowrap">Nhóm QC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredCampaigns.map((camp) => {
                    const checked = selectedCampaignIds.includes(camp.id);
                    return (
                      <tr
                        key={camp.id}
                        className={`transition-colors ${
                          checked ? 'bg-sky-50/50' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 pl-4 pr-2 text-center align-top">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCampaignSelect(camp.id)}
                            aria-label={`Chọn chiến dịch ${camp.campaignName}`}
                            className="w-4 h-4 rounded border-slate-300 text-[#0A78BE] focus:ring-[#0A78BE] mt-0.5 cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-3 align-top">
                          <div className="flex items-center gap-2">
                            <code className="text-xs font-mono font-semibold text-[#0A78BE] break-all">
                              {camp.campaignName}
                            </code>
                            <button
                              type="button"
                              onClick={() => copyText(camp.id, camp.campaignName, `tên ${camp.phase}`)}
                              title="Chép tên chiến dịch"
                              className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 no-print"
                            >
                              {copiedId === camp.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            {camp.buyingType} · {camp.objective} · {camp.adsPerAdSet}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{camp.note}</p>
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <p className="text-xs font-semibold text-slate-900">{camp.weekLabel}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {camp.phase} · {camp.days} ngày
                          </p>
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <p className="text-xs font-mono font-semibold text-slate-900">
                            {camp.bidStrategy}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {camp.bidStrategy === 'ABO' ? 'Ngân sách tại nhóm' : 'Ngân sách chiến dịch'}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 align-top text-right whitespace-nowrap tabular-nums">
                          <p className="text-xs font-mono font-semibold text-slate-900">
                            {formatVND(camp.dailyBudget)}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                            ~{formatVND(camp.perAdSetDaily)}/nhóm
                          </p>
                        </td>
                        <td className="py-3.5 px-3 align-top text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {formatVND(camp.totalBudget)}
                        </td>
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => drillIntoCampaign(camp.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0A78BE] hover:underline no-print"
                          >
                            Xem {camp.adSetCount} nhóm
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          <span className="hidden print:inline text-xs font-mono">
                            {camp.adSetCount}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: NHÓM QUẢNG CÁO (Target chi tiết & Ngân sách từng giai đoạn) */}
          {levelTab === 'adsets' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[960px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-xs text-slate-500">
                    <th className="w-10 py-3 pl-4 pr-2 text-center">
                      <span className="sr-only">Chọn</span>
                    </th>
                    <th className="text-left font-medium py-3 px-3 min-w-[240px]">Nhóm quảng cáo</th>
                    <th className="text-left font-medium py-3 px-3 min-w-[300px]">
                      Cách Target (Vị trí · Tuổi · Tệp)
                    </th>
                    <th className="text-right font-medium py-3 px-3 whitespace-nowrap">
                      Chi phí / ngày
                    </th>
                    <th className="text-right font-medium py-3 px-3 whitespace-nowrap">
                      Tổng giai đoạn
                    </th>
                    <th className="text-right font-medium py-3 px-4 whitespace-nowrap">Bài QC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredAdSets.map((adSet) => {
                    const checked = selectedAdSetIds.includes(adSet.id);
                    const expanded = expandedAdSetId === adSet.id;
                    return (
                      <React.Fragment key={adSet.id}>
                        <tr
                          className={`transition-colors ${
                            checked ? 'bg-sky-50/50' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="py-3.5 pl-4 pr-2 text-center align-top">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAdSetSelect(adSet.id)}
                              aria-label={`Chọn nhóm ${adSet.adSetName}`}
                              className="w-4 h-4 rounded border-slate-300 text-[#0A78BE] focus:ring-[#0A78BE] mt-0.5 cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <div className="flex items-center gap-1.5">
                              <code className="text-xs font-mono font-semibold text-slate-900 break-all">
                                {adSet.adSetName}
                              </code>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(adSet.id, adSet.adSetName, `tên nhóm ${adSet.adSetName}`)
                                }
                                title="Chép tên nhóm"
                                className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 no-print"
                              >
                                {copiedId === adSet.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {adSet.weekLabel} ({adSet.days} ngày) · {adSet.phase}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Tối ưu: {adSet.optimizationEvent}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAdSetId(expanded ? null : adSet.id)
                              }
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#0A78BE] hover:underline no-print"
                            >
                              {expanded ? (
                                <>
                                  Thu gọn thông số <ChevronDown className="w-3 h-3" />
                                </>
                              ) : (
                                <>
                                  Xem loại trừ & vị trí hiển thị <ChevronRight className="w-3 h-3" />
                                </>
                              )}
                            </button>
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <p className="text-xs font-semibold text-slate-900">
                              {adSet.audienceType}
                            </p>
                            <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                              {adSet.detailedTargeting}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1.5">
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-3 h-3 shrink-0" />
                                {adSet.ageGender}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 shrink-0" />
                                {adSet.location}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 align-top text-right whitespace-nowrap tabular-nums">
                            <p className="text-xs font-mono font-semibold text-slate-900">
                              {formatVND(adSet.dailyBudget)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {adSet.bidStrategy === 'ABO' ? 'Đặt tại nhóm (ABO)' : 'Ước tính từ CBO'}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 align-top text-right whitespace-nowrap tabular-nums">
                            <p className="text-xs font-mono font-semibold text-slate-900">
                              {formatVND(adSet.totalBudget)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              trong {adSet.days} ngày
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => drillIntoAdSet(adSet)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0A78BE] hover:underline no-print"
                            >
                              Xem {adSet.adCount} bài
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <span className="hidden print:inline text-xs font-mono">
                              {adSet.adCount}
                            </span>
                          </td>
                        </tr>

                        {expanded && (
                          <tr className="bg-slate-50/80">
                            <td />
                            <td colSpan={5} className="py-3 px-3 pr-4">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                <div>
                                  <p className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                                    <ShieldBan className="w-3.5 h-3.5 text-rose-600" />
                                    Loại trừ đối tượng
                                  </p>
                                  <p className="text-slate-600 mt-1 leading-relaxed">
                                    {adSet.exclusion}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                                    <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                                    Vị trí hiển thị (Placements)
                                  </p>
                                  <p className="text-slate-600 mt-1 leading-relaxed">
                                    {adSet.placements}
                                  </p>
                                </div>
                                <div className="flex flex-col justify-between gap-2">
                                  <div>
                                    <p className="font-semibold text-slate-700">Lưu ý chạy</p>
                                    <p className="text-slate-600 mt-1 leading-relaxed">
                                      {adSet.note}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyAdSetSpec(adSet)}
                                    className="self-start h-8 px-3 rounded-md border border-slate-300 bg-white text-[11px] font-medium text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors"
                                  >
                                    {copiedId === `spec-${adSet.id}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    Chép đủ thông số Target nhóm này
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: QUẢNG CÁO */}
          {levelTab === 'ads' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[920px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-xs text-slate-500">
                    <th className="text-left font-medium py-3 pl-5 pr-3 min-w-[220px]">
                      Tên bài quảng cáo & Nhóm
                    </th>
                    <th className="text-left font-medium py-3 px-3 whitespace-nowrap">
                      Định dạng & Nguồn bài
                    </th>
                    <th className="text-left font-medium py-3 px-3 min-w-[280px]">
                      Hook 3 giây đầu & Nội dung chính
                    </th>
                    <th className="text-left font-medium py-3 px-3 whitespace-nowrap">
                      Tiêu đề & CTA
                    </th>
                    <th className="text-right font-medium py-3 pl-3 pr-5 whitespace-nowrap">
                      Ước tính / ngày
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredAds.map((ad) => (
                    <tr key={ad.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 align-top">
                        <div className="flex items-center gap-1.5">
                          <code className="text-xs font-mono font-semibold text-slate-900 break-all">
                            {ad.adName}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyText(ad.id, ad.adName, `tên bài ${ad.adName}`)}
                            title="Chép tên quảng cáo"
                            className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 no-print"
                          >
                            {copiedId === ad.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 mt-1 break-all">
                          {ad.adSetName}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {ad.weekLabel} · {ad.phase}
                        </p>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <p className="text-xs font-semibold text-slate-900">{ad.format}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{ad.postSource}</p>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <p className="text-xs text-slate-900 leading-relaxed">
                          <span className="font-semibold">Hook: </span>
                          {ad.hook3s}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                          {ad.primaryTextFocus}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">{ad.note}</p>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <p className="text-xs font-medium text-slate-900">{ad.headline}</p>
                        <p className="text-[11px] text-[#0A78BE] font-medium mt-1">
                          Nút: {ad.ctaButton}
                        </p>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 align-top text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        ~{formatVND(ad.estimatedDailyBudget)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quy chuẩn đặt tên 3 cấp */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print-break-inside-avoid">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Cấp 1 · Chiến dịch (Campaign)</p>
          <code className="block text-xs font-mono text-slate-900 mt-2 bg-slate-50 px-2.5 py-2 rounded-lg break-all">
            [MOTIUS]_{productSlug}_[TUẦN]_[MỤC TIÊU]
          </code>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Dễ lọc nhanh doanh số và chi phí của riêng dòng{' '}
            <span className="font-medium text-slate-900">
              {inputs.productName || 'sản phẩm này'}
            </span>{' '}
            trong Trình quản lý quảng cáo.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Cấp 2 · Nhóm quảng cáo (Ad Set)</p>
          <code className="block text-xs font-mono text-slate-900 mt-2 bg-slate-50 px-2.5 py-2 rounded-lg break-all">
            [TUẦN]_[LOẠI TỆP]_[TUỔI]_[MÃ CR]
          </code>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Mỗi nhóm tách rõ 1 biến số (Tuần 1 đổi nội dung · Tuần 2 đổi tệp) để đọc số chính xác, không trộn lẫn.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Cấp 3 · Bài quảng cáo (Ad)</p>
          <code className="block text-xs font-mono text-slate-900 mt-2 bg-slate-50 px-2.5 py-2 rounded-lg break-all">
            AD_{productSlug}_[MÃ CR]_[BIẾN THỂ]
          </code>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Từ Tuần 2 ưu tiên dùng lại đúng Post ID bài thắng để giữ trọn like, bình luận và bằng chứng xã hội.
          </p>
        </div>
      </div>
    </div>
  );
}
