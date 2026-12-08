import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import type { AnalyticsSummary, Campaign, CampaignImprovement } from '../shared/types';
import { api, formatINR, formatNumber } from '../lib/api';
import { CampaignPerformanceChart, ChannelRevenueChart, SegmentMixChart } from './AnalyticsCharts';

interface AnalyticsViewProps {
  summary: AnalyticsSummary;
  campaigns: Campaign[];
  improvements: CampaignImprovement[];
  onImprovementCreated: (imp: CampaignImprovement) => void;
}

export function AnalyticsView({
  summary,
  campaigns,
  improvements,
  onImprovementCreated,
}: AnalyticsViewProps) {
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  async function handleImprove(campaignId: number) {
    setAnalyzingId(campaignId);
    setError('');
    try {
      const imp = await api.improveCampaign(campaignId);
      onImprovementCreated(imp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate improvement.');
    } finally {
      setAnalyzingId(null);
    }
  }

  const { totals } = summary;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#222632] pb-4">
        <h1 className="text-xl font-bold text-zinc-100">Marketing Analytics & Improvement Insights</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Channel ROI, campaign conversion funnel, audience reach, and AI recommendations derived from real results.
        </p>
      </div>

      {/* Top Tabular Metrics Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-4">
          <p className="text-xs text-zinc-400">Total Reach</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100 tabular-nums">
            {formatNumber(totals.total_reach)}
          </p>
        </div>
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-4">
          <p className="text-xs text-zinc-400">Avg Click / Reply Rate</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100 tabular-nums">
            {totals.avg_ctr_pct}%
          </p>
        </div>
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-4">
          <p className="text-xs text-zinc-400">Click-to-Order Rate</p>
          <p className="mt-1 font-mono text-xl font-semibold text-amber-400 tabular-nums">
            {totals.conversion_rate_pct}%
          </p>
        </div>
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-4">
          <p className="text-xs text-zinc-400">Net Revenue</p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-400 tabular-nums">
            {formatINR(totals.total_revenue_inr)}
          </p>
        </div>
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-4">
          <p className="text-xs text-zinc-400">Blended ROI</p>
          <p className="mt-1 font-mono text-xl font-semibold text-amber-400 tabular-nums">
            +{totals.roi_pct}%
          </p>
        </div>
      </section>

      {/* Chart.js Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-6">
          <h2 className="text-sm font-semibold text-zinc-100">Channel Revenue vs Budget (₹)</h2>
          <p className="mb-4 text-xs text-zinc-400">Compare return across WhatsApp, Instagram, and In-Store</p>
          <ChannelRevenueChart data={summary.by_channel} />
        </div>

        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-6">
          <h2 className="text-sm font-semibold text-zinc-100">Campaign Revenue & Redemptions</h2>
          <p className="mb-4 text-xs text-zinc-400">Track which campaigns drive actual orders</p>
          <CampaignPerformanceChart campaigns={summary.campaign_series} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Campaign Performance Ledger */}
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-8">
          <h2 className="text-base font-semibold text-zinc-100">Campaign Performance Ledger</h2>
          <p className="mb-4 text-xs text-zinc-400">Click Analyze to generate an AI improvement plan from a campaign’s live numbers.</p>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#222632] text-zinc-400">
                  <th className="py-2.5 pr-3 font-medium">Campaign</th>
                  <th className="py-2.5 px-2 font-medium">Channel</th>
                  <th className="py-2.5 px-2 text-right font-medium">Reach</th>
                  <th className="py-2.5 px-2 text-right font-medium">Orders</th>
                  <th className="py-2.5 px-2 text-right font-medium">Revenue</th>
                  <th className="py-2.5 px-2 text-right font-medium">ROI</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222632]">
                {campaigns.map((c) => {
                  const roi = c.budget_inr > 0 ? Math.round(((c.revenue_inr - c.budget_inr) / c.budget_inr) * 100) : 0;
                  return (
                    <tr key={c.id} className="hover:bg-[#181B23]">
                      <td className="py-3 pr-3 font-medium text-zinc-100">{c.title}</td>
                      <td className="py-3 px-2 text-zinc-400 whitespace-nowrap">{c.channel}</td>
                      <td className="py-3 px-2 text-right font-mono text-zinc-200 tabular-nums">
                        {formatNumber(c.reach)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-zinc-200 tabular-nums">
                        {formatNumber(c.redemptions)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-emerald-400 tabular-nums">
                        {formatINR(c.revenue_inr)}
                      </td>
                      <td className={`py-3 px-2 text-right font-mono tabular-nums ${roi >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {roi}%
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          disabled={analyzingId === c.id}
                          onClick={() => handleImprove(c.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <TrendingUp className="h-3 w-3" aria-hidden="true" />
                          {analyzingId === c.id ? 'Analyzing…' : 'Analyze'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audience Distribution Chart */}
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-4">
          <h2 className="text-sm font-semibold text-zinc-100">Customer Group Share</h2>
          <p className="mb-4 text-xs text-zinc-400">Contact distribution across segments</p>
          <SegmentMixChart segments={summary.segment_reach} />
        </div>
      </section>

      {/* Persisted Improvement Recommendations */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-zinc-100">Saved AI Improvement Recommendations</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {improvements.map((imp) => {
            const camp = campaigns.find((c) => c.id === imp.campaign_id);
            return (
              <article key={imp.id} className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-zinc-300">
                    {camp ? camp.title : `Campaign #${imp.campaign_id}`}
                  </span>
                  <span
                    className={`font-semibold ${
                      imp.verdict === 'Strong'
                        ? 'text-emerald-400'
                        : imp.verdict === 'Needs Tuning'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {imp.verdict}
                  </span>
                </div>
                <p className="mt-2 text-sm text-zinc-200">{imp.diagnosis}</p>
                <ul className="mt-3 space-y-1 text-xs text-zinc-400 list-disc pl-4">
                  {imp.action_items.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
                {imp.revised_hook && (
                  <p className="mt-3 border-t border-[#222632] pt-3 text-xs italic text-amber-200/90">
                    Revised hook: “{imp.revised_hook}”
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
