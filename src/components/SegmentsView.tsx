import { useState } from 'react';
import { Percent, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import type { CustomerSegment, MarketingChannel } from '../shared/types';
import { api, formatINR, formatNumber } from '../lib/api';

interface SegmentsViewProps {
  segments: CustomerSegment[];
  onSegmentAdded: (segment: CustomerSegment) => void;
  onSegmentDeleted: (id: number) => void;
  onWritePromoForSegment: (segmentId: number) => void;
  onCraftOfferForSegment: (segmentId: number) => void;
}

export function SegmentsView({
  segments,
  onSegmentAdded,
  onSegmentDeleted,
  onWritePromoForSegment,
  onCraftOfferForSegment,
}: SegmentsViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [size, setSize] = useState('250');
  const [avgSpend, setAvgSpend] = useState('450');
  const [preferredChannel, setPreferredChannel] = useState<MarketingChannel>('WhatsApp');
  const [visitFrequency, setVisitFrequency] = useState('Weekly');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const created = await api.createSegment({
        name,
        description,
        size: Number(size) || 100,
        avg_spend: Number(avgSpend) || 300,
        preferred_channel: preferredChannel,
        visit_frequency: visitFrequency,
      });
      onSegmentAdded(created);
      setName('');
      setDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add customer group.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    await api.deleteSegment(id);
    onSegmentDeleted(id);
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Segments List */}
      <section className="space-y-4 lg:col-span-8">
        <div className="flex items-center justify-between border-b border-[#222632] pb-4">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">Customer Groups</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Organize neighborhood buyers by visit habit and spend so promos and offers hit the right audience.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {segments.length} groups
          </span>
        </div>

        {segments.length === 0 ? (
          <div className="rounded-xl border border-[#222632] bg-[#12141A] p-8 text-center">
            <Users className="mx-auto h-6 w-6 text-zinc-500" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-zinc-200">No customer groups yet</p>
            <p className="mt-1 text-xs text-zinc-400">Add your first audience segment on the right.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {segments.map((seg) => (
              <article
                key={seg.id}
                className="flex flex-col justify-between rounded-xl border border-[#222632] bg-[#12141A] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-zinc-400">
                      {seg.preferred_channel} · {seg.visit_frequency}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDelete(seg.id)}
                      aria-label={`Delete ${seg.name}`}
                      className="rounded-md p-1 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-zinc-100">{seg.name}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{seg.description}</p>
                </div>

                <div className="mt-5 space-y-4 border-t border-[#222632] pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">
                      Audience <strong className="font-mono text-zinc-100 tabular-nums">{formatNumber(seg.size)}</strong>
                    </span>
                    <span className="text-zinc-400">
                      Avg Spend <strong className="font-mono text-amber-400 tabular-nums">{formatINR(seg.avg_spend)}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onWritePromoForSegment(seg.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Write Promo
                    </button>
                    <button
                      type="button"
                      onClick={() => onCraftOfferForSegment(seg.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1A1D26] whitespace-nowrap shrink-0"
                    >
                      <Percent className="h-3.5 w-3.5" aria-hidden="true" />
                      Craft Offer
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Add Segment Form */}
      <aside className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-4 h-fit">
        <h2 className="text-base font-semibold text-zinc-100">Add Customer Group</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Define a local buyer segment to target in WhatsApp broadcasts and offers.
        </p>

        <form onSubmit={handleCreate} className="mt-4 space-y-4">
          <div>
            <label htmlFor="seg-name" className="block text-xs font-medium text-zinc-300">
              Group Name
            </label>
            <input
              id="seg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
              placeholder="e.g. Evening Gym & Walk Crowd"
            />
          </div>

          <div>
            <label htmlFor="seg-desc" className="block text-xs font-medium text-zinc-300">
              Behavior & Preferences
            </label>
            <textarea
              id="seg-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
              placeholder="What do they buy and when do they visit?"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="seg-size" className="block text-xs font-medium text-zinc-300">
                Est. Contacts
              </label>
              <input
                id="seg-size"
                type="number"
                min={1}
                required
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="seg-spend" className="block text-xs font-medium text-zinc-300">
                Avg Spend (₹)
              </label>
              <input
                id="seg-spend"
                type="number"
                min={10}
                required
                value={avgSpend}
                onChange={(e) => setAvgSpend(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="seg-channel" className="block text-xs font-medium text-zinc-300">
                Best Channel
              </label>
              <select
                id="seg-channel"
                value={preferredChannel}
                onChange={(e) => setPreferredChannel(e.target.value as MarketingChannel)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Instagram">Instagram</option>
                <option value="In-Store & Google">In-Store & Google</option>
              </select>
            </div>

            <div>
              <label htmlFor="seg-freq" className="block text-xs font-medium text-zinc-300">
                Visit Habit
              </label>
              <input
                id="seg-freq"
                type="text"
                value={visitFrequency}
                onChange={(e) => setVisitFrequency(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Adding Group…' : 'Add Customer Group'}
          </button>
        </form>
      </aside>
    </div>
  );
}
