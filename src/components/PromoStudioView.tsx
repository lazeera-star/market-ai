import { useState } from 'react';
import { Bookmark, Check, Copy, Sparkles, Trash2 } from 'lucide-react';
import type {
  ContentLanguage,
  CustomerSegment,
  GeneratedCaptionVariation,
  PromoPost,
} from '../shared/types';
import { api } from '../lib/api';

interface PromoStudioViewProps {
  segments: CustomerSegment[];
  savedPromos: PromoPost[];
  initialSegmentId: number | null;
  onPromoCreated: (promo: PromoPost) => void;
  onPromoDeleted: (id: number) => void;
}

const TOPIC_PRESETS = [
  'Monsoon 4 PM Chai & Snack Combo',
  'Weekend Fresh Batch Pre-Order on WhatsApp',
  'Festive Gift Hamper Early Bird Offer',
  'College Squad Evening Happy Hour',
];

export function PromoStudioView({
  segments,
  savedPromos,
  initialSegmentId,
  onPromoCreated,
  onPromoDeleted,
}: PromoStudioViewProps) {
  const [channel, setChannel] = useState('WhatsApp Broadcast');
  const [language, setLanguage] = useState<ContentLanguage>('Hinglish');
  const [tone, setTone] = useState('Warm & Conversational');
  const [segmentId, setSegmentId] = useState<string>(initialSegmentId ? String(initialSegmentId) : '');
  const [topic, setTopic] = useState('Evening chai & fresh snack combo for neighborhood walk-ins');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [variations, setVariations] = useState<GeneratedCaptionVariation[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedIndices, setSavedIndices] = useState<number[]>([]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    setSavedIndices([]);

    try {
      const res = await api.generateCaptions({
        segment_id: segmentId ? Number(segmentId) : null,
        channel,
        language,
        tone,
        topic,
      });
      setVariations(res.variations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate promo copy.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  }

  async function handleSaveVariation(v: GeneratedCaptionVariation, idx: number) {
    try {
      const created = await api.createPromo({
        channel,
        language,
        tone,
        headline: v.headline,
        caption: v.caption,
        cta: v.cta,
        hashtags: v.hashtags,
        segment_id: segmentId ? Number(segmentId) : null,
      });
      onPromoCreated(created);
      setSavedIndices((prev) => [...prev, idx]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save promo.');
    }
  }

  async function handleDeleteSaved(id: number) {
    await api.deletePromo(id);
    onPromoDeleted(id);
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Generator Controls */}
        <section className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-5">
          <h1 className="text-xl font-bold text-zinc-100">Social Captions & WhatsApp Promos</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Create natural English or Hinglish broadcasts for WhatsApp and Instagram tailored to your local customers.
          </p>

          <form onSubmit={handleGenerate} className="mt-5 space-y-4">
            <div>
              <label htmlFor="promo-channel" className="block text-xs font-medium text-zinc-300">
                Channel Format
              </label>
              <select
                id="promo-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              >
                <option value="WhatsApp Broadcast">WhatsApp Broadcast</option>
                <option value="Instagram Post">Instagram Post</option>
                <option value="Instagram Reel">Instagram Reel / Story</option>
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-300">Language Mix</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#09090B] p-1 border border-[#222632]">
                {(['Hinglish', 'English', 'Bilingual Mix'] as ContentLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      language === lang
                        ? 'bg-amber-500 text-zinc-950 font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="promo-tone" className="block text-xs font-medium text-zinc-300">
                  Tone
                </label>
                <select
                  id="promo-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2.5 text-sm text-zinc-100"
                >
                  <option value="Warm & Conversational">Warm & Conversational</option>
                  <option value="Witty & Relatable">Witty & Relatable</option>
                  <option value="Festive & Urgent">Festive & Urgent</option>
                  <option value="Crisp & Premium">Crisp & Premium</option>
                </select>
              </div>

              <div>
                <label htmlFor="promo-segment" className="block text-xs font-medium text-zinc-300">
                  Customer Group
                </label>
                <select
                  id="promo-segment"
                  value={segmentId}
                  onChange={(e) => setSegmentId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2.5 text-sm text-zinc-100"
                >
                  <option value="">All Neighborhood Shoppers</option>
                  {segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="promo-topic" className="block text-xs font-medium text-zinc-300">
                What are you promoting?
              </label>
              <textarea
                id="promo-topic"
                rows={3}
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
                placeholder="Describe the item, discount, or timing..."
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {TOPIC_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTopic(preset)}
                    className="text-left text-xs text-zinc-400 underline decoration-zinc-700 underline-offset-4 hover:text-amber-400"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {generating ? 'Generating 3 Variations…' : 'Generate Promo Copy'}
            </button>
          </form>
        </section>

        {/* Generated Variations */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-100">Generated Variations</h2>
            <span className="text-xs text-zinc-400">
              {channel} · {language}
            </span>
          </div>

          {generating && (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-44 animate-pulse rounded-xl border border-[#222632] bg-[#12141A]" />
              ))}
            </div>
          )}

          {!generating && variations.length === 0 && (
            <div className="rounded-xl border border-[#222632] bg-[#12141A] p-8 text-center">
              <p className="text-sm font-medium text-zinc-200">Ready to write your next broadcast</p>
              <p className="mt-1 text-xs text-zinc-400">
                Pick WhatsApp or Instagram, select Hinglish or English, and generate 3 copy-ready variations.
              </p>
            </div>
          )}

          {!generating &&
            variations.map((v, idx) => {
              const formattedFull = `${v.headline}\n\n${v.caption}\n\n${v.cta}\n${v.hashtags}`;
              const isCopied = copiedKey === `var-${idx}`;
              const isSaved = savedIndices.includes(idx);

              return (
                <article key={idx} className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                    <span>
                      {v.angle} · Best at {v.best_post_time}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(formattedFull, `var-${idx}`)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F3D] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#1A1D26] whitespace-nowrap shrink-0"
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        {isCopied ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        disabled={isSaved}
                        onClick={() => handleSaveVariation(v, idx)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:bg-emerald-500/20 disabled:text-emerald-300 whitespace-nowrap shrink-0"
                      >
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        {isSaved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-zinc-100">{v.headline}</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-300">{v.caption}</p>
                  <p className="mt-3 text-xs font-medium text-amber-300">{v.cta}</p>
                  <p className="mt-1.5 text-xs text-zinc-400">{v.hashtags}</p>
                </article>
              );
            })}
        </section>
      </div>

      {/* Saved Promo Library */}
      <section className="border-t border-[#222632] pt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-100">Saved Promo Library</h2>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">{savedPromos.length} saved</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {savedPromos.map((p) => {
            const fullText = `${p.headline}\n\n${p.caption}\n\n${p.cta}\n${p.hashtags}`;
            const isCopied = copiedKey === `saved-${p.id}`;
            return (
              <article key={p.id} className="rounded-xl border border-[#222632] bg-[#12141A] p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-zinc-400">
                    {p.channel} · {p.language}
                    {p.segment_name ? ` · ${p.segment_name}` : ''}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(fullText, `saved-${p.id}`)}
                      aria-label={`Copy ${p.headline}`}
                      className="rounded-md border border-[#2A2F3D] p-1.5 text-zinc-300 hover:bg-[#1A1D26]"
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(p.id)}
                      aria-label={`Delete ${p.headline}`}
                      className="rounded-md border border-[#2A2F3D] p-1.5 text-zinc-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-zinc-100">{p.headline}</h3>
                <p className="mt-1.5 text-sm text-zinc-300">{p.caption}</p>
                <p className="mt-2 text-xs text-amber-300">{p.cta}</p>
                <p className="mt-1 text-xs text-zinc-500">{p.hashtags}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
