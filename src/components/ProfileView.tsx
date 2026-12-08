import { useState } from 'react';
import { Check, Store } from 'lucide-react';
import type { BusinessCategory, BusinessProfile } from '../shared/types';
import { api, formatINR } from '../lib/api';

const CATEGORIES: BusinessCategory[] = [
  'Café & Bakery',
  'Kirana & Daily Needs',
  'Home Kitchen & Tiffin',
  'Boutique & Apparel',
  'Salon & Wellness',
  'Electronics & Mobile Shop',
];

interface ProfileViewProps {
  profile: BusinessProfile;
  onUpdated: (profile: BusinessProfile) => void;
}

export function ProfileView({ profile, onUpdated }: ProfileViewProps) {
  const [form, setForm] = useState({
    name: profile.name,
    category: profile.category,
    city: profile.city,
    neighborhood: profile.neighborhood,
    avg_order_value: String(profile.avg_order_value),
    signature_items: profile.signature_items,
    brand_voice: profile.brand_voice,
    primary_channels: profile.primary_channels,
    goals: profile.goals,
  });

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice('');

    try {
      const updated = await api.updateProfile({
        ...form,
        avg_order_value: Number(form.avg_order_value) || 300,
      });
      onUpdated(updated);
      setSavedNotice('Business profile saved. All AI generators now use this context.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-8">
        <div className="mb-6 border-b border-[#222632] pb-4">
          <h1 className="text-xl font-bold text-zinc-100">Business Profile</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Configure your shop identity once so every caption, campaign, offer, and improvement tip fits your neighborhood and ₹ price point.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="biz-name" className="block text-xs font-medium text-zinc-300">
                Business Name
              </label>
              <input
                id="biz-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500"
                placeholder="e.g. Chai & Crust Bakehouse"
              />
            </div>

            <div>
              <label htmlFor="biz-category" className="block text-xs font-medium text-zinc-300">
                Business Category
              </label>
              <select
                id="biz-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="biz-city" className="block text-xs font-medium text-zinc-300">
                City
              </label>
              <input
                id="biz-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
                placeholder="e.g. Pune, Bengaluru, Jaipur"
              />
            </div>

            <div>
              <label htmlFor="biz-locality" className="block text-xs font-medium text-zinc-300">
                Neighborhood / Market
              </label>
              <input
                id="biz-locality"
                type="text"
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
                placeholder="e.g. Indiranagar 12th Main"
              />
            </div>

            <div>
              <label htmlFor="biz-aov" className="block text-xs font-medium text-zinc-300">
                Average Order Value (₹)
              </label>
              <input
                id="biz-aov"
                type="number"
                min={20}
                max={100000}
                required
                value={form.avg_order_value}
                onChange={(e) => setForm({ ...form, avg_order_value: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 font-mono text-sm text-zinc-100 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="biz-items" className="block text-xs font-medium text-zinc-300">
              Signature Products / Services
            </label>
            <input
              id="biz-items"
              type="text"
              value={form.signature_items}
              onChange={(e) => setForm({ ...form, signature_items: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              placeholder="e.g. Masala Chai, Bun Maska, Cheesecake"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="biz-voice" className="block text-xs font-medium text-zinc-300">
                Brand Voice & Style
              </label>
              <input
                id="biz-voice"
                type="text"
                value={form.brand_voice}
                onChange={(e) => setForm({ ...form, brand_voice: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              />
            </div>

            <div>
              <label htmlFor="biz-channels" className="block text-xs font-medium text-zinc-300">
                Primary Channels
              </label>
              <input
                id="biz-channels"
                type="text"
                value={form.primary_channels}
                onChange={(e) => setForm({ ...form, primary_channels: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="biz-goals" className="block text-xs font-medium text-zinc-300">
              90-Day Marketing Goal
            </label>
            <textarea
              id="biz-goals"
              rows={3}
              value={form.goals}
              onChange={(e) => setForm({ ...form, goals: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#2A2F3D] bg-[#09090B] px-3.5 py-2.5 text-sm text-zinc-100"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </p>
          )}

          {savedNotice && (
            <p aria-live="polite" className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3.5 py-2.5 text-sm text-emerald-300">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              {savedNotice}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {saving ? 'Saving Profile…' : 'Save Business Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Live AI Context Card */}
      <aside className="rounded-xl border border-[#222632] bg-[#12141A] p-6 lg:col-span-4">
        <div className="flex items-center gap-2.5 text-amber-400">
          <Store className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-base font-semibold text-zinc-100">Active Studio Context</h2>
        </div>
        <p className="mt-2 text-xs text-zinc-400">
          Every prompt sent to Gemini automatically includes this storefront snapshot.
        </p>

        <dl className="mt-5 space-y-4 border-t border-[#222632] pt-4 text-sm">
          <div>
            <dt className="text-xs text-zinc-400">Storefront</dt>
            <dd className="mt-0.5 font-medium text-zinc-100">{form.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Location</dt>
            <dd className="mt-0.5 text-zinc-200">
              {form.neighborhood ? `${form.neighborhood}, ` : ''}
              {form.city || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Avg Ticket Size</dt>
            <dd className="mt-0.5 font-mono text-amber-400 tabular-nums">
              {formatINR(Number(form.avg_order_value) || 0)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Signature Menu / Catalog</dt>
            <dd className="mt-0.5 text-zinc-300">{form.signature_items || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Voice</dt>
            <dd className="mt-0.5 text-zinc-300">{form.brand_voice || '—'}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
