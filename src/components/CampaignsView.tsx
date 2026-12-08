import { useState } from 'react';
import { Check, Copy, Edit3, Plus, Sparkles, Trash2, TrendingUp } from 'lucide-react';
import type {
  Campaign,
  CampaignImprovement,
  CampaignStatus,
  CustomerSegment,
  GeneratedCampaignSuggestion,
  MarketingChannel,
  Offer,
} from '../shared/types';
import { api, formatINR, formatNumber } from '../lib/api';

interface CampaignsViewProps {
  campaigns: Campaign[];
  segments: CustomerSegment[];
  offers: Offer[];
  improvements: CampaignImprovement[];
  onCampaignCreated: (c: Campaign) => void;
  onCampaignUpdated: (c: Campaign) => void;
  onCampaignDeleted: (id: number) => void;
  onImprovementCreated: (imp: CampaignImprovement) => void;
}

export function CampaignsView({
  campaigns,
  segments,
  offers,
  improvements,
  onCampaignCreated,
  onCampaignUpdated,
  onCampaignDeleted,
  onImprovementCreated,
}: CampaignsViewProps) {
  const [filter, setFilter] = useState<'All' | CampaignStatus>('All');

  // AI Campaign Suggestions state
  const [occasion, setOccasion] = useState('Weekend & Rainy Evening Footfall Push');
  const [goal, setGoal] = useState('Drive 50+ repeat WhatsApp & walk-in orders');
  const [segmentId, setSegmentId] = useState<string>('');
  const [budgetInr, setBudgetInr] = useState('1500');
  const [generating, setGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState<GeneratedCampaignSuggestion[]>([]);
  const [error, setError] = useState('');

  // Manual new campaign modal
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newChannel, setNewChannel] = useState<MarketingChannel>('WhatsApp');
  const [newObjective, setNewObjective] = useState('');
  const [newBudget, setNewBudget] = useState('1000');
  const [newOfferId, setNewOfferId] = useState('');

  // Result logging drawer state
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [logForm, setLogForm] = useState({
    status: 'Active' as CampaignStatus,
    budget_inr: '0',
    reach: '0',
    clicks: '0',
    redemptions: '0',
    revenue_inr: '0',
  });
  const [savingLog, setSavingLog] = useState(false);

  // Improvement loading state
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [copiedHookId, setCopiedHookId] = useState<number | null>(null);

  const filteredCampaigns = filter === 'All' ? campaigns : campaigns.filter((c) => c.status === filter);

  async function handleGenerateSuggestions(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const res = await api.generateCampaigns({
        segment_id: segmentId ? Number(segmentId) : null,
        goal,
        occasion,
        budget_inr: Number(budgetInr) || 1500,
      });
      setSuggestions(res.suggestions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate campaign ideas.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleLaunchSuggestion(s: GeneratedCampaignSuggestion) {
    const created = await api.createCampaign({
      title: s.title,
      channel: s.channel,
      objective: s.objective,
      status: 'Planned',
      segment_id: segmentId ? Number(segmentId) : null,
      budget_inr: s.suggested_budget_inr,
    });
    onCampaignCreated(created);
  }

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    const created = await api.createCampaign({
      title: newTitle,
      channel: newChannel,
      objective: newObjective,
      status: 'Planned',
      segment_id: segmentId ? Number(segmentId) : null,
      offer_id: newOfferId ? Number(newOfferId) : null,
      budget_inr: Number(newBudget) || 500,
    });
    onCampaignCreated(created);
    setNewTitle('');
    setNewObjective('');
    setShowCreate(false);
  }

  function openLogResults(c: Campaign) {
    setEditingCampaign(c);
    setLogForm({
      status: c.status,
      budget_inr: String(c.budget_inr),
      reach: String(c.reach),
      clicks: String(c.clicks),
      redemptions: String(c.redemptions),
      revenue_inr: String(c.revenue_inr),
    });
  }

  async function handleSaveLog(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCampaign) return;
    setSavingLog(true);
    try {
      const updated = await api.updateCampaign(editingCampaign.id, {
        status: logForm.status,
        budget_inr: Number(logForm.budget_inr) || 0,
        reach: Number(logForm.reach) || 0,
        clicks: Number(logForm.clicks) || 0,
        redemptions: Number(logForm.redemptions) || 0,
        revenue_inr: Number(logForm.revenue_inr) || 0,
      });
      onCampaignUpdated(updated);
      setEditingCampaign(null);
    } finally {
      setSavingLog(false);
    }
  }

  async function handleAnalyzeImprove(campaignId: number) {
    setAnalyzingId(campaignId);
    setError('');
    try {
      const imp = await api.improveCampaign(campaignId);
      onImprovementCreated(imp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze campaign.');
    } finally {
      setAnalyzingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* AI Campaign Suggestions */}
      <section className="rounded-xl border border-[#222632] bg-[#12141A] p-6">
        <div className="flex flex-col gap-3 border-b border-[#222632] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">Campaign Suggestions & Tracker</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Generate festival or weekday campaigns, launch them to your tracker, log real results, and get AI improvement advice.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1A1D26] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showCreate ? 'Close Custom Campaign' : 'Add Custom Campaign'}
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreateManual} className="mt-5 grid grid-cols-1 gap-4 border-b border-[#222632] pb-5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="nc-title" className="block text-xs text-zinc-300">Campaign Title</label>
              <input
                id="nc-title"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                placeholder="e.g. Diwali Mithai Pre-Order"
              />
            </div>
            <div>
              <label htmlFor="nc-channel" className="block text-xs text-zinc-300">Channel</label>
              <select
                id="nc-channel"
                value={newChannel}
                onChange={(e) => setNewChannel(e.target.value as MarketingChannel)}
                className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Instagram">Instagram</option>
                <option value="In-Store & Google">In-Store & Google</option>
              </select>
            </div>
            <div>
              <label htmlFor="nc-obj" className="block text-xs text-zinc-300">Objective</label>
              <input
                id="nc-obj"
                required
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                placeholder="e.g. 40 hamper pre-bookings"
              />
            </div>
            <div>
              <label htmlFor="nc-offer" className="block text-xs text-zinc-300">Linked Offer</label>
              <select
                id="nc-offer"
                value={newOfferId}
                onChange={(e) => setNewOfferId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
              >
                <option value="">None</option>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>{o.title}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="nc-budget" className="block text-xs text-zinc-300">Budget (₹)</label>
                <input
                  id="nc-budget"
                  type="number"
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
                />
              </div>
              <button type="submit" className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 whitespace-nowrap shrink-0">
                Create
              </button>
            </div>
          </form>
        )}

        <form onSubmit={handleGenerateSuggestions} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="camp-occasion" className="block text-xs font-medium text-zinc-300">
              Festival / Season / Theme
            </label>
            <input
              id="camp-occasion"
              required
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2 text-sm text-zinc-100"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="camp-goal" className="block text-xs font-medium text-zinc-300">
              Business Goal
            </label>
            <input
              id="camp-goal"
              required
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2 text-sm text-zinc-100"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="camp-seg" className="block text-xs font-medium text-zinc-300">
              Customer Group
            </label>
            <select
              id="camp-seg"
              value={segmentId}
              onChange={(e) => setSegmentId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
            >
              <option value="">All Buyers</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2 md:col-span-2">
            <div className="w-24 shrink-0">
              <label htmlFor="camp-budget" className="block text-xs font-medium text-zinc-300">
                Budget ₹
              </label>
              <input
                id="camp-budget"
                type="number"
                value={budgetInr}
                onChange={(e) => setBudgetInr(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {generating ? 'Planning…' : 'Suggest'}
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-300">
            {error}
          </p>
        )}

        {suggestions.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {suggestions.map((s, idx) => (
              <article key={idx} className="flex flex-col justify-between rounded-xl border border-[#2A2F3D] bg-[#09090B] p-5">
                <div>
                  <p className="text-xs text-zinc-400">
                    {s.channel} · {s.duration_days} days · {formatINR(s.suggested_budget_inr)}
                  </p>
                  <h3 className="mt-1.5 text-base font-semibold text-zinc-100">{s.title}</h3>
                  <p className="mt-1 text-xs text-amber-300">{s.objective}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-zinc-300 list-disc pl-4">
                    {s.execution_steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
                <div className="mt-4 border-t border-[#222632] pt-3">
                  <p className="text-xs text-zinc-400">{s.expected_outcome}</p>
                  <button
                    type="button"
                    onClick={() => handleLaunchSuggestion(s)}
                    className="mt-3 w-full rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                  >
                    Save to Campaign Tracker
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Tracked Campaigns + Result Improvements */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-zinc-100">Tracked Campaigns & Result Improvements</h2>
          <div className="flex items-center gap-1 rounded-lg border border-[#222632] bg-[#12141A] p-1">
            {(['All', 'Planned', 'Active', 'Completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredCampaigns.map((c) => {
            const roi = c.budget_inr > 0 ? Math.round(((c.revenue_inr - c.budget_inr) / c.budget_inr) * 100) : 0;
            const ctr = c.reach > 0 ? ((c.clicks / c.reach) * 100).toFixed(1) : '0.0';
            const latestImp = improvements.find((imp) => imp.campaign_id === c.id);
            const isAnalyzing = analyzingId === c.id;

            return (
              <article key={c.id} className="rounded-xl border border-[#222632] bg-[#12141A] p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-xs text-zinc-400">
                      {c.channel} ·{' '}
                      <span
                        className={
                          c.status === 'Active'
                            ? 'text-emerald-400 font-medium'
                            : c.status === 'Completed'
                              ? 'text-amber-400 font-medium'
                              : 'text-zinc-300'
                        }
                      >
                        {c.status}
                      </span>
                      {c.segment_name ? ` · ${c.segment_name}` : ''}
                      {c.offer_title ? ` · ${c.offer_title}` : ''}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-zinc-100">{c.title}</h3>
                    <p className="mt-1 text-sm text-zinc-400">{c.objective}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openLogResults(c)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1A1D26] whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Log Results
                    </button>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => handleAnalyzeImprove(c.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      {isAnalyzing ? 'Analyzing…' : 'Analyze & Improve'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.title}`}
                      onClick={async () => {
                        await api.deleteCampaign(c.id);
                        onCampaignDeleted(c.id);
                      }}
                      className="rounded-lg border border-[#2A2F3D] p-2 text-zinc-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Metrics Row */}
                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#222632] pt-4 sm:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <p className="text-xs text-zinc-400">Spend</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                      {formatINR(c.budget_inr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Reach</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                      {formatNumber(c.reach)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Clicks / Replies</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                      {formatNumber(c.clicks)} <span className="text-xs text-zinc-400">({ctr}%)</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Redemptions</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                      {formatNumber(c.redemptions)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Revenue</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                      {formatINR(c.revenue_inr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">ROI</p>
                    <p className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${roi >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {roi}%
                    </p>
                  </div>
                </div>

                {/* Result-Based Improvement Section */}
                {latestImp && (
                  <div className="mt-5 border-t border-[#222632] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-200">
                        AI Improvement Plan ·{' '}
                        <span
                          className={
                            latestImp.verdict === 'Strong'
                              ? 'text-emerald-400'
                              : latestImp.verdict === 'Needs Tuning'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                          }
                        >
                          {latestImp.verdict}
                        </span>
                      </p>
                      {latestImp.revised_hook && (
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(latestImp.revised_hook);
                            setCopiedHookId(c.id);
                            setTimeout(() => setCopiedHookId(null), 2000);
                          }}
                          className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-amber-400"
                        >
                          {copiedHookId === c.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedHookId === c.id ? 'Hook Copied' : 'Copy Revised Hook'}
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-zinc-300">{latestImp.diagnosis}</p>
                    <ul className="mt-2.5 space-y-1 text-xs text-zinc-400 list-disc pl-4">
                      {latestImp.action_items.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                    {latestImp.next_offer_idea && (
                      <p className="mt-2.5 text-xs text-amber-300">
                        Next offer test: {latestImp.next_offer_idea}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Log Results Dialog */}
      {editingCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-results-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#2A2F3D] bg-[#12141A] p-6">
            <h2 id="log-results-title" className="text-lg font-bold text-zinc-100">
              Log Results: {editingCampaign.title}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Enter actual reach, replies/clicks, redemptions, and ₹ revenue to update analytics and AI advice.
            </p>

            <form onSubmit={handleSaveLog} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="log-status" className="block text-xs text-zinc-300">Status</label>
                  <select
                    id="log-status"
                    value={logForm.status}
                    onChange={(e) => setLogForm({ ...logForm, status: e.target.value as CampaignStatus })}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                  >
                    <option value="Planned">Planned</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="log-budget" className="block text-xs text-zinc-300">Budget Spent (₹)</label>
                  <input
                    id="log-budget"
                    type="number"
                    min={0}
                    value={logForm.budget_inr}
                    onChange={(e) => setLogForm({ ...logForm, budget_inr: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="log-reach" className="block text-xs text-zinc-300">Total Reach / Views</label>
                  <input
                    id="log-reach"
                    type="number"
                    min={0}
                    value={logForm.reach}
                    onChange={(e) => setLogForm({ ...logForm, reach: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="log-clicks" className="block text-xs text-zinc-300">Clicks / WhatsApp Replies</label>
                  <input
                    id="log-clicks"
                    type="number"
                    min={0}
                    value={logForm.clicks}
                    onChange={(e) => setLogForm({ ...logForm, clicks: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="log-redemptions" className="block text-xs text-zinc-300">Offer Redemptions / Orders</label>
                  <input
                    id="log-redemptions"
                    type="number"
                    min={0}
                    value={logForm.redemptions}
                    onChange={(e) => setLogForm({ ...logForm, redemptions: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="log-revenue" className="block text-xs text-zinc-300">Revenue Generated (₹)</label>
                  <input
                    id="log-revenue"
                    type="number"
                    min={0}
                    value={logForm.revenue_inr}
                    onChange={(e) => setLogForm({ ...logForm, revenue_inr: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCampaign(null)}
                  className="rounded-lg border border-[#2A2F3D] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-[#1A1D26]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLog}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
                >
                  {savingLog ? 'Saving…' : 'Save Metrics'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
