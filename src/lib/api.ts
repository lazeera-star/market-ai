import type {
  AnalyticsSummary,
  BusinessProfile,
  Campaign,
  CampaignImprovement,
  ContentLanguage,
  CustomerSegment,
  GeneratedCampaignSuggestion,
  GeneratedCaptionVariation,
  GeneratedOfferIdea,
  Offer,
  PromoPost,
} from '../shared/types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

export const api = {
  getProfile: () => request<BusinessProfile>('/api/profile'),
  updateProfile: (payload: Partial<BusinessProfile>) =>
    request<BusinessProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getSegments: () => request<CustomerSegment[]>('/api/segments'),
  createSegment: (payload: Omit<CustomerSegment, 'id' | 'created_at'>) =>
    request<CustomerSegment>('/api/segments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSegment: (id: number, payload: Partial<CustomerSegment>) =>
    request<CustomerSegment>(`/api/segments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteSegment: (id: number) =>
    request<{ deleted: boolean }>(`/api/segments/${id}`, { method: 'DELETE' }),

  getOffers: () => request<Offer[]>('/api/offers'),
  createOffer: (payload: Omit<Offer, 'id' | 'created_at' | 'target_segment_name'>) =>
    request<Offer>('/api/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteOffer: (id: number) =>
    request<{ deleted: boolean }>(`/api/offers/${id}`, { method: 'DELETE' }),

  getPromos: () => request<PromoPost[]>('/api/promos'),
  createPromo: (payload: Omit<PromoPost, 'id' | 'created_at' | 'segment_name'>) =>
    request<PromoPost>('/api/promos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deletePromo: (id: number) =>
    request<{ deleted: boolean }>(`/api/promos/${id}`, { method: 'DELETE' }),

  getCampaigns: () => request<Campaign[]>('/api/campaigns'),
  createCampaign: (payload: Partial<Campaign>) =>
    request<Campaign>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCampaign: (id: number, payload: Partial<Campaign>) =>
    request<Campaign>(`/api/campaigns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCampaign: (id: number) =>
    request<{ deleted: boolean }>(`/api/campaigns/${id}`, { method: 'DELETE' }),

  getImprovements: () => request<CampaignImprovement[]>('/api/improvements'),
  getAnalyticsSummary: () => request<AnalyticsSummary>('/api/analytics/summary'),

  generateCaptions: (payload: {
    segment_id: number | null;
    channel: string;
    language: ContentLanguage;
    tone: string;
    topic: string;
  }) =>
    request<{ variations: GeneratedCaptionVariation[] }>('/api/ai/captions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateCampaigns: (payload: {
    segment_id: number | null;
    goal: string;
    occasion: string;
    budget_inr: number;
  }) =>
    request<{ suggestions: GeneratedCampaignSuggestion[] }>('/api/ai/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateOffers: (payload: {
    segment_id: number | null;
    goal: string;
    margin_focus: string;
  }) =>
    request<{ offers: GeneratedOfferIdea[] }>('/api/ai/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  improveCampaign: (campaignId: number) =>
    request<CampaignImprovement>('/api/ai/improve-campaign', {
      method: 'POST',
      body: JSON.stringify({ campaign_id: campaignId }),
    }),
};
