import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export type SQLiteDatabase = Database.Database;

export const DEFAULT_SQLITE_DB_PATH = 'instance/marketmate.db';

export function resolveDatabasePath(dbPath?: string): string {
  const configured = (dbPath ?? process.env.SQLITE_DB_PATH ?? '').trim() || DEFAULT_SQLITE_DB_PATH;
  if (configured === ':memory:') {
    return ':memory:';
  }
  return path.isAbsolute(configured) ? configured : path.resolve(process.cwd(), configured);
}

export function createDatabase(dbPath?: string): SQLiteDatabase {
  const resolvedPath = resolveDatabasePath(dbPath);

  try {
    if (resolvedPath !== ':memory:') {
      const dir = path.dirname(resolvedPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    const db = new Database(resolvedPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');

    initSchema(db);
    seedIfEmpty(db);

    return db;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to initialize SQLite database at "${resolvedPath}": ${message}`);
  }
}

function initSchema(db: SQLiteDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS business_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      city TEXT NOT NULL,
      neighborhood TEXT NOT NULL,
      avg_order_value INTEGER NOT NULL DEFAULT 320,
      signature_items TEXT NOT NULL,
      brand_voice TEXT NOT NULL,
      primary_channels TEXT NOT NULL,
      goals TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      avg_spend INTEGER NOT NULL DEFAULT 0,
      preferred_channel TEXT NOT NULL,
      visit_frequency TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      offer_type TEXT NOT NULL,
      discount_value TEXT NOT NULL,
      promo_code TEXT NOT NULL,
      target_segment_id INTEGER REFERENCES customer_segments(id) ON DELETE SET NULL,
      validity_note TEXT NOT NULL,
      margin_note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS promos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      language TEXT NOT NULL,
      tone TEXT NOT NULL,
      headline TEXT NOT NULL,
      caption TEXT NOT NULL,
      cta TEXT NOT NULL,
      hashtags TEXT NOT NULL,
      segment_id INTEGER REFERENCES customer_segments(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      channel TEXT NOT NULL,
      objective TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Planned',
      segment_id INTEGER REFERENCES customer_segments(id) ON DELETE SET NULL,
      offer_id INTEGER REFERENCES offers(id) ON DELETE SET NULL,
      budget_inr INTEGER NOT NULL DEFAULT 0,
      reach INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      redemptions INTEGER NOT NULL DEFAULT 0,
      revenue_inr INTEGER NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaign_improvements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      verdict TEXT NOT NULL,
      diagnosis TEXT NOT NULL,
      action_items TEXT NOT NULL,
      revised_hook TEXT NOT NULL,
      next_offer_idea TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seedIfEmpty(db: SQLiteDatabase): void {
  const existing = db
    .prepare('SELECT COUNT(*) as count FROM business_profile')
    .get() as { count: number };

  if (existing.count > 0) {
    return;
  }

  const seedTx = db.transaction(() => {
    db.prepare(`
      INSERT INTO business_profile (
        id, name, category, city, neighborhood, avg_order_value,
        signature_items, brand_voice, primary_channels, goals
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'Chai & Crust Bakehouse',
      'Café & Bakery',
      'Bengaluru',
      'Indiranagar 12th Main',
      340,
      'Masala Chai, Bun Maska, Burnt Basque Cheesecake, Filter Kaapi Loaf',
      'Warm, neighborhood-friendly, witty Hinglish + crisp English',
      'WhatsApp Broadcast, Instagram Reels & Stories',
      'Increase 4 PM–7 PM weekday footfall by 25% and grow repeat WhatsApp pre-orders'
    );

    const insertSegment = db.prepare(`
      INSERT INTO customer_segments (
        name, description, size, avg_spend, preferred_channel, visit_frequency
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    const seg1 = insertSegment.run(
      'Morning Chai & Walk-in Regulars',
      'Local residents and remote workers stopping by between 8 AM and 11 AM for filter kaapi and bun maska.',
      420,
      260,
      'WhatsApp',
      '3-4x per week'
    );
    const seg2 = insertSegment.run(
      'College & Young Creators',
      'Design students and startup folks looking for aesthetic desserts, cold brews, and reel-worthy treats.',
      890,
      410,
      'Instagram',
      'Weekly'
    );
    const seg3 = insertSegment.run(
      'Weekend Families & Gift Buyers',
      'Families ordering celebration cakes, tea-time boxes, and festive mithai-fusion hampers.',
      310,
      980,
      'WhatsApp',
      'Bi-weekly'
    );
    const seg4 = insertSegment.run(
      'Nearby Office Teams',
      'Indiranagar studio and co-working teams booking 4 PM snack platters and Friday pastry boxes.',
      165,
      1450,
      'In-Store & Google',
      'Monthly / Fridays'
    );

    const insertOffer = db.prepare(`
      INSERT INTO offers (
        title, offer_type, discount_value, promo_code, target_segment_id, validity_note, margin_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const off1 = insertOffer.run(
      '4 PM Chai & Bun Maska Duo',
      'Combo Deal',
      '₹149 Combo (Save ₹45)',
      'SHAMCHAI',
      Number(seg1.lastInsertRowid),
      'Mon–Thu, 4:00 PM to 6:30 PM',
      'Maintains 64% gross margin by pairing high-margin masala chai with baked inventory.'
    );
    const off2 = insertOffer.run(
      'First Reel Check-In Treat',
      'Percentage Off',
      '15% Off Cold Brews',
      'REEL15',
      Number(seg2.lastInsertRowid),
      'Valid on orders above ₹399',
      'Capped at ₹90 discount to protect specialty coffee margin.'
    );
    const off3 = insertOffer.run(
      'Friday Studio Snack Box',
      'Loyalty Reward',
      'Free Filter Kaapi Flask on 6+ Box',
      'OFFICE6',
      Number(seg4.lastInsertRowid),
      'Pre-order via WhatsApp before 1 PM Friday',
      'Drives ₹1,500+ ticket size with <8% incremental beverage cost.'
    );

    const insertPromo = db.prepare(`
      INSERT INTO promos (
        channel, language, tone, headline, caption, cta, hashtags, segment_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPromo.run(
      'WhatsApp Broadcast',
      'Hinglish',
      'Warm & Conversational',
      'Baarish + Garam Masala Chai = Sorted Shaam!',
      'Indiranagar mein halki baarish ho rahi hai aur oven se fresh Bun Maska abhi nikla hai. Aaj 4 PM se 6:30 PM tak apna Chai + Bun Maska combo sirf ₹149 mein grab karo—code SHAMCHAI counter par dikhao!',
      'Reply "CHAI" to reserve a fresh batch for pickup.',
      '#IndiranagarEats #BengaluruCafe #ChaiTime',
      Number(seg1.lastInsertRowid)
    );
    insertPromo.run(
      'Instagram Reel',
      'Bilingual Mix',
      'Upbeat & Visual',
      'POV: You found Indiranagar’s crispiest cheesecake slice',
      'Basque Cheesecake jo andar se bilkul melt-in-mouth hai. Tag your coffee partner jiske saath yeh weekend slice share karni hai! Show code REEL15 at the counter for 15% off cold brews above ₹399.',
      'Save this Reel and drop by 12th Main before 8 PM.',
      '#BangaloreFoodie #IndiranagarCafe #BasqueCheesecake #LocalBakery',
      Number(seg2.lastInsertRowid)
    );

    const insertCampaign = db.prepare(`
      INSERT INTO campaigns (
        title, channel, objective, status, segment_id, offer_id,
        budget_inr, reach, clicks, redemptions, revenue_inr, start_date, end_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const camp1 = insertCampaign.run(
      'Monsoon Evening Chai Push',
      'WhatsApp',
      'Boost 4–7 PM weekday counter footfall',
      'Completed',
      Number(seg1.lastInsertRowid),
      Number(off1.lastInsertRowid),
      800,
      410,
      148,
      64,
      14720,
      '2026-11-10',
      '2026-11-24'
    );
    insertCampaign.run(
      'Cheesecake Reel & Cold Brew Drop',
      'Instagram',
      'Attract new college & creator walk-ins',
      'Active',
      Number(seg2.lastInsertRowid),
      Number(off2.lastInsertRowid),
      2200,
      3450,
      195,
      29,
      13050,
      '2026-11-25',
      '2026-12-12'
    );
    insertCampaign.run(
      'Friday Studio Tasting Boxes',
      'WhatsApp',
      'Convert nearby office teams into repeat weekly orders',
      'Completed',
      Number(seg4.lastInsertRowid),
      Number(off3.lastInsertRowid),
      600,
      160,
      54,
      18,
      27900,
      '2026-11-01',
      '2026-11-30'
    );
    insertCampaign.run(
      'Weekend Family Cake Pre-Order',
      'In-Store & Google',
      'Capture weekend celebration cake orders via Google Maps & counter QR',
      'Planned',
      Number(seg3.lastInsertRowid),
      null,
      1200,
      280,
      42,
      11,
      10780,
      '2026-12-08',
      '2026-12-22'
    );

    db.prepare(`
      INSERT INTO campaign_improvements (
        campaign_id, verdict, diagnosis, action_items, revised_hook, next_offer_idea
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      Number(camp1.lastInsertRowid),
      'Strong',
      'WhatsApp broadcast delivered 15.6% redemption rate and 18.4x return on ₹800 spend because the 4 PM timing matched local evening snack habits.',
      JSON.stringify([
        'Send WhatsApp reminder 45 minutes earlier (3:15 PM) so remote workers plan their break before leaving desks.',
        'Add a 1-tap UPI pre-pay link for ₹299 "2 Chai + 2 Bun Maska" buddy upgrade to raise average ticket size.',
        'Cross-tag returning regulars into a VIP Monsoon Broadcast list with early access to weekend loaves.'
      ]),
      '3:30 PM ho gaye—chai break ka mood hai? Fresh Bun Maska batch 4 PM par ready ho raha hai, reply karo aur apni table ya pickup lock karo!',
      'Launch a ₹299 "2-Person Chai & Toast Box" add-on valid for WhatsApp pre-orders between 3:30 PM and 5:30 PM.'
    );
  });

  seedTx();
}
