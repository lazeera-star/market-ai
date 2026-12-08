import express from 'express';
import type { Request, Response } from 'express';
import type { SQLiteDatabase } from './db.ts';
import {
  GeminiServiceError,
  generateCampaignImprovementWithAI,
  generateCampaignSuggestionsWithAI,
  generateCaptionsWithAI,
  generateOfferRecommendationsWithAI,
} from './gemini.ts';
import type {
  AnalyticsSummary,
  BusinessProfile,
  Campaign,
  CampaignImprovement,
  ContentLanguage,
  CustomerSegment,
} from '../src/shared/types.ts';

function cleanStr(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanInt(val: unknown, fallback = 0, min = 0, max = 10_000_000): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function parseNullableId(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function createApp(db: SQLiteDatabase): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    try {
      db.prepare('SELECT 1').get();
      res.json({
        ok: true,
        database: 'sqlite',
        aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      });
    } catch {
      res.status(503).json({
        ok: false,
        database: 'error',
        error: 'Database connection check failed.',
      });
    }
  });

  // 1. Business Profile
  app.get('/api/profile', (_req: Request, res: Response) => {
    const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
    res.json(profile);
  });

  app.put('/api/profile', (req: Request, res: Response) => {
    const name = cleanStr(req.body?.name, 120);
    const category = cleanStr(req.body?.category, 80);
    const city = cleanStr(req.body?.city, 80);
    const neighborhood = cleanStr(req.body?.neighborhood, 120);
    const avgOrderValue = cleanInt(req.body?.avg_order_value, 300, 10, 1_000_000);
    const signatureItems = cleanStr(req.body?.signature_items, 400);
    const brandVoice = cleanStr(req.body?.brand_voice, 300);
    const primaryChannels = cleanStr(req.body?.primary_channels, 200);
    const goals = cleanStr(req.body?.goals, 400);

    if (!name || !category || !city) {
      res.status(400).json({ error: 'Business name, category, and city are required.' });
      return;
    }

    db.prepare(`
      UPDATE business_profile
      SET name = ?, category = ?, city = ?, neighborhood = ?,
          avg_order_value = ?, signature_items = ?, brand_voice = ?,
          primary_channels = ?, goals = ?, updated_at = datetime('now')
      WHERE id = 1
    `).run(
      name,
      category,
      city,
      neighborhood,
      avgOrderValue,
      signatureItems,
      brandVoice,
      primaryChannels,
      goals
    );

    const updated = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
    res.json(updated);
  });

  // 2. Customer Segments
  app.get('/api/segments', (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM customer_segments ORDER BY id DESC').all();
    res.json(rows);
  });

  app.post('/api/segments', (req: Request, res: Response) => {
    const name = cleanStr(req.body?.name, 100);
    const description = cleanStr(req.body?.description, 300);
    const size = cleanInt(req.body?.size, 100, 1, 1_000_000);
    const avgSpend = cleanInt(req.body?.avg_spend, 300, 10, 1_000_000);
    const preferredChannel = cleanStr(req.body?.preferred_channel, 40) || 'WhatsApp';
    const visitFrequency = cleanStr(req.body?.visit_frequency, 60) || 'Weekly';

    if (!name || !description) {
      res.status(400).json({ error: 'Segment name and description are required.' });
      return;
    }

    const result = db.prepare(`
      INSERT INTO customer_segments (name, description, size, avg_spend, preferred_channel, visit_frequency)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, description, size, avgSpend, preferredChannel, visitFrequency);

    const created = db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  });

  app.patch('/api/segments/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid segment ID.' });
      return;
    }
    const existing = db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(id) as CustomerSegment | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Customer group not found.' });
      return;
    }

    const name = cleanStr(req.body?.name, 100) || existing.name;
    const description = cleanStr(req.body?.description, 300) || existing.description;
    const size = req.body?.size !== undefined ? cleanInt(req.body.size, existing.size, 1, 1_000_000) : existing.size;
    const avgSpend =
      req.body?.avg_spend !== undefined ? cleanInt(req.body.avg_spend, existing.avg_spend, 10, 1_000_000) : existing.avg_spend;
    const preferredChannel = cleanStr(req.body?.preferred_channel, 40) || existing.preferred_channel;
    const visitFrequency = cleanStr(req.body?.visit_frequency, 60) || existing.visit_frequency;

    db.prepare(`
      UPDATE customer_segments
      SET name = ?, description = ?, size = ?, avg_spend = ?, preferred_channel = ?, visit_frequency = ?
      WHERE id = ?
    `).run(name, description, size, avgSpend, preferredChannel, visitFrequency, id);

    res.json(db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(id));
  });

  app.delete('/api/segments/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid segment ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM customer_segments WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Customer group not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // 3. Offers
  app.get('/api/offers', (_req: Request, res: Response) => {
    const rows = db.prepare(`
      SELECT o.*, s.name AS target_segment_name
      FROM offers o
      LEFT JOIN customer_segments s ON o.target_segment_id = s.id
      ORDER BY o.id DESC
    `).all();
    res.json(rows);
  });

  app.post('/api/offers', (req: Request, res: Response) => {
    const title = cleanStr(req.body?.title, 120);
    const offerType = cleanStr(req.body?.offer_type, 50) || 'Combo Deal';
    const discountValue = cleanStr(req.body?.discount_value, 80);
    const promoCode = cleanStr(req.body?.promo_code, 30).toUpperCase();
    const targetSegmentId = parseNullableId(req.body?.target_segment_id);
    const validityNote = cleanStr(req.body?.validity_note, 180) || 'Valid this week';
    const marginNote = cleanStr(req.body?.margin_note, 260) || 'Protect base unit margin';

    if (!title || !discountValue || !promoCode) {
      res.status(400).json({ error: 'Offer title, discount value, and promo code are required.' });
      return;
    }

    const result = db.prepare(`
      INSERT INTO offers (title, offer_type, discount_value, promo_code, target_segment_id, validity_note, margin_note)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(title, offerType, discountValue, promoCode, targetSegmentId, validityNote, marginNote);

    const created = db.prepare(`
      SELECT o.*, s.name AS target_segment_name
      FROM offers o
      LEFT JOIN customer_segments s ON o.target_segment_id = s.id
      WHERE o.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json(created);
  });

  app.delete('/api/offers/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid offer ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM offers WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Offer not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // 4. Saved Promos & Social Captions
  app.get('/api/promos', (_req: Request, res: Response) => {
    const rows = db.prepare(`
      SELECT p.*, s.name AS segment_name
      FROM promos p
      LEFT JOIN customer_segments s ON p.segment_id = s.id
      ORDER BY p.id DESC
    `).all();
    res.json(rows);
  });

  app.post('/api/promos', (req: Request, res: Response) => {
    const channel = cleanStr(req.body?.channel, 60) || 'WhatsApp Broadcast';
    const language = cleanStr(req.body?.language, 40) || 'Hinglish';
    const tone = cleanStr(req.body?.tone, 60) || 'Warm & Conversational';
    const headline = cleanStr(req.body?.headline, 180);
    const caption = cleanStr(req.body?.caption, 1200);
    const cta = cleanStr(req.body?.cta, 200);
    const hashtags = cleanStr(req.body?.hashtags, 200);
    const segmentId = parseNullableId(req.body?.segment_id);

    if (!headline || !caption) {
      res.status(400).json({ error: 'Headline and caption body are required.' });
      return;
    }

    const result = db.prepare(`
      INSERT INTO promos (channel, language, tone, headline, caption, cta, hashtags, segment_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(channel, language, tone, headline, caption, cta, hashtags, segmentId);

    const created = db.prepare(`
      SELECT p.*, s.name AS segment_name
      FROM promos p
      LEFT JOIN customer_segments s ON p.segment_id = s.id
      WHERE p.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json(created);
  });

  app.delete('/api/promos/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid promo ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM promos WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Promo not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // 5. Campaigns
  app.get('/api/campaigns', (_req: Request, res: Response) => {
    const rows = db.prepare(`
      SELECT c.*, s.name AS segment_name, o.title AS offer_title
      FROM campaigns c
      LEFT JOIN customer_segments s ON c.segment_id = s.id
      LEFT JOIN offers o ON c.offer_id = o.id
      ORDER BY c.id DESC
    `).all();
    res.json(rows);
  });

  app.post('/api/campaigns', (req: Request, res: Response) => {
    const title = cleanStr(req.body?.title, 140);
    const channel = cleanStr(req.body?.channel, 40) || 'WhatsApp';
    const objective = cleanStr(req.body?.objective, 300);
    const status = cleanStr(req.body?.status, 30) || 'Planned';
    const segmentId = parseNullableId(req.body?.segment_id);
    const offerId = parseNullableId(req.body?.offer_id);
    const budgetInr = cleanInt(req.body?.budget_inr, 500, 0, 10_000_000);
    const reach = cleanInt(req.body?.reach, 0, 0, 10_000_000);
    const clicks = cleanInt(req.body?.clicks, 0, 0, 10_000_000);
    const redemptions = cleanInt(req.body?.redemptions, 0, 0, 10_000_000);
    const revenueInr = cleanInt(req.body?.revenue_inr, 0, 0, 100_000_000);
    const startDate = cleanStr(req.body?.start_date, 20) || new Date().toISOString().slice(0, 10);
    const endDate = cleanStr(req.body?.end_date, 20) || new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);

    if (!title || !objective) {
      res.status(400).json({ error: 'Campaign title and objective are required.' });
      return;
    }

    const result = db.prepare(`
      INSERT INTO campaigns (
        title, channel, objective, status, segment_id, offer_id,
        budget_inr, reach, clicks, redemptions, revenue_inr, start_date, end_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      channel,
      objective,
      status,
      segmentId,
      offerId,
      budgetInr,
      reach,
      clicks,
      redemptions,
      revenueInr,
      startDate,
      endDate
    );

    const created = db.prepare(`
      SELECT c.*, s.name AS segment_name, o.title AS offer_title
      FROM campaigns c
      LEFT JOIN customer_segments s ON c.segment_id = s.id
      LEFT JOIN offers o ON c.offer_id = o.id
      WHERE c.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json(created);
  });

  app.patch('/api/campaigns/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid campaign ID.' });
      return;
    }
    const existing = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id) as Campaign | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }

    const status = cleanStr(req.body?.status, 30) || existing.status;
    const budgetInr =
      req.body?.budget_inr !== undefined ? cleanInt(req.body.budget_inr, existing.budget_inr) : existing.budget_inr;
    const reach = req.body?.reach !== undefined ? cleanInt(req.body.reach, existing.reach) : existing.reach;
    const clicks = req.body?.clicks !== undefined ? cleanInt(req.body.clicks, existing.clicks) : existing.clicks;
    const redemptions =
      req.body?.redemptions !== undefined ? cleanInt(req.body.redemptions, existing.redemptions) : existing.redemptions;
    const revenueInr =
      req.body?.revenue_inr !== undefined
        ? cleanInt(req.body.revenue_inr, existing.revenue_inr, 0, 100_000_000)
        : existing.revenue_inr;

    db.prepare(`
      UPDATE campaigns
      SET status = ?, budget_inr = ?, reach = ?, clicks = ?, redemptions = ?, revenue_inr = ?
      WHERE id = ?
    `).run(status, budgetInr, reach, clicks, redemptions, revenueInr, id);

    const updated = db.prepare(`
      SELECT c.*, s.name AS segment_name, o.title AS offer_title
      FROM campaigns c
      LEFT JOIN customer_segments s ON c.segment_id = s.id
      LEFT JOIN offers o ON c.offer_id = o.id
      WHERE c.id = ?
    `).get(id);
    res.json(updated);
  });

  app.delete('/api/campaigns/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid campaign ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/improvements', (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM campaign_improvements ORDER BY id DESC').all() as Array<{
      id: number;
      campaign_id: number;
      verdict: string;
      diagnosis: string;
      action_items: string;
      revised_hook: string;
      next_offer_idea: string;
      created_at: string;
    }>;

    const formatted: CampaignImprovement[] = rows.map((row) => ({
      id: row.id,
      campaign_id: row.campaign_id,
      verdict: row.verdict as CampaignImprovement['verdict'],
      diagnosis: row.diagnosis,
      action_items: safeParseStringArray(row.action_items),
      revised_hook: row.revised_hook,
      next_offer_idea: row.next_offer_idea,
      created_at: row.created_at,
    }));
    res.json(formatted);
  });

  // 6. Basic Analytics Summary
  app.get('/api/analytics/summary', (_req: Request, res: Response) => {
    const campaigns = db.prepare('SELECT * FROM campaigns ORDER BY id ASC').all() as Campaign[];
    const segments = db.prepare('SELECT name, size, avg_spend, preferred_channel FROM customer_segments ORDER BY size DESC').all() as AnalyticsSummary['segment_reach'];

    let totalBudget = 0;
    let totalRevenue = 0;
    let totalReach = 0;
    let totalClicks = 0;
    let totalRedemptions = 0;
    let activeCampaigns = 0;

    const channelMap = new Map<
      string,
      { channel: string; campaigns: number; budget_inr: number; revenue_inr: number; reach: number; clicks: number; redemptions: number }
    >();

    for (const c of campaigns) {
      totalBudget += c.budget_inr;
      totalRevenue += c.revenue_inr;
      totalReach += c.reach;
      totalClicks += c.clicks;
      totalRedemptions += c.redemptions;
      if (c.status === 'Active') activeCampaigns += 1;

      const entry = channelMap.get(c.channel) ?? {
        channel: c.channel,
        campaigns: 0,
        budget_inr: 0,
        revenue_inr: 0,
        reach: 0,
        clicks: 0,
        redemptions: 0,
      };
      entry.campaigns += 1;
      entry.budget_inr += c.budget_inr;
      entry.revenue_inr += c.revenue_inr;
      entry.reach += c.reach;
      entry.clicks += c.clicks;
      entry.redemptions += c.redemptions;
      channelMap.set(c.channel, entry);
    }

    const avgCtrPct = totalReach > 0 ? Number(((totalClicks / totalReach) * 100).toFixed(1)) : 0;
    const conversionRatePct = totalClicks > 0 ? Number(((totalRedemptions / totalClicks) * 100).toFixed(1)) : 0;
    const roiPct = totalBudget > 0 ? Number((((totalRevenue - totalBudget) / totalBudget) * 100).toFixed(0)) : 0;

    const summary: AnalyticsSummary = {
      totals: {
        total_campaigns: campaigns.length,
        active_campaigns: activeCampaigns,
        total_budget_inr: totalBudget,
        total_revenue_inr: totalRevenue,
        total_reach: totalReach,
        total_clicks: totalClicks,
        total_redemptions: totalRedemptions,
        avg_ctr_pct: avgCtrPct,
        conversion_rate_pct: conversionRatePct,
        roi_pct: roiPct,
      },
      by_channel: Array.from(channelMap.values()),
      campaign_series: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        channel: c.channel,
        status: c.status,
        budget_inr: c.budget_inr,
        revenue_inr: c.revenue_inr,
        reach: c.reach,
        redemptions: c.redemptions,
        roi_pct: c.budget_inr > 0 ? Math.round(((c.revenue_inr - c.budget_inr) / c.budget_inr) * 100) : 0,
      })),
      segment_reach: segments,
    };

    res.json(summary);
  });

  // 7. Server-Side Gemini AI Generators
  app.post('/api/ai/captions', async (req: Request, res: Response) => {
    try {
      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get() as BusinessProfile;
      const segmentId = parseNullableId(req.body?.segment_id);
      const segment = segmentId
        ? ((db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(segmentId) as CustomerSegment | undefined) ?? null)
        : null;

      const channel = cleanStr(req.body?.channel, 60) || 'WhatsApp Broadcast';
      const language = (cleanStr(req.body?.language, 40) || 'Hinglish') as ContentLanguage;
      const tone = cleanStr(req.body?.tone, 60) || 'Warm & Conversational';
      const topic = cleanStr(req.body?.topic, 300);

      if (!topic) {
        res.status(400).json({ error: 'Please enter a product, festival, or promo topic.' });
        return;
      }

      const variations = await generateCaptionsWithAI({ profile, segment, channel, language, tone, topic });
      res.json({ variations });
    } catch (err) {
      handleAiError(err, res);
    }
  });

  app.post('/api/ai/campaigns', async (req: Request, res: Response) => {
    try {
      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get() as BusinessProfile;
      const segmentId = parseNullableId(req.body?.segment_id);
      const segment = segmentId
        ? ((db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(segmentId) as CustomerSegment | undefined) ?? null)
        : null;

      const goal = cleanStr(req.body?.goal, 240) || 'Increase repeat store footfall and WhatsApp orders';
      const occasion = cleanStr(req.body?.occasion, 160) || 'Weekend & Festive Push';
      const budgetInr = cleanInt(req.body?.budget_inr, 1500, 100, 500_000);

      const suggestions = await generateCampaignSuggestionsWithAI({ profile, segment, goal, occasion, budgetInr });
      res.json({ suggestions });
    } catch (err) {
      handleAiError(err, res);
    }
  });

  app.post('/api/ai/offers', async (req: Request, res: Response) => {
    try {
      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get() as BusinessProfile;
      const segmentId = parseNullableId(req.body?.segment_id);
      const segment = segmentId
        ? ((db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(segmentId) as CustomerSegment | undefined) ?? null)
        : null;

      const goal = cleanStr(req.body?.goal, 240) || 'Boost average bill value without hurting profits';
      const marginFocus = cleanStr(req.body?.margin_focus, 200) || 'Keep effective discount under 18% and prefer combos';

      const offers = await generateOfferRecommendationsWithAI({ profile, segment, goal, marginFocus });
      res.json({ offers });
    } catch (err) {
      handleAiError(err, res);
    }
  });

  app.post('/api/ai/improve-campaign', async (req: Request, res: Response) => {
    try {
      const campaignId = Number(req.body?.campaign_id);
      if (!Number.isInteger(campaignId) || campaignId <= 0) {
        res.status(400).json({ error: 'Valid campaign_id is required.' });
        return;
      }

      const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId) as Campaign | undefined;
      if (!campaign) {
        res.status(404).json({ error: 'Campaign not found.' });
        return;
      }

      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get() as BusinessProfile;
      const segment = campaign.segment_id
        ? ((db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(campaign.segment_id) as CustomerSegment | undefined) ?? null)
        : null;

      const insight = await generateCampaignImprovementWithAI({ profile, campaign, segment });

      const result = db.prepare(`
        INSERT INTO campaign_improvements (campaign_id, verdict, diagnosis, action_items, revised_hook, next_offer_idea)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        campaignId,
        insight.verdict,
        insight.diagnosis,
        JSON.stringify(insight.action_items),
        insight.revised_hook,
        insight.next_offer_idea
      );

      const saved = db.prepare('SELECT * FROM campaign_improvements WHERE id = ?').get(result.lastInsertRowid) as {
        id: number;
        campaign_id: number;
        verdict: string;
        diagnosis: string;
        action_items: string;
        revised_hook: string;
        next_offer_idea: string;
        created_at: string;
      };

      res.status(201).json({
        ...saved,
        action_items: safeParseStringArray(saved.action_items),
      });
    } catch (err) {
      handleAiError(err, res);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    res.status(500).json({ error: message });
  });

  return app;
}

function safeParseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function handleAiError(err: unknown, res: Response): void {
  if (err instanceof GeminiServiceError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  res.status(500).json({ error: message });
}
