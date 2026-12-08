import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquareText,
  Percent,
  Store,
  Users,
  X,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  BusinessProfile,
  Campaign,
  CampaignImprovement,
  CustomerSegment,
  Offer,
  PromoPost,
} from './shared/types';
import { api } from './lib/api';
import { OverviewView, type WorkspaceTab } from './components/OverviewView';
import { ProfileView } from './components/ProfileView';
import { PromoStudioView } from './components/PromoStudioView';
import { SegmentsView } from './components/SegmentsView';
import { OffersView } from './components/OffersView';
import { CampaignsView } from './components/CampaignsView';
import { AnalyticsView } from './components/AnalyticsView';

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Business Profile', icon: Store },
  { id: 'promos', label: 'Promo & Captions', icon: MessageSquareText },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'segments', label: 'Customer Groups', icon: Users },
  { id: 'offers', label: 'Offers & Deals', icon: Percent },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [segments, setSegments] = useState<CustomerSegment[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [promos, setPromos] = useState<PromoPost[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [improvements, setImprovements] = useState<CampaignImprovement[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);

  const [preselectedSegmentId, setPreselectedSegmentId] = useState<number | null>(null);

  const refreshAnalytics = useCallback(async () => {
    const data = await api.getAnalyticsSummary();
    setSummary(data);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [prof, segs, offs, prms, camps, imps, sum] = await Promise.all([
        api.getProfile(),
        api.getSegments(),
        api.getOffers(),
        api.getPromos(),
        api.getCampaigns(),
        api.getImprovements(),
        api.getAnalyticsSummary(),
      ]);
      setProfile(prof);
      setSegments(segs);
      setOffers(offs);
      setPromos(prms);
      setCampaigns(camps);
      setImprovements(imps);
      setSummary(sum);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load MarketMate AI workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  function handleNavigate(tab: WorkspaceTab) {
    setActiveTab(tab);
    setMobileNavOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar (240px) */}
        <aside
          aria-label="Workspace navigation"
          className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#222632] bg-[#0D0F14] lg:flex"
        >
          <div className="p-5">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('overview');
              }}
              className="block font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap"
            >
              MarketMate AI
            </a>

            <nav className="mt-8 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#181C26] text-amber-400'
                        : 'text-zinc-400 hover:bg-[#141720] hover:text-zinc-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {profile && (
            <div className="border-t border-[#222632] p-5 text-xs text-zinc-400">
              <p className="truncate font-medium text-zinc-200">{profile.name}</p>
              <p className="mt-0.5 truncate">{profile.city}</p>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-64 flex-col justify-between border-r border-[#222632] bg-[#0D0F14] p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-zinc-100">MarketMate AI</span>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="mt-6 space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                          active
                            ? 'bg-[#181C26] text-amber-400'
                            : 'text-zinc-400 hover:bg-[#141720] hover:text-zinc-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar Contract: Breadcrumb Left — Single Action Right */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-[#222632] bg-[#09090B]/95 px-6 py-3.5 backdrop-blur-sm">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg border border-[#222632] p-2 text-zinc-300 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
                <span className="font-medium text-zinc-400 whitespace-nowrap shrink-0">Studio</span>
                <span className="text-zinc-600" aria-hidden="true">/</span>
                <span className="truncate font-semibold text-zinc-100">{activeNav.label}</span>
              </nav>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('campaigns')}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              Plan Campaign
            </button>
          </header>

          {/* Main Workspace Viewport */}
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-8">
            {loading && (
              <div className="space-y-4">
                <div className="h-24 animate-pulse rounded-xl border border-[#222632] bg-[#12141A]" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-28 animate-pulse rounded-xl border border-[#222632] bg-[#12141A]" />
                  ))}
                </div>
              </div>
            )}

            {!loading && loadError && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-6">
                <p className="text-sm font-medium text-rose-300">{loadError}</p>
                <button
                  type="button"
                  onClick={loadWorkspace}
                  className="mt-3 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                >
                  Retry Connection
                </button>
              </div>
            )}

            {!loading && !loadError && profile && summary && (
              <>
                {activeTab === 'overview' && (
                  <OverviewView
                    profile={profile}
                    summary={summary}
                    campaigns={campaigns}
                    segments={segments}
                    latestImprovement={improvements[0] ?? null}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeTab === 'profile' && (
                  <ProfileView profile={profile} onUpdated={(updated) => setProfile(updated)} />
                )}

                {activeTab === 'promos' && (
                  <PromoStudioView
                    segments={segments}
                    savedPromos={promos}
                    initialSegmentId={preselectedSegmentId}
                    onPromoCreated={(created) => setPromos((prev) => [created, ...prev])}
                    onPromoDeleted={(id) => setPromos((prev) => prev.filter((p) => p.id !== id))}
                  />
                )}

                {activeTab === 'segments' && (
                  <SegmentsView
                    segments={segments}
                    onSegmentAdded={(seg) => {
                      setSegments((prev) => [seg, ...prev]);
                      refreshAnalytics();
                    }}
                    onSegmentDeleted={(id) => {
                      setSegments((prev) => prev.filter((s) => s.id !== id));
                      refreshAnalytics();
                    }}
                    onWritePromoForSegment={(id) => {
                      setPreselectedSegmentId(id);
                      handleNavigate('promos');
                    }}
                    onCraftOfferForSegment={(id) => {
                      setPreselectedSegmentId(id);
                      handleNavigate('offers');
                    }}
                  />
                )}

                {activeTab === 'offers' && (
                  <OffersView
                    segments={segments}
                    offers={offers}
                    initialSegmentId={preselectedSegmentId}
                    onOfferCreated={(created) => setOffers((prev) => [created, ...prev])}
                    onOfferDeleted={(id) => setOffers((prev) => prev.filter((o) => o.id !== id))}
                  />
                )}

                {activeTab === 'campaigns' && (
                  <CampaignsView
                    campaigns={campaigns}
                    segments={segments}
                    offers={offers}
                    improvements={improvements}
                    onCampaignCreated={(created) => {
                      setCampaigns((prev) => [created, ...prev]);
                      refreshAnalytics();
                    }}
                    onCampaignUpdated={(updated) => {
                      setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                      refreshAnalytics();
                    }}
                    onCampaignDeleted={(id) => {
                      setCampaigns((prev) => prev.filter((c) => c.id !== id));
                      refreshAnalytics();
                    }}
                    onImprovementCreated={(imp) => setImprovements((prev) => [imp, ...prev])}
                  />
                )}

                {activeTab === 'analytics' && (
                  <AnalyticsView
                    summary={summary}
                    campaigns={campaigns}
                    improvements={improvements}
                    onImprovementCreated={(imp) => setImprovements((prev) => [imp, ...prev])}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
