import { useState } from 'react';
import { ArrowLeft, Eye, Heading2, PenLine, Quote } from 'lucide-react';
import { CATEGORIES, CURATED_PLATES, createPost, updatePost } from '../lib/api.ts';
import type { Post } from '../types.ts';
import { CoverImage } from './CoverImage.tsx';
import { EssayBody } from './EssayBody.tsx';

interface EditorViewProps {
  initialPost?: Post | null;
  token: string;
  onCancel: () => void;
  onSaved: (post: Post, isEdit: boolean) => void;
}

export function EditorView({
  initialPost,
  token,
  onCancel,
  onSaved,
}: EditorViewProps) {
  const isEdit = Boolean(initialPost);
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? '');
  const [category, setCategory] = useState(initialPost?.category ?? CATEGORIES[0]);
  const [coverImage, setCoverImage] = useState(initialPost?.coverImage ?? '');
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [previewMode, setPreviewMode] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const estMinutes = Math.max(1, Math.ceil(wordCount / 210));

  function appendMarkup(snippet: string) {
    setContent((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed}\n\n${snippet}` : snippet;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title,
        subtitle,
        category,
        content,
        coverImage,
      };
      const saved = isEdit && initialPost
        ? await updatePost(initialPost.id, payload, token)
        : await createPost(payload, token);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save essay.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Cancel</span>
        </button>

        <div className="flex items-center gap-4">
          <span className="text-xs text-stone-500 tabular-nums">
            {wordCount} words · {estMinutes} min read
          </span>
          <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                !previewMode ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Write</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                previewMode ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview</span>
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {error}
        </div>
      ) : null}

      {previewMode ? (
        <div className="mt-10 bg-white border border-stone-200 rounded-xl p-6 sm:p-10">
          <div className="text-xs font-medium text-stone-500">
            <span className="text-[#1E40AF]">{category}</span>
            <span className="mx-2">·</span>
            <span className="tabular-nums">{estMinutes} min read</span>
          </div>
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 [text-wrap:balance]">
            {title.trim() || 'Untitled Essay'}
          </h1>
          {subtitle.trim() ? (
            <p className="mt-3 text-lg text-stone-600 leading-relaxed">{subtitle}</p>
          ) : null}
          {coverImage.trim() ? (
            <div className="mt-8 overflow-hidden rounded-xl border border-stone-200">
              <CoverImage
                src={coverImage}
                alt={title || 'Cover preview'}
                title={title}
                category={category}
                className="w-full max-h-[420px] object-cover"
              />
            </div>
          ) : null}
          <div className="mt-8 max-w-prose">
            {content.trim() ? (
              <EssayBody content={content} />
            ) : (
              <p className="text-stone-400 italic">Your essay prose will appear here.</p>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="post-title" className="block text-sm font-medium text-stone-800 mb-1.5">
                Headline
              </label>
              <input
                id="post-title"
                type="text"
                required
                minLength={3}
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A clear, memorable essay title..."
                className="w-full px-4 py-3 font-serif text-xl bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
              />
            </div>

            <div>
              <label
                htmlFor="post-category"
                className="block text-sm font-medium text-stone-800 mb-1.5"
              >
                Section
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-3 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="post-subtitle" className="block text-sm font-medium text-stone-800 mb-1.5">
              Editorial Deck <span className="text-stone-400 font-normal">(optional summary)</span>
            </label>
            <input
              id="post-subtitle"
              type="text"
              maxLength={280}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="A brief one-sentence introduction displayed below the headline..."
              className="w-full px-4 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="post-cover" className="block text-sm font-medium text-stone-800">
                Cover Plate <span className="text-stone-400 font-normal">(optional)</span>
              </label>
              {coverImage ? (
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  className="text-xs font-medium text-stone-500 hover:text-stone-900 cursor-pointer"
                >
                  Use typography-only layout
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
              {CURATED_PLATES.map((plate) => {
                const selected = coverImage === plate.url;
                return (
                  <button
                    key={plate.url}
                    type="button"
                    onClick={() => setCoverImage(selected ? '' : plate.url)}
                    className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      selected
                        ? 'border-[#1E40AF] ring-2 ring-[#1E40AF]/25'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <img
                      src={plate.url}
                      alt={plate.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-20 object-cover"
                    />
                    <p className="px-2.5 py-1.5 text-xs font-medium text-stone-700 truncate bg-white">
                      {plate.label}
                    </p>
                  </button>
                );
              })}
            </div>

            <input
              id="post-cover"
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="Or paste an https:// image URL..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="post-content" className="block text-sm font-medium text-stone-800">
                Essay Prose
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => appendMarkup('## Section Heading')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:border-stone-400 rounded cursor-pointer"
                >
                  <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Heading</span>
                </button>
                <button
                  type="button"
                  onClick={() => appendMarkup('> Add a highlighted pull quote here.')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:border-stone-400 rounded cursor-pointer"
                >
                  <Quote className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pull Quote</span>
                </button>
              </div>
            </div>
            <textarea
              id="post-content"
              required
              minLength={20}
              rows={14}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your essay in clean paragraphs. Separate sections with ## Subheading or > Pull Quote..."
              className="w-full px-4 py-3.5 text-base leading-relaxed bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium text-stone-700 hover:text-stone-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving
                ? isEdit
                  ? 'Saving Changes...'
                  : 'Publishing...'
                : isEdit
                  ? 'Save Changes'
                  : 'Publish Essay'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
