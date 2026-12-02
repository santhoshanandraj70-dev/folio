import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'folio.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    bio TEXT NOT NULL DEFAULT '',
    password_hash TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    content TEXT NOT NULL,
    cover_image TEXT NOT NULL DEFAULT '',
    read_time_minutes INTEGER NOT NULL DEFAULT 3,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
  CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
  CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
`);

export function computeReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 210));
}

function seedInitialEditorialContent(): void {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM posts').get() as { count: number };
  if (countRow.count > 0) {
    return;
  }

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, bio, password_hash, created_at) VALUES (?, ?, ?, NULL, ?)'
  );
  const insertPost = db.prepare(
    `INSERT INTO posts (author_id, title, subtitle, category, content, cover_image, read_time_minutes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertComment = db.prepare(
    `INSERT INTO comments (post_id, author_id, parent_id, body, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  const elenaId = Number(
    insertUser.run(
      'Elena Rostova',
      'elena.rostova@folio-archive.invalid',
      'Architectural critic and essayist writing on civic rooms, daylight, and material permanence.',
      '2026-11-10T09:00:00.000Z'
    ).lastInsertRowid
  );

  const marcusId = Number(
    insertUser.run(
      'Marcus Vance',
      'marcus.vance@folio-archive.invalid',
      'Typographer and book designer documenting letterpress workshops and independent printmaking.',
      '2026-11-12T10:30:00.000Z'
    ).lastInsertRowid
  );

  const claraId = Number(
    insertUser.run(
      'Clara Lindqvist',
      'clara.lindqvist@folio-archive.invalid',
      'Field researcher and photographer recording North Atlantic coastal geology and weather.',
      '2026-11-14T08:15:00.000Z'
    ).lastInsertRowid
  );

  const kenjiId = Number(
    insertUser.run(
      'Kenji Takahashi',
      'kenji.takahashi@folio-archive.invalid',
      'Ceramicist and studio writer exploring raw clay bodies, wood-fired kilns, and tactile objects.',
      '2026-11-16T14:20:00.000Z'
    ).lastInsertRowid
  );

  const leadContent = [
    'Civic libraries succeed when they treat daylight not as an ornament, but as a structural material. Walk into a well-proportioned reading room at nine in the morning and you notice the acoustics before the shelves: the muffled weight of oak tables, the cool plane of cast concrete absorbing street noise, and a high clerestory slot pulling sky down into the center of the floor.',
    '## Designing for Sustained Attention',
    'Most contemporary public interiors are engineered for rapid transit. Airports, lobbies, and commercial cafés rely on glare and restless sightlines to keep bodies moving. A library reading room reverses that contract. By lowering the horizon line and framing vertical apertures toward quiet courtyards, the architecture grants permission to sit still for two uninterrupted hours.',
    '> When a room is proportioned for reading, nobody needs to be told to speak softly; the light and timber establish the tempo on their own.',
    'Notice how timber furniture mediates between skin and stone. Concrete walls hold thermal mass and visual calm, yet cold surfaces alone feel austere. Wide-plank white oak tables warm the foreground where hands rest and pages turn, creating an intimate horizontal plane beneath a monumental ceiling.',
    '## The Public Room as Commons',
    'In cities increasingly divided between paid workspaces and private apartments, free architectural quiet has become rare. The enduring lesson of mid-century Nordic and Japanese civic buildings is straightforward: generosity of volume paired with durability of touch outlasts every stylistic trend.'
  ].join('\n\n');

  const post1Id = Number(
    insertPost.run(
      elenaId,
      'Reading Rooms Built for Quiet Daylight',
      'How concrete, white oak, and northern clerestories turn municipal libraries into sanctuaries for unhurried thought.',
      'Architecture',
      leadContent,
      '/src/assets/images/lead_architecture_essay_1796185103325.jpg',
      computeReadTime(leadContent),
      '2026-11-29T09:30:00.000Z',
      '2026-11-29T09:30:00.000Z'
    ).lastInsertRowid
  );

  const craftContent = [
    'Every sheet of cotton rag paper carries the memory of the form that pressed it. On a letterpress workbench, typography ceases to be an abstraction of coordinates on a monitor and becomes an inventory of weight, lead-alloy edges, and inked grain.',
    '## Why Friction Matters in Layout',
    'Setting type by hand imposes a natural pause between thought and impression. Choosing a 24-point metal block from a wooden case forces the compositor to weigh every margin and line break before a single proof is pulled.',
    '> Ink does not sit on cotton paper so much as settle into its fibers, leaving a slight deboss you can read with your fingertips.',
    'Even when we return to digital publishing, that tactile discipline sharpens our judgment. Generous leading, honest margins, and restraint in font weights all trace back to the physics of ink meeting paper.'
  ].join('\n\n');

  const post2Id = Number(
    insertPost.run(
      marcusId,
      'Notes from an Oak Letterpress Workbench',
      'What handset metal type and cotton paper still teach digital editors about measure, rhythm, and restraint.',
      'Craft & Print',
      craftContent,
      '/src/assets/images/essay_craft_typography_1796185104004.jpg',
      computeReadTime(craftContent),
      '2026-11-26T15:10:00.000Z',
      '2026-11-26T15:10:00.000Z'
    ).lastInsertRowid
  );

  const coastalContent = [
    'At latitude sixty-two north, winter dawn arrives as a slow gradient from slate to pewter rather than a sudden sunrise. Walking the basalt headlands before seven, the wind carries salt mist straight off the swell, softening every distant ridge into layered silhouettes.',
    '## Observing Slow Geographies',
    'Medium format film suits coastal weather because it slows down exposure decisions. With twelve frames on a roll, you wait for the squall line to clear a cliff face instead of firing rapid bursts.',
    '> The sea here does not perform for the camera; it simply repeats the same tide line against stone until your patience matches its pace.',
    'Over three weeks of field notes, the most revealing photographs were rarely taken at midday. They happened in the twenty minutes before fog erased the horizon completely.'
  ].join('\n\n');

  const post3Id = Number(
    insertPost.run(
      claraId,
      'Winter Headlands Along the North Atlantic',
      'Three weeks of field notebooks, basalt cliffs, and medium-format exposures along shifting coastal fog.',
      'Field Notes',
      coastalContent,
      '/src/assets/images/essay_coastal_fieldnotes_1796185104522.jpg',
      computeReadTime(coastalContent),
      '2026-11-23T11:45:00.000Z',
      '2026-11-23T11:45:00.000Z'
    ).lastInsertRowid
  );

  const ceramicContent = [
    'Leaving stoneware unglazed on the exterior foot exposes the true mineral character of the clay. Under diffuse northern window light, iron speckles and subtle wheel ribs catch shadow without the distraction of high-gloss reflection.',
    '## Restraint in Everyday Vessels',
    'A cup that feels balanced in the palm is rarely the loudest piece on the shelf. Its rim thickness, weight distribution, and matte clay warmth reveal themselves slowly over years of daily tea.',
    '> Good studio work leaves room for the table, the cloth, and the person holding the vessel.',
    'When we strip away ornamental surface treatments, every structural decision—from shoulder curve to trimming foot—stands completely visible.'
  ].join('\n\n');

  const post4Id = Number(
    insertPost.run(
      kenjiId,
      'Unglazed Stoneware and Northern Studio Light',
      'On mineral texture, quiet utility, and why bare clay ages more gracefully than glossy ornament.',
      'Design',
      ceramicContent,
      '/src/assets/images/essay_ceramic_studio_1796185104199.jpg',
      computeReadTime(ceramicContent),
      '2026-11-20T16:00:00.000Z',
      '2026-11-20T16:00:00.000Z'
    ).lastInsertRowid
  );

  const monographContent = [
    'Long-form writing on the web often suffers from an identity crisis: publications try to dress essays in the visual noise of social feeds. Sidebars flash, pop-ups interrupt the third paragraph, and typography is compressed into narrow columns beside ad units.',
    '## Returning to the Single Reading Measure',
    'Readers finish complex arguments when the page respects cognitive bandwidth. Setting prose between sixty-five and seventy-five characters per line, paired with ample line height and calm margins, transforms a browser tab into a dependable monograph.',
    '> A thoughtful comment section extends the essay rather than competing with it.',
    'When discussion lives below a clear horizontal rule—structured, legible, and respectful of the author and reader alike—online writing regains the warmth of a printed letters column.'
  ].join('\n\n');

  const post5Id = Number(
    insertPost.run(
      elenaId,
      'Against Cluttered Reading Interfaces',
      'Why calm margins, honest typography, and unhurried comment threads make better digital publications.',
      'Essays',
      monographContent,
      '',
      computeReadTime(monographContent),
      '2026-11-17T08:40:00.000Z',
      '2026-11-17T08:40:00.000Z'
    ).lastInsertRowid
  );

  const c1 = Number(
    insertComment.run(
      post1Id,
      marcusId,
      null,
      'The observation about white oak mediating between concrete and skin resonates deeply. You feel that exact balance in the Stockholm Public Library annexes as well.',
      '2026-11-29T12:15:00.000Z'
    ).lastInsertRowid
  );

  insertComment.run(
    post1Id,
    elenaId,
    c1,
    'Agreed—Gunnar Asplund and later Nordic civic architects understood tactile contrast better than almost anyone.',
    '2026-11-29T14:02:00.000Z'
  );

  insertComment.run(
    post1Id,
    claraId,
    null,
    'Clerestory daylight also eliminates glare on matte book pages, which makes a huge difference during winter afternoons.',
    '2026-11-30T09:20:00.000Z'
  );

  insertComment.run(
    post2Id,
    kenjiId,
    null,
    'Setting physical blocks feels remarkably similar to wedging clay before throwing—the preparation slows your hands into the right rhythm.',
    '2026-11-27T10:05:00.000Z'
  );

  insertComment.run(
    post3Id,
    elenaId,
    null,
    'Twelve frames per roll is such an instructive constraint. Looking forward to seeing the rest of this coastal series.',
    '2026-11-24T17:30:00.000Z'
  );

  insertComment.run(
    post5Id,
    marcusId,
    null,
    'A well-moderated letters column at the end of an essay is still one of the best formats the web ever produced.',
    '2026-11-18T11:10:00.000Z'
  );
}

seedInitialEditorialContent();
