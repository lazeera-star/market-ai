import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, resolveDatabasePath, type SQLiteDatabase } from '../server/db.ts';
import { createApp } from '../server/app.ts';

describe('MarketMate AI Backend & SQLite Integration', () => {
  let db: SQLiteDatabase;
  let server: Server;
  let baseUrl: string;
  const originalKey = process.env.GEMINI_API_KEY;

  beforeAll(async () => {
    delete process.env.GEMINI_API_KEY;
    db = createDatabase(':memory:');
    const app = createApp(db);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    db.close();
  });

  it('seeds initial Indian SMB business profile and supports updates', async () => {
    const res = await fetch(`${baseUrl}/api/profile`);
    expect(res.status).toBe(200);
    const profile = await res.json();
    expect(profile.name).toBe('Chai & Crust Bakehouse');
    expect(profile.city).toBe('Bengaluru');

    const badRes = await fetch(`${baseUrl}/api/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', category: 'Café & Bakery', city: '' }),
    });
    expect(badRes.status).toBe(400);

    const updateRes = await fetch(`${baseUrl}/api/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...profile,
        name: 'Kesar Chai & Snacks',
        city: 'Pune',
        avg_order_value: 280,
      }),
    });
    expect(updateRes.status).toBe(200);
    const updated = await updateRes.json();
    expect(updated.name).toBe('Kesar Chai & Snacks');
    expect(updated.avg_order_value).toBe(280);
  });

  it('creates, updates, and deletes customer segments safely', async () => {
    const createRes = await fetch(`${baseUrl}/api/segments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: "Morning Walkers'; DROP TABLE campaigns;--",
        description: 'Early joggers picking up herbal tea',
        size: 190,
        avg_spend: 180,
        preferred_channel: 'WhatsApp',
        visit_frequency: 'Daily',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.id).toBeGreaterThan(0);

    const patchRes = await fetch(`${baseUrl}/api/segments/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ size: 225 }),
    });
    expect(patchRes.status).toBe(200);
    const patched = await patchRes.json();
    expect(patched.size).toBe(225);

    const delRes = await fetch(`${baseUrl}/api/segments/${created.id}`, {
      method: 'DELETE',
    });
    expect(delRes.status).toBe(200);

    const campaignsRes = await fetch(`${baseUrl}/api/campaigns`);
    expect(campaignsRes.status).toBe(200);
    const campaigns = await campaignsRes.json();
    expect(campaigns.length).toBeGreaterThan(0);
  });

  it('creates offers and promos and recalculates analytics when campaign results are logged', async () => {
    const offerRes = await fetch(`${baseUrl}/api/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Rainy Day Chai Combo',
        offer_type: 'Combo Deal',
        discount_value: '₹129 Combo',
        promo_code: 'rain129',
        target_segment_id: null,
        validity_note: 'Mon–Fri 4 PM to 6 PM',
        margin_note: '62% gross margin',
      }),
    });
    expect(offerRes.status).toBe(201);
    const offer = await offerRes.json();
    expect(offer.promo_code).toBe('RAIN129');

    const campRes = await fetch(`${baseUrl}/api/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Pune Evening Tea Drive',
        channel: 'WhatsApp',
        objective: 'Drive 30 evening combos',
        status: 'Active',
        offer_id: offer.id,
        budget_inr: 1000,
      }),
    });
    expect(campRes.status).toBe(201);
    const camp = await campRes.json();

    const logRes = await fetch(`${baseUrl}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Completed',
        reach: 500,
        clicks: 100,
        redemptions: 40,
        revenue_inr: 6000,
      }),
    });
    expect(logRes.status).toBe(200);

    const sumRes = await fetch(`${baseUrl}/api/analytics/summary`);
    expect(sumRes.status).toBe(200);
    const summary = await sumRes.json();
    expect(summary.totals.total_revenue_inr).toBeGreaterThanOrEqual(6000);
    expect(summary.by_channel.some((c: { channel: string }) => c.channel === 'WhatsApp')).toBe(true);
  });

  it('returns clear 503 error when GEMINI_API_KEY is missing without exposing secrets', async () => {
    const res = await fetch(`${baseUrl}/api/ai/captions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'WhatsApp Broadcast',
        language: 'Hinglish',
        tone: 'Warm',
        topic: 'Weekend Chai Offer',
      }),
    });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toContain('GEMINI_API_KEY');
  });

  it('auto-creates instance directory, SQLite database, and tables from SQLITE_DB_PATH', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'marketmate-sqlite-'));
    const relPath = path.join(tmpRoot, 'instance', 'marketmate.db');

    try {
      expect(resolveDatabasePath('instance/marketmate.db')).toBe(
        path.resolve(process.cwd(), 'instance', 'marketmate.db')
      );

      const fileDb = createDatabase(relPath);
      expect(fs.existsSync(relPath)).toBe(true);

      const tables = fileDb
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
        .all() as Array<{ name: string }>;
      const tableNames = tables.map((t) => t.name);

      expect(tableNames).toEqual(
        expect.arrayContaining([
          'business_profile',
          'customer_segments',
          'offers',
          'promos',
          'campaigns',
          'campaign_improvements',
        ])
      );

      fileDb.close();
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
