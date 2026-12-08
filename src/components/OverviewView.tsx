import { ArrowUpRight, BarChart3, Megaphone, Percent, Sparkles, Users } from 'lucide-react';
import type {
  AnalyticsSummary,
  BusinessProfile,
  Campaign,
  CampaignImprovement,
  CustomerSegment,
} from '../shared/types';
import { formatINR, formatNumber } from '../lib/api';
import { ChannelRevenueChart } from './AnalyticsCharts';

export type WorkspaceTab =
  | 'overview'
  | 'profile'
  | 'promos'
  | 'campaigns'
  | 'segments'
  | 'offers'
  | 'analytics';

interface OverviewViewProps {
  profile: BusinessProfile;
  summary: AnalyticsSummary;
  campaigns: Campaign[];
  segments: CustomerSegment[];
  latestImprovement: CampaignImprovement | null;
  onNavigate: (tab: WorkspaceTab) => void;
}

export function OverviewView({
  profile,
  summary,
  campaigns,
  segments,
  latestImprovement,
  onNavigate,
}: OverviewViewProps) {
  const { totals } = summary;
  const totalAudience = segments.reduce((acc, s) => acc + s.size, 0);

  return (
    <div className="space-y-8">
      {/* Studio Hero Strip */}
      <section className="flex flex-col gap-4 border-b border-[#222632] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-amber-400">
            {profile.category} · {profile.neighborhood}, {profile.city}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            {profile.name}
          </h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            {profile.goals}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('promos')}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Write WhatsApp / IG Promo
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A2F3D] bg-[#12141A] px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-[#1A1D26] whitespace-nowrap shrink-0"
          >
            Edit Profile
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="Key performance metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
          <p className="text-xs font-medium text-zinc-400">Attributed Revenue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-100 tabular-nums">
            {formatINR(totals.total_revenue_inr)}
          </p>
          <p className="mt-1.5 text-xs text-emerald-400 font-mono tabular-nums">
            +{totals.roi_pct}% blended return
          </p>
        </div>

        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
          <p className="text-xs font-medium text-zinc-400">Ad & Promo Spend</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-100 tabular-nums">
            {formatINR(totals.total_budget_inr)}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
            {totals.total_campaigns} tracked campaigns
          </p>
        </div>

        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
          <p className="text-xs font-medium text-zinc-400">Offer Redemptions</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-100 tabular-nums">
            {formatNumber(totals.total_redemptions)}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400 font-mono tabular-nums">
            {totals.conversion_rate_pct}% click-to-order
          </p>
        </div>

        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
          <p className="text-xs font-medium text-zinc-400">Local Audience Reach</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-100 tabular-nums">
            {formatNumber(totalAudience)}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
            {segments.length} active customer groups
          </p>
        </div>
      </section>

      {/* Main Studio Grid: Chart + Latest AI Improvement */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">Channel Revenue vs Spend</h2>
              <p className="text-xs text-zinc-400">WhatsApp, Instagram, and In-Store performance</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              Full Analytics
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <ChannelRevenueChart data={summary.by_channel} />
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-zinc-100">Latest Result Improvement</h2>
              {latestImprovement && (
                <span
                  className={`text-xs font-medium ${
                    latestImprovement.verdict === 'Strong'
                      ? 'text-emerald-400'
                      : latestImprovement.verdict === 'Needs Tuning'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                  }`}
                >
                  {latestImprovement.verdict}
                </span>
              )}
            </div>

            {latestImprovement ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm leading-relaxed text-zinc-300">
                  {latestImprovement.diagnosis}
                </p>
                <div className="border-t border-[#222632] pt-3">
                  <p className="text-xs font-medium text-zinc-400">Recommended Next Action</p>
                  <p className="mt-1 text-sm text-zinc-200">
                    {latestImprovement.action_items[0] || latestImprovement.next_offer_idea}
                  </p>
                </div>
                <div className="border-t border-[#222632] pt-3">
                  <p className="text-xs font-medium text-zinc-400">Next Hinglish Hook</p>
                  <p className="mt-1 text-sm italic text-amber-200/90">
                    “{latestImprovement.revised_hook}”
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-zinc-400">
                Log results on any campaign and click Analyze & Improve to generate tailored next steps.
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#222632] pt-4">
            <span className="text-xs text-zinc-400">
              {campaigns.length} campaigns in ledger
            </span>
            <button
              type="button"
              onClick={() => onNavigate('campaigns')}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              Open Campaign Lab
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Module Shortcuts */}
      <section aria-label="Studio shortcuts" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            tab: 'campaigns' as WorkspaceTab,
            title: 'Campaign Planner',
            desc: 'Generate festival & weekday plans and log results',
            icon: Megaphone,
          },
          {
            tab: 'segments' as WorkspaceTab,
            title: 'Customer Groups',
            desc: `${segments.length} local buyer segments ready to target`,
            icon: Users,
          },
          {
            tab: 'offers' as WorkspaceTab,
            title: 'Offer & Discount Lab',
            desc: 'Craft combos & codes with ₹ margin protection',
            icon: Percent,
          },
          {
            tab: 'analytics' as WorkspaceTab,
            title: 'Analytics & Insights',
            desc: 'Compare channel ROI and AI post-mortems',
            icon: BarChart3,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="group flex flex-col items-start rounded-xl border border-[#222632] bg-[#12141A] p-5 text-left transition-colors hover:border-amber-500/40 hover:bg-[#171A22]"
            >
              <Icon className="h-5 w-5 text-amber-400" aria-hidden="true" />
              <span className="mt-3 text-sm font-semibold text-zinc-100 group-hover:text-amber-300">
                {item.title}
              </span>
              <span className="mt-1 text-xs text-zinc-400">{item.desc}</span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
