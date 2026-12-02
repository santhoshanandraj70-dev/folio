import { useEffect, useState } from 'react';
import { ArrowLeft, CornerDownRight, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import {
  createComment,
  deleteComment,
  deletePost,
  fetchPostDetail,
  formatEditorialDate,
} from '../lib/api.ts';
import type { Comment, Post, User } from '../types.ts';
import { CoverImage } from './CoverImage.tsx';
import { EssayBody } from './EssayBody.tsx';

interface ArticleViewProps {
  postId: number;
  user: User | null;
  token: string | null;
  onBack: () => void;
  onEdit: (post: Post) => void;
  onDeleted: (postId: number) => void;
  onRequireAuth: (message: string) => void;
  onCommentCountChange: (postId: number, delta: number) => void;
}

export function ArticleView({
  postId,
  user,
  token,
  onBack,
  onEdit,
  onDeleted,
  onRequireAuth,
  onCommentCountChange,
}: ArticleViewProps) {
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [confirmingDeletePost, setConfirmingDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);

  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setConfirmingDeletePost(false);

    fetchPostDetail(postId)
      .then((data) => {
        if (!active) return;
        setPost(data.post);
        setComments(data.comments);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load essay.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [postId]);

  async function handleDeletePost() {
    if (!token || !post) return;
    setDeletingPost(true);
    try {
      await deletePost(post.id, token);
      onDeleted(post.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete essay.');
      setDeletingPost(false);
    }
  }

  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuth('Sign in or create an account to post a comment.');
      return;
    }
    if (!commentBody.trim()) return;

    setCommentError('');
    setSubmittingComment(true);
    try {
      const created = await createComment(postId, { body: commentBody.trim(), parentId: null }, token);
      setComments((prev) => [...prev, created]);
      setCommentBody('');
      onCommentCountChange(postId, 1);
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleSubmitReply(e: React.FormEvent, parentId: number) {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuth('Sign in or create an account to reply.');
      return;
    }
    if (!replyBody.trim()) return;

    setCommentError('');
    setSubmittingReply(true);
    try {
      const created = await createComment(postId, { body: replyBody.trim(), parentId }, token);
      setComments((prev) => [...prev, created]);
      setReplyBody('');
      setReplyingToId(null);
      onCommentCountChange(postId, 1);
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Failed to post reply.');
    } finally {
      setSubmittingReply(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!token) return;
    try {
      const removedIds = new Set<number>([commentId]);
      comments.forEach((c) => {
        if (c.parentId === commentId) {
          removedIds.add(c.id);
        }
      });
      await deleteComment(commentId, token);
      setComments((prev) => prev.filter((c) => !removedIds.has(c.id)));
      setConfirmDeleteCommentId(null);
      onCommentCountChange(postId, -removedIds.size);
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to delete comment.');
    }
  }

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-4 w-28 bg-stone-200 rounded" />
          <div className="h-12 w-3/4 bg-stone-200 rounded" />
          <div className="h-6 w-2/3 bg-stone-200 rounded" />
          <div className="h-80 w-full bg-stone-200 rounded-xl" />
        </div>
      </main>
    );
  }

  if (error || !post) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900 mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Front Page</span>
        </button>
        <div className="p-8 bg-white border border-stone-200 rounded-xl">
          <h1 className="font-serif text-2xl font-semibold text-stone-900">Unable to load essay</h1>
          <p className="text-stone-600 mt-2">{error || 'This essay could not be found.'}</p>
        </div>
      </main>
    );
  }

  const isAuthor = user?.id === post.authorId;
  const topLevelComments = comments.filter((c) => c.parentId === null);
  const repliesByParent = new Map<number, Comment[]>();
  comments.forEach((c) => {
    if (c.parentId !== null) {
      const list = repliesByParent.get(c.parentId) ?? [];
      list.push(c);
      repliesByParent.set(c.parentId, list);
    }
  });

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-stone-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Front Page</span>
        </button>

        {isAuthor ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onEdit(post)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-stone-800 bg-white border border-stone-300 hover:border-stone-400 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Essay</span>
            </button>
            {confirmingDeletePost ? (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-md">
                <span className="text-xs font-medium text-red-900">Delete permanently?</span>
                <button
                  type="button"
                  disabled={deletingPost}
                  onClick={handleDeletePost}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                >
                  {deletingPost ? 'Deleting...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDeletePost(false)}
                  className="px-2 py-1 text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDeletePost(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {/* Article Header */}
      <article className="pt-10">
        <header className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500 tabular-nums">
            <span className="text-[#1E40AF]">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatEditorialDate(post.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{post.readTimeMinutes} min read</span>
            {post.updatedAt !== post.createdAt ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Updated {formatEditorialDate(post.updatedAt)}</span>
              </>
            ) : null}
          </div>

          <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-stone-900 [text-wrap:balance]">
            {post.title}
          </h1>

          {post.subtitle ? (
            <p className="mt-4 text-lg sm:text-xl leading-relaxed text-stone-600 max-w-3xl">
              {post.subtitle}
            </p>
          ) : null}

          <div className="mt-6 flex items-center gap-3 text-sm text-stone-700">
            <span className="font-semibold text-stone-900">By {post.authorName}</span>
            <span aria-hidden="true" className="text-stone-300">
              |
            </span>
            <a
              href="#discussion"
              className="inline-flex items-center gap-1.5 text-stone-600 hover:text-[#1E40AF] transition-colors tabular-nums"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>
                {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
              </span>
            </a>
          </div>
        </header>

        {post.coverImage ? (
          <figure className="mt-10">
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <CoverImage
                src={post.coverImage}
                alt={post.title}
                title={post.title}
                category={post.category}
                className="w-full max-h-[540px] object-cover"
              />
            </div>
            <figcaption className="mt-2.5 text-xs font-serif italic text-stone-500">
              Plate 01 — {post.title}
            </figcaption>
          </figure>
        ) : null}

        {/* Asymmetric 2-Column Reading Canvas */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-8 max-w-prose">
            <EssayBody content={post.content} />
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div className="p-6 bg-[#F4F2EC] border border-stone-200 rounded-xl">
              <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                About the Author
              </p>
              <p className="mt-2 font-serif text-xl font-semibold text-stone-900">
                {post.authorName}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                {post.authorBio || 'Contributing writer at Folio.'}
              </p>
            </div>

            <div className="p-6 bg-white border border-stone-200 rounded-xl space-y-3 text-sm">
              <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
                <span className="text-stone-500">Section</span>
                <span className="font-medium text-stone-900">{post.category}</span>
              </div>
              <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
                <span className="text-stone-500">Published</span>
                <span className="font-medium text-stone-900 tabular-nums">
                  {formatEditorialDate(post.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">Reading Time</span>
                <span className="font-medium text-stone-900 tabular-nums">
                  {post.readTimeMinutes} minutes
                </span>
              </div>
            </div>
          </aside>
        </div>
      </article>

      {/* Comment Section */}
      <section id="discussion" className="mt-16 pt-12 border-t border-stone-200 max-w-3xl">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
            Reader Discussion
          </h2>
          <span className="text-sm text-stone-500 tabular-nums">
            {comments.length} {comments.length === 1 ? 'response' : 'responses'}
          </span>
        </div>

        {/* New Comment Composer */}
        <div className="mt-6">
          {user ? (
            <form onSubmit={handleSubmitComment} className="space-y-3">
              {commentError ? (
                <div
                  role="alert"
                  className="px-4 py-2.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {commentError}
                </div>
              ) : null}
              <label htmlFor="new-comment" className="sr-only">
                Add a comment
              </label>
              <textarea
                id="new-comment"
                rows={3}
                maxLength={2000}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder={`Respond as ${user.name}...`}
                className="w-full px-4 py-3 text-sm leading-relaxed bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
              />
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-stone-400 tabular-nums">
                  {commentBody.length} / 2000
                </span>
                <button
                  type="submit"
                  disabled={submittingComment || commentBody.trim().length === 0}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                >
                  {submittingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          ) : (
            <div className="p-6 bg-[#F4F2EC] border border-stone-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-stone-900">Join the discussion</p>
                <p className="text-sm text-stone-600 mt-0.5">
                  Sign in or create an account to leave a response or reply to readers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRequireAuth('Sign in or create an account to join the discussion.')}
                className="px-4 py-2 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In to Comment
              </button>
            </div>
          )}
        </div>

        {/* Threaded Comments List */}
        <div className="mt-10 divide-y divide-stone-200">
          {topLevelComments.length === 0 ? (
            <p className="py-8 text-sm text-stone-500">
              No responses yet. Start the conversation above.
            </p>
          ) : (
            topLevelComments.map((comment) => {
              const replies = repliesByParent.get(comment.id) ?? [];
              const canDelete = user && (user.id === comment.authorId || user.id === post.authorId);

              return (
                <div key={comment.id} className="py-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
                      <span className="text-sm font-semibold text-stone-900">
                        {comment.authorName}
                      </span>
                      {comment.authorId === post.authorId ? (
                        <span className="text-[#1E40AF] font-medium">· Essay Author</span>
                      ) : null}
                      <span aria-hidden="true">·</span>
                      <span>{formatEditorialDate(comment.createdAt)}</span>
                    </div>

                    {canDelete ? (
                      confirmDeleteCommentId === comment.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCommentId(null)}
                            className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCommentId(comment.id)}
                          className="text-xs text-stone-400 hover:text-red-700 transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      )
                    ) : null}
                  </div>

                  <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-stone-800 whitespace-pre-line">
                    {comment.body}
                  </p>

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          onRequireAuth('Sign in or create an account to reply.');
                          return;
                        }
                        setReplyingToId(replyingToId === comment.id ? null : comment.id);
                        setReplyBody('');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-[#1E40AF] transition-colors cursor-pointer"
                    >
                      <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reply</span>
                    </button>
                  </div>

                  {replyingToId === comment.id ? (
                    <form
                      onSubmit={(e) => handleSubmitReply(e, comment.id)}
                      className="mt-4 pl-5 border-l border-stone-200 space-y-2.5"
                    >
                      <textarea
                        rows={2}
                        maxLength={2000}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder={`Reply to ${comment.authorName}...`}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={submittingReply || replyBody.trim().length === 0}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#141413] hover:bg-[#1E40AF] disabled:opacity-50 rounded-md cursor-pointer"
                        >
                          {submittingReply ? 'Sending...' : 'Post Reply'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId(null);
                            setReplyBody('');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {/* Nested Replies */}
                  {replies.length > 0 ? (
                    <div className="mt-5 pl-5 border-l border-stone-200 space-y-5">
                      {replies.map((reply) => {
                        const canDeleteReply =
                          user && (user.id === reply.authorId || user.id === post.authorId);

                        return (
                          <div key={reply.id}>
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
                                <span className="text-sm font-semibold text-stone-900">
                                  {reply.authorName}
                                </span>
                                {reply.authorId === post.authorId ? (
                                  <span className="text-[#1E40AF] font-medium">· Essay Author</span>
                                ) : null}
                                <span aria-hidden="true">·</span>
                                <span>{formatEditorialDate(reply.createdAt)}</span>
                              </div>

                              {canDeleteReply ? (
                                confirmDeleteCommentId === reply.id ? (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(reply.id)}
                                      className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                                    >
                                      Confirm delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCommentId(null)}
                                      className="text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCommentId(reply.id)}
                                    className="text-xs text-stone-400 hover:text-red-700 transition-colors cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                )
                              ) : null}
                            </div>
                            <p className="mt-1.5 text-sm leading-relaxed text-stone-800 whitespace-pre-line">
                              {reply.body}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
