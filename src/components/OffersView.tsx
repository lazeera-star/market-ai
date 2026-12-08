import { useState } from 'react';
import { Bookmark, Check, Copy, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { CustomerSegment, GeneratedOfferIdea, Offer, OfferType } from '../shared/types';
import { api } from '../lib/api';

interface OffersViewProps {
  segments: CustomerSegment[];
  offers: Offer[];
  initialSegmentId: number | null;
  onOfferCreated: (offer: Offer) => void;
  onOfferDeleted: (id: number) => void;
}

export function OffersView({
  segments,
  offers,
  initialSegmentId,
  onOfferCreated,
  onOfferDeleted,
}: OffersViewProps) {
  const [segmentId, setSegmentId] = useState<string>(initialSegmentId ? String(initialSegmentId) : '');
  const [goal, setGoal] = useState('Increase average bill size above ₹450 on weekdays');
  const [marginFocus, setMarginFocus] = useState('Keep effective discount under 18% and prefer combos');
  const [generating, setGenerating] = useState(false);
  const [ideas, setIdeas] = useState<GeneratedOfferIdea[]>([]);
  const [savedIndices, setSavedIndices] = useState<number[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Manual offer form state
  const [showManual, setShowManual] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualType, setManualType] = useState<OfferType>('Combo Deal');
  const [manualValue, setManualValue] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [manualValidity, setManualValidity] = useState('Valid Mon–Thu, 4 PM to 7 PM');
  const [manualMargin, setManualMargin] = useState('Protects gross margin via high-margin beverage pairing');

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    setSavedIndices([]);
    try {
      const res = await api.generateOffers({
        segment_id: segmentId ? Number(segmentId) : null,
        goal,
        margin_focus: marginFocus,
      });
      setIdeas(res.offers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate offers.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveIdea(idea: GeneratedOfferIdea, idx: number) {
    const created = await api.createOffer({
      title: idea.title,
      offer_type: idea.offer_type,
      discount_value: idea.discount_value,
      promo_code: idea.promo_code,
      target_segment_id: segmentId ? Number(segmentId) : null,
      validity_note: idea.validity_note,
      margin_note: idea.margin_note,
    });
    onOfferCreated(created);
    setSavedIndices((prev) => [...prev, idx]);
  }

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const created = await api.createOffer({
        title: manualTitle,
        offer_type: manualType,
        discount_value: manualValue,
        promo_code: manualCode,
        target_segment_id: segmentId ? Number(segmentId) : null,
        validity_note: manualValidity,
        margin_note: manualMargin,
      });
      onOfferCreated(created);
      setManualTitle('');
      setManualValue('');
      setManualCode('');
      setShowManual(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create offer.');
    }
  }

  async function handleCopyCode(code: string) {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2000);
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* AI Offer Architect */}
        <section className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-5">
          <h1 className="text-xl font-bold text-zinc-100">Offer & Discount Lab</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Design combos, happy-hour codes, and loyalty rewards that lift order value without eroding margins.
          </p>

          <form onSubmit={handleGenerate} className="mt-5 space-y-4">
            <div>
              <label htmlFor="offer-segment" className="block text-xs font-medium text-zinc-300">
                Target Customer Group
              </label>
              <select
                id="offer-segment"
                value={segmentId}
                onChange={(e) => setSegmentId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2.5 text-sm text-zinc-100"
              >
                <option value="">All Neighborhood Shoppers</option>
                {segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="offer-goal" className="block text-xs font-medium text-zinc-300">
                Offer Objective
              </label>
              <input
                id="offer-goal"
                type="text"
                required
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              />
            </div>

            <div>
              <label htmlFor="offer-margin" className="block text-xs font-medium text-zinc-300">
                Margin Guardrail
              </label>
              <input
                id="offer-margin"
                type="text"
                required
                value={marginFocus}
                onChange={(e) => setMarginFocus(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {generating ? 'Designing Offers…' : 'Recommend Margin-Safe Offers'}
            </button>
          </form>
        </section>

        {/* Generated Offer Ideas */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-100">Recommended Offers</h2>
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2F3D] bg-[#12141A] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#1A1D26] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {showManual ? 'Close Custom Form' : 'Add Custom Offer'}
            </button>
          </div>

          {showManual && (
            <form onSubmit={handleCreateManual} className="rounded-xl border border-[#222632] bg-[#12141A] p-5 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="m-title" className="block text-xs text-zinc-300">Offer Title</label>
                  <input
                    id="m-title"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                    placeholder="e.g. Weekend Pastry Duo"
                  />
                </div>
                <div>
                  <label htmlFor="m-type" className="block text-xs text-zinc-300">Offer Type</label>
                  <select
                    id="m-type"
                    value={manualType}
                    onChange={(e) => setManualType(e.target.value as OfferType)}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                  >
                    <option value="Combo Deal">Combo Deal</option>
                    <option value="Percentage Off">Percentage Off</option>
                    <option value="BOGO">BOGO</option>
                    <option value="Loyalty Reward">Loyalty Reward</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="m-val" className="block text-xs text-zinc-300">Discount / Combo Value</label>
                  <input
                    id="m-val"
                    required
                    value={manualValue}
                    onChange={(e) => setManualValue(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                    placeholder="e.g. ₹249 Combo"
                  />
                </div>
                <div>
                  <label htmlFor="m-code" className="block text-xs text-zinc-300">Promo Code</label>
                  <input
                    id="m-code"
                    required
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100"
                    placeholder="WKND249"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="m-valid" className="block text-xs text-zinc-300">Validity</label>
                  <input
                    id="m-valid"
                    value={manualValidity}
                    onChange={(e) => setManualValidity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="m-margin" className="block text-xs text-zinc-300">Margin Note</label>
                  <input
                    id="m-margin"
                    value={manualMargin}
                    onChange={(e) => setManualMargin(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400">
                  Save Custom Offer
                </button>
              </div>
            </form>
          )}

          {generating && (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-36 animate-pulse rounded-xl border border-[#222632] bg-[#12141A]" />
              ))}
            </div>
          )}

          {!generating && ideas.length === 0 && !showManual && (
            <div className="rounded-xl border border-[#222632] bg-[#12141A] p-8 text-center">
              <p className="text-sm font-medium text-zinc-200">No AI offer batch generated yet</p>
              <p className="mt-1 text-xs text-zinc-400">
                Choose a customer group and margin guardrail to get 3 ready-to-run offer ideas.
              </p>
            </div>
          )}

          {!generating &&
            ideas.map((idea, idx) => {
              const saved = savedIndices.includes(idx);
              return (
                <article key={idx} className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-zinc-400">
                      {idea.offer_type} · Code <span className="font-mono text-amber-400">{idea.promo_code}</span>
                    </p>
                    <button
                      type="button"
                      disabled={saved}
                      onClick={() => handleSaveIdea(idea, idx)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:bg-emerald-500/20 disabled:text-emerald-300 whitespace-nowrap shrink-0"
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      {saved ? 'Saved to Offers' : 'Save Offer'}
                    </button>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-4">
                    <h3 className="text-base font-semibold text-zinc-100">{idea.title}</h3>
                    <span className="font-mono text-sm font-medium text-emerald-400 shrink-0">{idea.discount_value}</span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">{idea.pitch_line}</p>
                  <div className="mt-3 flex flex-col gap-1 border-t border-[#222632] pt-3 text-xs text-zinc-400">
                    <span>Validity: {idea.validity_note}</span>
                    <span>Margin protection: {idea.margin_note}</span>
                  </div>
                </article>
              );
            })}
        </section>
      </div>

      {/* Saved Offers Ledger */}
      <section className="border-t border-[#222632] pt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-100">Active & Saved Offers</h2>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">{offers.length} offers</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <article key={offer.id} className="flex flex-col justify-between rounded-xl border border-[#222632] bg-[#12141A] p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-zinc-400">
                    {offer.offer_type}
                    {offer.target_segment_name ? ` · ${offer.target_segment_name}` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteOffer(offer.id);
                      onOfferDeleted(offer.id);
                    }}
                    aria-label={`Delete offer ${offer.title}`}
                    className="rounded p-1 text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-zinc-100">{offer.title}</h3>
                <p className="mt-1 font-mono text-sm text-amber-400">{offer.discount_value}</p>
                <p className="mt-2 text-xs text-zinc-400">{offer.validity_note}</p>
                <p className="mt-1 text-xs text-zinc-500">{offer.margin_note}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#222632] pt-3">
                <span className="font-mono text-xs font-medium text-zinc-200">{offer.promo_code}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(offer.promo_code)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-amber-400"
                >
                  {copiedCode === offer.promo_code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
