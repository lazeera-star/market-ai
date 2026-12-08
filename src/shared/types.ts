export type BusinessCategory =
  | 'Café & Bakery'
  | 'Kirana & Daily Needs'
  | 'Home Kitchen & Tiffin'
  | 'Boutique & Apparel'
  | 'Salon & Wellness'
  | 'Electronics & Mobile Shop';

export type MarketingChannel = 'WhatsApp' | 'Instagram' | 'In-Store & Google';
export type ContentLanguage = 'English' | 'Hinglish' | 'Bilingual Mix';
export type CampaignStatus = 'Planned' | 'Active' | 'Completed';
export type OfferType = 'Percentage Off' | 'Combo Deal' | 'BOGO' | 'Loyalty Reward';
export type PerformanceVerdict = 'Strong' | 'Needs Tuning' | 'Underperforming';

export interface BusinessProfile {
  id: number;
  name: string;
  category: string;
  city: string;
  neighborhood: string;
  avg_order_value: number;
  signature_items: string;
  brand_voice: string;
  primary_channels: string;
  goals: string;
  updated_at: string;
}

export interface CustomerSegment {
  id: number;
  name: string;
  description: string;
  size: number;
  avg_spend: number;
  preferred_channel: MarketingChannel;
  visit_frequency: string;
  created_at: string;
}

export interface Offer {
  id: number;
  title: string;
  offer_type: OfferType;
  discount_value: string;
  promo_code: string;
  target_segment_id: number | null;
  target_segment_name?: string | null;
  validity_note: string;
  margin_note: string;
  created_at: string;
}

export interface PromoPost {
  id: number;
  channel: string;
  language: ContentLanguage;
  tone: string;
  headline: string;
  caption: string;
  cta: string;
  hashtags: string;
  segment_id: number | null;
  segment_name?: string | null;
  created_at: string;
}

export interface Campaign {
  id: number;
  title: string;
  channel: MarketingChannel;
  objective: string;
  status: CampaignStatus;
  segment_id: number | null;
  segment_name?: string | null;
  offer_id: number | null;
  offer_title?: string | null;
  budget_inr: number;
  reach: number;
  clicks: number;
  redemptions: number;
  revenue_inr: number;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface CampaignImprovement {
  id: number;
  campaign_id: number;
  verdict: PerformanceVerdict;
  diagnosis: string;
  action_items: string[];
  revised_hook: string;
  next_offer_idea: string;
  created_at: string;
}

export interface GeneratedCaptionVariation {
  angle: string;
  headline: string;
  caption: string;
  cta: string;
  hashtags: string;
  best_post_time: string;
}

export interface GeneratedCampaignSuggestion {
  title: string;
  channel: MarketingChannel;
  objective: string;
  suggested_budget_inr: number;
  duration_days: number;
  execution_steps: string[];
  expected_outcome: string;
}

export interface GeneratedOfferIdea {
  title: string;
  offer_type: OfferType;
  discount_value: string;
  promo_code: string;
  validity_note: string;
  margin_note: string;
  pitch_line: string;
}

export interface AnalyticsSummary {
  totals: {
    total_campaigns: number;
    active_campaigns: number;
    total_budget_inr: number;
    total_revenue_inr: number;
    total_reach: number;
    total_clicks: number;
    total_redemptions: number;
    avg_ctr_pct: number;
    conversion_rate_pct: number;
    roi_pct: number;
  };
  by_channel: Array<{
    channel: string;
    campaigns: number;
    budget_inr: number;
    revenue_inr: number;
    reach: number;
    clicks: number;
    redemptions: number;
  }>;
  campaign_series: Array<{
    id: number;
    title: string;
    channel: string;
    status: string;
    budget_inr: number;
    revenue_inr: number;
    reach: number;
    redemptions: number;
    roi_pct: number;
  }>;
  segment_reach: Array<{
    name: string;
    size: number;
    avg_spend: number;
    preferred_channel: string;
  }>;
}
