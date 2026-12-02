import { ArrowRight, MessageSquare, Pencil, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, formatEditorialDate } from '../lib/api.ts';
import type { Post, User } from '../types.ts';
import { CoverImage } from './CoverImage.tsx';

interface FrontPageProps {
  posts: Post[];
  loading: boolean;
  error: string;
  user: User | null;
  activeSection: string;
  searchQuery: string;
  sortOrder: 'latest' | 'discussed';
  onSelectSection: (section: string) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: 'latest' | 'discussed') => void;
  onOpenPost: (postId: number) => void;
  onEditPost: (post: Post) => void;
  onDeletePost: (postId: number) => Promise<void>;
  onOpenEditor: () => void;
}

export function FrontPage({
  posts,
  loading,
  error,
  user,
  activeSection,
  searchQuery,
  sortOrder,
  onSelectSection,
  onSearchChange,
  onSortChange,
  onOpenPost,
  onEditPost,
  onDeletePost,
  onOpenEditor,
}: FrontPageProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const isDefaultFrontPage =
    activeSection === 'All' && searchQuery.trim() === '' && sortOrder === 'latest';

  const leadPost = isDefaultFrontPage && posts.length > 0 ? posts[0] : null;
  const remainingPosts = leadPost ? posts.slice(1) : posts;
  const featuredVisualPosts = isDefaultFrontPage
    ? remainingPosts.filter((p) => Boolean(p.coverImage)).slice(0, 3)
    : [];
  const featuredIds = new Set(featuredVisualPosts.map((p) => p.id));
  const archivePosts = remainingPosts.filter((p) => !featuredIds.has(p.id));

  async function handleInlineDelete(postId: number) {
    setDeletingId(postId);
    try {
      await onDeletePost(postId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Tier 1: Lead Story Split Hero (when on Front Page) */}
      {leadPost ? (
        <section className="pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <button
                type="button"
                onClick={() => onOpenPost(leadPost.id)}
                className="block w-full h-full text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]"
              >
                <CoverImage
                  src={leadPost.coverImage}
                  alt={leadPost.title}
                  title={leadPost.title}
                  category={leadPost.category}
                  className="w-full aspect-[16/10] lg:h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                />
              </button>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between py-1">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500 tabular-nums">
                  <span className="text-[#1E40AF]">{leadPost.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatEditorialDate(leadPost.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadPost.readTimeMinutes} min read</span>
                </div>

                <h1 className="mt-4 font-serif text-3xl sm:text-[42px] font-semibold tracking-tight leading-[1.12] text-stone-900 [text-wrap:balance]">
                  <button
                    type="button"
                    onClick={() => onOpenPost(leadPost.id)}
                    className="text-left hover:text-[#1E40AF] transition-colors cursor-pointer"
                  >
                    {leadPost.title}
                  </button>
                </h1>

                {leadPost.subtitle ? (
                  <p className="mt-4 text-base sm:text-lg leading-relaxed text-stone-600">
                    {leadPost.subtitle}
                  </p>
                ) : null}
              </div>

              <div className="mt-8 pt-6 border-t border-stone-200 flex items-center justify-between gap-4">
                <div className="text-sm">
                  <p className="font-semibold text-stone-900">{leadPost.authorName}</p>
                  <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                    {leadPost.commentCount}{' '}
                    {leadPost.commentCount === 1 ? 'reader comment' : 'reader comments'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPost(leadPost.id)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900 hover:text-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Read Essay</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="pb-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#1E40AF]">
                {activeSection === 'mine' ? 'Author Workspace' : 'Section Archive'}
              </p>
              <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-stone-900">
                {activeSection === 'mine'
                  ? 'My Published Essays'
                  : activeSection === 'All'
                    ? 'All Essays'
                    : activeSection}
              </h1>
            </div>
            {activeSection === 'mine' && user ? (
              <button
                type="button"
                onClick={onOpenEditor}
                className="px-4 py-2 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                New Essay
              </button>
            ) : null}
          </div>
        </section>
      )}

      {/* Filter, Search & Sort Toolbar */}
      <section
        aria-label="Filter and search essays"
        className="py-4 border-y border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-1 p-1 bg-stone-200/60 rounded-lg overflow-x-auto">
          {['All', ...CATEGORIES].map((cat) => {
            const selected = activeSection === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectSection(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {cat === 'All' ? 'All Essays' : cat}
              </button>
            );
          })}
          {user ? (
            <button
              type="button"
              onClick={() => onSelectSection('mine')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'mine'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              My Essays
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search essays or authors..."
              aria-label="Search essays or authors"
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-200/60 rounded-lg">
            <button
              type="button"
              onClick={() => onSortChange('latest')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortOrder === 'latest'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Latest
            </button>
            <button
              type="button"
              onClick={() => onSortChange('discussed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortOrder === 'discussed'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Most Discussed
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="mt-8 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse space-y-3">
              <div className="aspect-[4/3] bg-stone-200 rounded-xl" />
              <div className="h-4 w-1/3 bg-stone-200 rounded" />
              <div className="h-6 w-5/6 bg-stone-200 rounded" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-12 p-10 text-center bg-white border border-stone-200 rounded-xl">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">No essays match</h2>
          <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
            {activeSection === 'mine'
              ? 'You have not published any essays yet. Start your first draft whenever you are ready.'
              : 'Try adjusting your search keywords or switching to another editorial section.'}
          </p>
          {activeSection === 'mine' ? (
            <button
              type="button"
              onClick={onOpenEditor}
              className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              Write Your First Essay
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {/* Tier 2: Secondary Featured Grid */}
          {featuredVisualPosts.length > 0 ? (
            <section className="mt-12">
              <div className="flex items-baseline justify-between mb-6">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  Featured Dispatches
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {featuredVisualPosts.map((post) => (
                  <article key={post.id} className="flex flex-col justify-between group">
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenPost(post.id)}
                        className="block w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]"
                      >
                        <CoverImage
                          src={post.coverImage}
                          alt={post.title}
                          title={post.title}
                          category={post.category}
                          className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </button>

                      <div className="mt-4 flex items-center gap-2 text-xs font-medium text-stone-500 tabular-nums">
                        <span className="text-[#1E40AF]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.readTimeMinutes} min read</span>
                      </div>

                      <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-stone-900">
                        <button
                          type="button"
                          onClick={() => onOpenPost(post.id)}
                          className="text-left hover:text-[#1E40AF] transition-colors cursor-pointer"
                        >
                          {post.title}
                        </button>
                      </h3>

                      {post.subtitle ? (
                        <p className="mt-2 text-sm leading-relaxed text-stone-600 line-clamp-2">
                          {post.subtitle}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500 tabular-nums">
                      <span className="font-medium text-stone-800">{post.authorName}</span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{post.commentCount}</span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {/* Tier 3: Editorial Archive & Monograph List */}
          {archivePosts.length > 0 ? (
            <section className="mt-14">
              {isDefaultFrontPage ? (
                <div className="flex items-baseline justify-between pb-4 border-b border-stone-200">
                  <h2 className="font-serif text-2xl font-semibold text-stone-900">
                    Monographs & Archive
                  </h2>
                  <span className="text-xs text-stone-500 tabular-nums">
                    {archivePosts.length} {archivePosts.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
              ) : null}

              <div className="divide-y divide-stone-200">
                {archivePosts.map((post) => {
                  const isOwner = user?.id === post.authorId;
                  return (
                    <article
                      key={post.id}
                      className="py-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                    >
                      <div className="md:col-span-3 text-xs text-stone-500 space-y-1 tabular-nums pt-1">
                        <p className="font-medium text-[#1E40AF]">{post.category}</p>
                        <p>{formatEditorialDate(post.createdAt)}</p>
                        <p>{post.readTimeMinutes} min read</p>
                      </div>

                      <div className={post.coverImage ? 'md:col-span-6' : 'md:col-span-9'}>
                        <h3 className="font-serif text-2xl font-semibold leading-snug text-stone-900">
                          <button
                            type="button"
                            onClick={() => onOpenPost(post.id)}
                            className="text-left hover:text-[#1E40AF] transition-colors cursor-pointer"
                          >
                            {post.title}
                          </button>
                        </h3>
                        {post.subtitle ? (
                          <p className="mt-2 text-sm sm:text-base leading-relaxed text-stone-600">
                            {post.subtitle}
                          </p>
                        ) : null}

                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-stone-500 tabular-nums">
                          <span className="font-semibold text-stone-800">By {post.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onOpenPost(post.id)}
                            className="inline-flex items-center gap-1 hover:text-[#1E40AF] cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {post.commentCount}{' '}
                              {post.commentCount === 1 ? 'comment' : 'comments'}
                            </span>
                          </button>

                          {isOwner ? (
                            <div className="flex items-center gap-3 ml-auto">
                              <button
                                type="button"
                                onClick={() => onEditPost(post)}
                                className="inline-flex items-center gap-1 font-medium text-stone-700 hover:text-[#1E40AF] cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              {confirmDeleteId === post.id ? (
                                <span className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={deletingId === post.id}
                                    onClick={() => handleInlineDelete(post.id)}
                                    className="font-semibold text-red-700 hover:underline cursor-pointer"
                                  >
                                    {deletingId === post.id ? 'Deleting...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-stone-500 hover:text-stone-800 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(post.id)}
                                  className="inline-flex items-center gap-1 font-medium text-red-700 hover:text-red-800 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {post.coverImage ? (
                        <div className="md:col-span-3">
                          <button
                            type="button"
                            onClick={() => onOpenPost(post.id)}
                            className="block w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-100 cursor-pointer"
                          >
                            <CoverImage
                              src={post.coverImage}
                              alt={post.title}
                              title={post.title}
                              category={post.category}
                              className="w-full aspect-[4/3] object-cover"
                            />
                          </button>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
