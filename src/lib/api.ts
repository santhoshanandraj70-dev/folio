import type { AuthResponse, Comment, Post, User } from '../types.ts';

export const CATEGORIES = [
  'Architecture',
  'Craft & Print',
  'Field Notes',
  'Design',
  'Essays',
] as const;

export const CURATED_PLATES = [
  {
    label: 'Civic Daylight Library',
    url: '/src/assets/images/lead_architecture_essay_1796185103325.jpg',
  },
  {
    label: 'Oak Letterpress Workbench',
    url: '/src/assets/images/essay_craft_typography_1796185104004.jpg',
  },
  {
    label: 'North Atlantic Headlands',
    url: '/src/assets/images/essay_coastal_fieldnotes_1796185104522.jpg',
  },
  {
    label: 'Northern Ceramic Studio',
    url: '/src/assets/images/essay_ceramic_studio_1796185104199.jpg',
  },
] as const;

export function formatEditorialDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
  bio?: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProfile(
  payload: { name: string; bio: string },
  token: string
): Promise<{ user: User }> {
  return apiRequest<{ user: User }>(
    '/api/auth/me',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function fetchPosts(params?: {
  category?: string;
  q?: string;
  authorId?: number;
  sort?: 'latest' | 'discussed';
}): Promise<Post[]> {
  const search = new URLSearchParams();
  if (params?.category && params.category !== 'All') {
    search.set('category', params.category);
  }
  if (params?.q && params.q.trim()) {
    search.set('q', params.q.trim());
  }
  if (params?.authorId) {
    search.set('authorId', String(params.authorId));
  }
  if (params?.sort) {
    search.set('sort', params.sort);
  }
  const queryString = search.toString();
  const data = await apiRequest<{ posts: Post[] }>(
    `/api/posts${queryString ? `?${queryString}` : ''}`
  );
  return data.posts;
}

export async function fetchPostDetail(
  postId: number
): Promise<{ post: Post; comments: Comment[] }> {
  return apiRequest<{ post: Post; comments: Comment[] }>(`/api/posts/${postId}`);
}

export async function createPost(
  payload: {
    title: string;
    subtitle: string;
    category: string;
    content: string;
    coverImage: string;
  },
  token: string
): Promise<Post> {
  const data = await apiRequest<{ post: Post }>(
    '/api/posts',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return data.post;
}

export async function updatePost(
  postId: number,
  payload: {
    title: string;
    subtitle: string;
    category: string;
    content: string;
    coverImage: string;
  },
  token: string
): Promise<Post> {
  const data = await apiRequest<{ post: Post }>(
    `/api/posts/${postId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    token
  );
  return data.post;
}

export async function deletePost(postId: number, token: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(
    `/api/posts/${postId}`,
    {
      method: 'DELETE',
    },
    token
  );
}

export async function createComment(
  postId: number,
  payload: { body: string; parentId?: number | null },
  token: string
): Promise<Comment> {
  const data = await apiRequest<{ comment: Comment }>(
    `/api/posts/${postId}/comments`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return data.comment;
}

export async function deleteComment(commentId: number, token: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(
    `/api/comments/${commentId}`,
    {
      method: 'DELETE',
    },
    token
  );
}
