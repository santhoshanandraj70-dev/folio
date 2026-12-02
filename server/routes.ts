import express from 'express';
import type { Response } from 'express';
import { db, computeReadTime } from './db.ts';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  type AuthenticatedRequest,
} from './auth.ts';
import type { Comment, Post, User } from '../src/types.ts';

export const apiRouter = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.startsWith('/src/assets/images/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface PostRow {
  id: number;
  author_id: number;
  author_name: string;
  author_bio: string;
  title: string;
  subtitle: string;
  category: string;
  content: string;
  cover_image: string;
  read_time_minutes: number;
  comment_count: number;
  created_at: string;
  updated_at: string;
}

function mapPost(row: PostRow): Post {
  return {
    id: row.id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorBio: row.author_bio,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    content: row.content,
    coverImage: row.cover_image,
    readTimeMinutes: row.read_time_minutes,
    commentCount: row.comment_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const BASE_POST_SELECT = `
  SELECT
    p.id,
    p.author_id,
    u.name AS author_name,
    u.bio AS author_bio,
    p.title,
    p.subtitle,
    p.category,
    p.content,
    p.cover_image,
    p.read_time_minutes,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
    p.created_at,
    p.updated_at
  FROM posts p
  JOIN users u ON u.id = p.author_id
`;

// --- Auth Routes ---

apiRouter.post('/auth/register', (req, res: Response) => {
  const { name, email, password, bio } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';
  const cleanBio = typeof bio === 'string' ? bio.trim().slice(0, 280) : '';

  if (cleanName.length < 2 || cleanName.length > 60) {
    res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    return;
  }
  if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 120) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (cleanPassword.length < 8 || cleanPassword.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail) as
    | { id: number }
    | undefined;
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const passwordHash = hashPassword(cleanPassword);
  const result = db
    .prepare('INSERT INTO users (name, email, bio, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(cleanName, cleanEmail, cleanBio, passwordHash, now);

  const userId = Number(result.lastInsertRowid);
  const user: User = {
    id: userId,
    name: cleanName,
    email: cleanEmail,
    bio: cleanBio,
    createdAt: now,
  };
  const token = signToken(userId);
  res.status(201).json({ token, user });
});

apiRouter.post('/auth/login', (req, res: Response) => {
  const { email, password } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';

  if (!cleanEmail || !cleanPassword) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare('SELECT id, name, email, bio, password_hash, created_at FROM users WHERE email = ?')
    .get(cleanEmail) as
    | {
        id: number;
        name: string;
        email: string;
        bio: string;
        password_hash: string | null;
        created_at: string;
      }
    | undefined;

  if (!row || !verifyPassword(cleanPassword, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const user: User = {
    id: row.id,
    name: row.name,
    email: row.email,
    bio: row.bio,
    createdAt: row.created_at,
  };
  const token = signToken(row.id);
  res.json({ token, user });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

apiRouter.patch('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { name, bio } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : user.name;
  const cleanBio = typeof bio === 'string' ? bio.trim().slice(0, 280) : user.bio;

  if (cleanName.length < 2 || cleanName.length > 60) {
    res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    return;
  }

  db.prepare('UPDATE users SET name = ?, bio = ? WHERE id = ?').run(cleanName, cleanBio, user.id);
  res.json({
    user: {
      ...user,
      name: cleanName,
      bio: cleanBio,
    },
  });
});

// --- Blog Posts Routes ---

apiRouter.get('/posts', (req, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const authorIdRaw = typeof req.query.authorId === 'string' ? Number(req.query.authorId) : null;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'latest';

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (category && category !== 'All') {
    conditions.push('p.category = ?');
    params.push(category);
  }

  if (authorIdRaw && Number.isInteger(authorIdRaw) && authorIdRaw > 0) {
    conditions.push('p.author_id = ?');
    params.push(authorIdRaw);
  }

  if (query) {
    conditions.push('(p.title LIKE ? OR p.subtitle LIKE ? OR p.content LIKE ? OR u.name LIKE ?)');
    const pattern = `%${query}%`;
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderClause =
    sort === 'discussed'
      ? 'ORDER BY comment_count DESC, p.created_at DESC'
      : 'ORDER BY p.created_at DESC';

  const rows = db
    .prepare(`${BASE_POST_SELECT} ${whereClause} ${orderClause}`)
    .all(...params) as unknown as PostRow[];

  res.json({ posts: rows.map(mapPost) });
});

apiRouter.get('/posts/:id', (req, res: Response) => {
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ error: 'Invalid post identifier.' });
    return;
  }

  const row = db.prepare(`${BASE_POST_SELECT} WHERE p.id = ?`).get(postId) as unknown as
    | PostRow
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Essay not found.' });
    return;
  }

  const commentRows = db
    .prepare(
      `SELECT c.id, c.post_id, c.author_id, u.name AS author_name, c.parent_id, c.body, c.created_at
       FROM comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(postId) as unknown as Array<{
    id: number;
    post_id: number;
    author_id: number;
    author_name: string;
    parent_id: number | null;
    body: string;
    created_at: string;
  }>;

  const comments: Comment[] = commentRows.map((c) => ({
    id: c.id,
    postId: c.post_id,
    authorId: c.author_id,
    authorName: c.author_name,
    parentId: c.parent_id,
    body: c.body,
    createdAt: c.created_at,
  }));

  res.json({ post: mapPost(row), comments });
});

apiRouter.post('/posts', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { title, subtitle, category, content, coverImage } = req.body ?? {};

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanSubtitle = typeof subtitle === 'string' ? subtitle.trim().slice(0, 280) : '';
  const cleanCategory = typeof category === 'string' ? category.trim().slice(0, 40) : 'Essays';
  const cleanContent = typeof content === 'string' ? content.trim() : '';
  const safeImage = sanitizeImageUrl(coverImage);

  if (cleanTitle.length < 3 || cleanTitle.length > 180) {
    res.status(400).json({ error: 'Title must be between 3 and 180 characters.' });
    return;
  }
  if (!cleanCategory) {
    res.status(400).json({ error: 'Please select a category.' });
    return;
  }
  if (cleanContent.length < 20 || cleanContent.length > 50000) {
    res.status(400).json({ error: 'Essay content must be between 20 and 50,000 characters.' });
    return;
  }
  if (safeImage === null) {
    res.status(400).json({ error: 'Cover image must be a valid http/https URL or gallery plate.' });
    return;
  }

  const now = new Date().toISOString();
  const readTime = computeReadTime(cleanContent);
  const result = db
    .prepare(
      `INSERT INTO posts (author_id, title, subtitle, category, content, cover_image, read_time_minutes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      cleanTitle,
      cleanSubtitle,
      cleanCategory,
      cleanContent,
      safeImage,
      readTime,
      now,
      now
    );

  const createdRow = db
    .prepare(`${BASE_POST_SELECT} WHERE p.id = ?`)
    .get(Number(result.lastInsertRowid)) as unknown as PostRow;

  res.status(201).json({ post: mapPost(createdRow) });
});

apiRouter.put('/posts/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ error: 'Invalid post identifier.' });
    return;
  }

  const existing = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(postId) as
    | { id: number; author_id: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Essay not found.' });
    return;
  }
  if (existing.author_id !== user.id) {
    res.status(403).json({ error: 'You can only edit essays you wrote.' });
    return;
  }

  const { title, subtitle, category, content, coverImage } = req.body ?? {};
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanSubtitle = typeof subtitle === 'string' ? subtitle.trim().slice(0, 280) : '';
  const cleanCategory = typeof category === 'string' ? category.trim().slice(0, 40) : 'Essays';
  const cleanContent = typeof content === 'string' ? content.trim() : '';
  const safeImage = sanitizeImageUrl(coverImage);

  if (cleanTitle.length < 3 || cleanTitle.length > 180) {
    res.status(400).json({ error: 'Title must be between 3 and 180 characters.' });
    return;
  }
  if (!cleanCategory) {
    res.status(400).json({ error: 'Please select a category.' });
    return;
  }
  if (cleanContent.length < 20 || cleanContent.length > 50000) {
    res.status(400).json({ error: 'Essay content must be between 20 and 50,000 characters.' });
    return;
  }
  if (safeImage === null) {
    res.status(400).json({ error: 'Cover image must be a valid http/https URL or gallery plate.' });
    return;
  }

  const now = new Date().toISOString();
  const readTime = computeReadTime(cleanContent);
  db.prepare(
    `UPDATE posts
     SET title = ?, subtitle = ?, category = ?, content = ?, cover_image = ?, read_time_minutes = ?, updated_at = ?
     WHERE id = ?`
  ).run(cleanTitle, cleanSubtitle, cleanCategory, cleanContent, safeImage, readTime, now, postId);

  const updatedRow = db.prepare(`${BASE_POST_SELECT} WHERE p.id = ?`).get(postId) as unknown as PostRow;
  res.json({ post: mapPost(updatedRow) });
});

apiRouter.delete('/posts/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ error: 'Invalid post identifier.' });
    return;
  }

  const existing = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(postId) as
    | { id: number; author_id: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Essay not found.' });
    return;
  }
  if (existing.author_id !== user.id) {
    res.status(403).json({ error: 'You can only delete essays you wrote.' });
    return;
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
  res.json({ deleted: true });
});

// --- Comments Routes ---

apiRouter.post('/posts/:id/comments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ error: 'Invalid post identifier.' });
    return;
  }

  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId) as
    | { id: number }
    | undefined;
  if (!post) {
    res.status(404).json({ error: 'Essay not found.' });
    return;
  }

  const { body, parentId } = req.body ?? {};
  const cleanBody = typeof body === 'string' ? body.trim() : '';
  if (cleanBody.length < 1 || cleanBody.length > 2000) {
    res.status(400).json({ error: 'Comment must be between 1 and 2,000 characters.' });
    return;
  }

  let validatedParentId: number | null = null;
  if (parentId !== undefined && parentId !== null) {
    const parsedParent = Number(parentId);
    if (!Number.isInteger(parsedParent) || parsedParent <= 0) {
      res.status(400).json({ error: 'Invalid parent comment identifier.' });
      return;
    }
    const parentRow = db
      .prepare('SELECT id, post_id FROM comments WHERE id = ?')
      .get(parsedParent) as { id: number; post_id: number } | undefined;
    if (!parentRow || parentRow.post_id !== postId) {
      res.status(400).json({ error: 'Parent comment does not belong to this essay.' });
      return;
    }
    validatedParentId = parsedParent;
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      'INSERT INTO comments (post_id, author_id, parent_id, body, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(postId, user.id, validatedParentId, cleanBody, now);

  const comment: Comment = {
    id: Number(result.lastInsertRowid),
    postId,
    authorId: user.id,
    authorName: user.name,
    parentId: validatedParentId,
    body: cleanBody,
    createdAt: now,
  };
  res.status(201).json({ comment });
});

apiRouter.delete('/comments/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const commentId = Number(req.params.id);
  if (!Number.isInteger(commentId) || commentId <= 0) {
    res.status(400).json({ error: 'Invalid comment identifier.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT c.id, c.author_id, p.author_id AS post_author_id
       FROM comments c
       JOIN posts p ON p.id = c.post_id
       WHERE c.id = ?`
    )
    .get(commentId) as
    | { id: number; author_id: number; post_author_id: number }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Comment not found.' });
    return;
  }

  if (row.author_id !== user.id && row.post_author_id !== user.id) {
    res.status(403).json({ error: 'You do not have permission to delete this comment.' });
    return;
  }

  db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
  res.json({ deleted: true });
});
