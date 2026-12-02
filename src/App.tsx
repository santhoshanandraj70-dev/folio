import { useCallback, useEffect, useState } from 'react';
import { ArticleView } from './components/ArticleView.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { EditorView } from './components/EditorView.tsx';
import { FrontPage } from './components/FrontPage.tsx';
import { Header } from './components/Header.tsx';
import { ProfileModal } from './components/ProfileModal.tsx';
import { deletePost, fetchPosts } from './lib/api.ts';
import type { Post, User } from './types.ts';

type ViewState =
  | { type: 'home' }
  | { type: 'article'; postId: number }
  | { type: 'editor'; editingPost: Post | null };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const [view, setView] = useState<ViewState>({ type: 'home' });
  const [activeSection, setActiveSection] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'latest' | 'discussed'>('latest');

  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState<boolean>(true);
  const [postsError, setPostsError] = useState<string>('');

  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authContextMessage, setAuthContextMessage] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<'editor' | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    setPostsError('');
    try {
      const isMine = activeSection === 'mine';
      if (isMine && !user) {
        setPosts([]);
        setLoadingPosts(false);
        return;
      }
      const fetched = await fetchPosts({
        category: !isMine ? activeSection : undefined,
        authorId: isMine && user ? user.id : undefined,
        q: searchQuery,
        sort: sortOrder,
      });
      setPosts(fetched);
    } catch (err) {
      setPostsError(err instanceof Error ? err.message : 'Unable to load essays.');
    } finally {
      setLoadingPosts(false);
    }
  }, [activeSection, searchQuery, sortOrder, user]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPosts();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  function handleNavigateHome(section?: string) {
    if (section) {
      setActiveSection(section);
    }
    setView({ type: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenEditor(editingPost: Post | null = null) {
    if (!user || !token) {
      setPendingAction('editor');
      setAuthContextMessage('Sign in or create an account to publish an essay.');
      setAuthModalOpen(true);
      return;
    }
    setView({ type: 'editor', editingPost });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAuthSuccess(newToken: string, newUser: User) {
    setToken(newToken);
    setUser(newUser);
    setAuthContextMessage('');
    if (pendingAction === 'editor') {
      setPendingAction(null);
      setView({ type: 'editor', editingPost: null });
    }
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    if (activeSection === 'mine') {
      setActiveSection('All');
    }
    if (view.type === 'editor') {
      setView({ type: 'home' });
    }
  }

  function handlePostSaved(savedPost: Post, isEdit: boolean) {
    setPosts((prev) => {
      if (isEdit) {
        return prev.map((p) => (p.id === savedPost.id ? savedPost : p));
      }
      return [savedPost, ...prev];
    });
    setView({ type: 'article', postId: savedPost.id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeletePostFromList(postId: number) {
    if (!token) return;
    await deletePost(postId, token);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  function handlePostDeletedFromArticle(postId: number) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setView({ type: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleCommentCountChange(postId: number, delta: number) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, commentCount: Math.max(0, p.commentCount + delta) }
          : p
      )
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413]">
      <Header
        user={user}
        activeSection={view.type === 'home' ? activeSection : ''}
        onNavigateHome={handleNavigateHome}
        onOpenEditor={() => handleOpenEditor(null)}
        onOpenAuth={() => {
          setPendingAction(null);
          setAuthContextMessage('');
          setAuthModalOpen(true);
        }}
        onOpenProfile={() => setProfileModalOpen(true)}
        onViewMyPosts={() => {
          setActiveSection('mine');
          setView({ type: 'home' });
        }}
        onLogout={handleLogout}
      />

      <div className="flex-1">
        {view.type === 'home' ? (
          <FrontPage
            posts={posts}
            loading={loadingPosts}
            error={postsError}
            user={user}
            activeSection={activeSection}
            searchQuery={searchQuery}
            sortOrder={sortOrder}
            onSelectSection={setActiveSection}
            onSearchChange={setSearchQuery}
            onSortChange={setSortOrder}
            onOpenPost={(postId) => {
              setView({ type: 'article', postId });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onEditPost={(post) => handleOpenEditor(post)}
            onDeletePost={handleDeletePostFromList}
            onOpenEditor={() => handleOpenEditor(null)}
          />
        ) : null}

        {view.type === 'article' ? (
          <ArticleView
            postId={view.postId}
            user={user}
            token={token}
            onBack={() => handleNavigateHome()}
            onEdit={(post) => handleOpenEditor(post)}
            onDeleted={handlePostDeletedFromArticle}
            onRequireAuth={(msg) => {
              setPendingAction(null);
              setAuthContextMessage(msg);
              setAuthModalOpen(true);
            }}
            onCommentCountChange={handleCommentCountChange}
          />
        ) : null}

        {view.type === 'editor' && token ? (
          <EditorView
            initialPost={view.editingPost}
            token={token}
            onCancel={() => {
              if (view.editingPost) {
                setView({ type: 'article', postId: view.editingPost.id });
              } else {
                setView({ type: 'home' });
              }
            }}
            onSaved={handlePostSaved}
          />
        ) : null}
      </div>

      <footer className="mt-16 border-t border-stone-200 bg-[#F4F2EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-3">
            <span className="font-serif text-base font-semibold text-stone-900">Folio</span>
            <span aria-hidden="true">·</span>
            <span>Independent Essays & Reader Discourse</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigateHome('All')}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Front Page
            </button>
            <button
              type="button"
              onClick={() => handleNavigateHome('Architecture')}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Architecture
            </button>
            <button
              type="button"
              onClick={() => handleNavigateHome('Craft & Print')}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Craft & Print
            </button>
            <button
              type="button"
              onClick={() => handleOpenEditor(null)}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              {user ? 'Write Essay' : 'Contributor Sign In'}
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        contextMessage={authContextMessage}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAction(null);
        }}
        onSuccess={handleAuthSuccess}
      />

      {user && token ? (
        <ProfileModal
          isOpen={profileModalOpen}
          user={user}
          token={token}
          onClose={() => setProfileModalOpen(false)}
          onUpdated={(updatedUser) => {
            setUser(updatedUser);
            loadPosts();
          }}
        />
      ) : null}
    </div>
  );
}
