export interface User {
  id: number;
  name: string;
  email: string;
  bio: string;
  createdAt: string;
}

export interface Post {
  id: number;
  authorId: number;
  authorName: string;
  authorBio: string;
  title: string;
  subtitle: string;
  category: string;
  content: string;
  coverImage: string;
  readTimeMinutes: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: number;
  postId: number;
  authorId: number;
  authorName: string;
  parentId: number | null;
  body: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
