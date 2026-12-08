import { GoogleGenAI, Type } from '@google/genai';
import type {
  BusinessProfile,
  Campaign,
  ContentLanguage,
  CustomerSegment,
  GeneratedCampaignSuggestion,
  GeneratedCaptionVariation,
  GeneratedOfferIdea,
  PerformanceVerdict,
} from '../src/shared/types.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

export class GeminiServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
  }
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      503
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(err: unknown): never {
  if (err instanceof GeminiServiceError) {
    throw err;
  }
  const message = err instanceof Error ? err.message : 'Gemini request failed';
  if (message.includes('API_KEY_INVALID') || message.includes('403') || message.includes('PERMISSION_DENIED')) {
    throw new GeminiServiceError(
      'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    throw new GeminiServiceError(
      'Gemini API rate limit reached. Please wait a moment and try again.',
      429
    );
  }
  throw new GeminiServiceError(`AI generation failed: ${message}`, 502);
}

export async function generateCaptionsWithAI(params: {
  profile: BusinessProfile;
  segment: CustomerSegment | null;
  channel: string;
  language: ContentLanguage;
  tone: string;
  topic: string;
}): Promise<GeneratedCaptionVariation[]> {
  try {
    const ai = getClient();
    const { profile, segment, channel, language, tone, topic } = params;

    const segmentContext = segment
      ? `Target customer group: ${segment.name} (${segment.description}, avg spend ₹${segment.avg_spend}, prefers ${segment.preferred_channel}).`
      : 'Target customer group: General local neighborhood shoppers.';

    const languageRule =
      language === 'Hinglish'
        ? 'Write natural, everyday urban Indian Hinglish (Latin script Hindi + English, e.g., "Aaj shaam kuch fresh try karein?") without sounding forced or cringe.'
        : language === 'Bilingual Mix'
          ? 'Blend crisp English with memorable Hinglish punchlines relatable to Indian WhatsApp and Instagram users.'
          : 'Write crisp, warm Indian English tailored to local shoppers.';

    const prompt = `
You are an expert small-business marketing copywriter in India.
Business: ${profile.name} (${profile.category}) in ${profile.neighborhood}, ${profile.city}.
Signature items: ${profile.signature_items}.
Brand voice: ${profile.brand_voice}.
Average order value: ₹${profile.avg_order_value}.
${segmentContext}

Task: Create 3 distinct, ready-to-send promotional content variations for ${channel}.
Topic / occasion: ${topic}.
Tone: ${tone}.
Language requirement: ${languageRule}

Keep copy practical, grounded in ₹ pricing if relevant, free of generic corporate jargon, and formatted cleanly for ${channel}.
    `.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              angle: { type: Type.STRING, description: 'Short label for this variation angle, e.g. Urgency, Storytelling, Value Combo' },
              headline: { type: Type.STRING, description: 'Scroll-stopping opening hook or WhatsApp first line' },
              caption: { type: Type.STRING, description: 'Main promo message body ready to copy and send' },
              cta: { type: Type.STRING, description: 'Clear call to action (reply keyword, walk-in, link in bio)' },
              hashtags: { type: Type.STRING, description: '3 to 5 hyper-local hashtags or short WhatsApp sign-off tags' },
              best_post_time: { type: Type.STRING, description: 'Best IST time window to post or broadcast' },
            },
            required: ['angle', 'headline', 'caption', 'cta', 'hashtags', 'best_post_time'],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as GeneratedCaptionVariation[];
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch (err) {
    mapGeminiError(err);
  }
}

export async function generateCampaignSuggestionsWithAI(params: {
  profile: BusinessProfile;
  segment: CustomerSegment | null;
  goal: string;
  occasion: string;
  budgetInr: number;
}): Promise<GeneratedCampaignSuggestion[]> {
  try {
    const ai = getClient();
    const { profile, segment, goal, occasion, budgetInr } = params;

    const prompt = `
You are a practical local marketing strategist for Indian micro and small businesses.
Business: ${profile.name} (${profile.category}) in ${profile.neighborhood}, ${profile.city}.
Signature items: ${profile.signature_items}.
Average order value: ₹${profile.avg_order_value}.
Business goals: ${profile.goals}.
${segment ? `Focus customer group: ${segment.name} (Size: ${segment.size}, Avg Spend: ₹${segment.avg_spend}, Preferred Channel: ${segment.preferred_channel}).` : 'Focus customer group: All local customers.'}

Request: Propose 3 realistic marketing campaigns for the occasion/theme "${occasion}" aiming to "${goal}" with a budget around ₹${budgetInr}.
Each campaign channel MUST be strictly one of: "WhatsApp", "Instagram", or "In-Store & Google".
Include 3 concrete, low-effort execution steps a small shop owner can execute themselves.
    `.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              channel: { type: Type.STRING, description: 'Strictly one of: WhatsApp, Instagram, In-Store & Google' },
              objective: { type: Type.STRING },
              suggested_budget_inr: { type: Type.INTEGER },
              duration_days: { type: Type.INTEGER },
              execution_steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              expected_outcome: { type: Type.STRING },
            },
            required: [
              'title',
              'channel',
              'objective',
              'suggested_budget_inr',
              'duration_days',
              'execution_steps',
              'expected_outcome',
            ],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as GeneratedCampaignSuggestion[];
    return Array.isArray(parsed)
      ? parsed.slice(0, 3).map((item) => ({
          ...item,
          channel:
            item.channel === 'WhatsApp' || item.channel === 'Instagram' || item.channel === 'In-Store & Google'
              ? item.channel
              : 'WhatsApp',
        }))
      : [];
  } catch (err) {
    mapGeminiError(err);
  }
}

export async function generateOfferRecommendationsWithAI(params: {
  profile: BusinessProfile;
  segment: CustomerSegment | null;
  goal: string;
  marginFocus: string;
}): Promise<GeneratedOfferIdea[]> {
  try {
    const ai = getClient();
    const { profile, segment, goal, marginFocus } = params;

    const prompt = `
You are a retail pricing and promotion advisor for Indian small businesses.
Business: ${profile.name} (${profile.category}) in ${profile.city}.
Signature items: ${profile.signature_items}.
Average order value: ₹${profile.avg_order_value}.
${segment ? `Target group: ${segment.name} (Avg spend ₹${segment.avg_spend}, visits ${segment.visit_frequency}).` : ''}
Campaign goal: ${goal}.
Margin constraint: ${marginFocus}.

Design 3 high-converting, margin-safe offer recommendations.
Each offer_type MUST be strictly one of: "Percentage Off", "Combo Deal", "BOGO", or "Loyalty Reward".
Provide memorable short promo codes (e.g., CHAI15, WEEKEND299) and clear margin protection notes in ₹ terms.
    `.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              offer_type: { type: Type.STRING, description: 'Strictly one of: Percentage Off, Combo Deal, BOGO, Loyalty Reward' },
              discount_value: { type: Type.STRING, description: 'e.g. ₹199 Combo, 15% Off above ₹499' },
              promo_code: { type: Type.STRING },
              validity_note: { type: Type.STRING },
              margin_note: { type: Type.STRING },
              pitch_line: { type: Type.STRING, description: 'Short Hinglish or English one-liner to promote this offer' },
            },
            required: [
              'title',
              'offer_type',
              'discount_value',
              'promo_code',
              'validity_note',
              'margin_note',
              'pitch_line',
            ],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as GeneratedOfferIdea[];
    const allowedTypes = new Set(['Percentage Off', 'Combo Deal', 'BOGO', 'Loyalty Reward']);
    return Array.isArray(parsed)
      ? parsed.slice(0, 3).map((item) => ({
          ...item,
          offer_type: allowedTypes.has(item.offer_type) ? item.offer_type : 'Combo Deal',
        }))
      : [];
  } catch (err) {
    mapGeminiError(err);
  }
}

export async function generateCampaignImprovementWithAI(params: {
  profile: BusinessProfile;
  campaign: Campaign;
  segment: CustomerSegment | null;
}): Promise<{
  verdict: PerformanceVerdict;
  diagnosis: string;
  action_items: string[];
  revised_hook: string;
  next_offer_idea: string;
}> {
  try {
    const ai = getClient();
    const { profile, campaign, segment } = params;

    const ctr = campaign.reach > 0 ? ((campaign.clicks / campaign.reach) * 100).toFixed(1) : '0.0';
    const conv = campaign.clicks > 0 ? ((campaign.redemptions / campaign.clicks) * 100).toFixed(1) : '0.0';
    const roi =
      campaign.budget_inr > 0
        ? (((campaign.revenue_inr - campaign.budget_inr) / campaign.budget_inr) * 100).toFixed(0)
        : '0';

    const prompt = `
You are a growth analyst advising an Indian small business owner on their marketing results.
Business: ${profile.name} (${profile.category}) in ${profile.neighborhood}, ${profile.city}. Average order value: ₹${profile.avg_order_value}.
${segment ? `Target Customer Group: ${segment.name} (Size: ${segment.size}, Avg Spend: ₹${segment.avg_spend}).` : ''}

Campaign Results:
- Title: ${campaign.title}
- Channel: ${campaign.channel}
- Objective: ${campaign.objective}
- Status: ${campaign.status}
- Budget Spent: ₹${campaign.budget_inr}
- Reach: ${campaign.reach}
- Clicks / Replies: ${campaign.clicks} (CTR: ${ctr}%)
- Redemptions / Orders: ${campaign.redemptions} (Click-to-Order: ${conv}%)
- Revenue Generated: ₹${campaign.revenue_inr} (ROI: ${roi}%)

Analyze these real numbers and provide:
1. verdict: strictly one of "Strong", "Needs Tuning", or "Underperforming"
2. diagnosis: concise 2-sentence explanation referencing the actual CTR, redemption rate, and ₹ ROI
3. action_items: 3 specific, practical adjustments (timing, WhatsApp/Instagram format, pricing/combo tweak)
4. revised_hook: a sharper English/Hinglish opening line to test next
5. next_offer_idea: one follow-up offer tailored to improve results
    `.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: { type: Type.STRING, description: 'Strictly one of: Strong, Needs Tuning, Underperforming' },
            diagnosis: { type: Type.STRING },
            action_items: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            revised_hook: { type: Type.STRING },
            next_offer_idea: { type: Type.STRING },
          },
          required: ['verdict', 'diagnosis', 'action_items', 'revised_hook', 'next_offer_idea'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      verdict: PerformanceVerdict;
      diagnosis: string;
      action_items: string[];
      revised_hook: string;
      next_offer_idea: string;
    };

    const allowedVerdicts: PerformanceVerdict[] = ['Strong', 'Needs Tuning', 'Underperforming'];
    const verdict = allowedVerdicts.includes(parsed.verdict) ? parsed.verdict : 'Needs Tuning';

    return {
      verdict,
      diagnosis: parsed.diagnosis || 'Campaign metrics analyzed.',
      action_items: Array.isArray(parsed.action_items) ? parsed.action_items.slice(0, 4) : [],
      revised_hook: parsed.revised_hook || '',
      next_offer_idea: parsed.next_offer_idea || '',
    };
  } catch (err) {
    mapGeminiError(err);
  }
}
