interface EssayBodyProps {
  content: string;
}

export function EssayBody({ content }: EssayBodyProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  let renderedFirstParagraph = false;

  return (
    <div className="space-y-6 text-[16px] sm:text-[17px] leading-[1.8] text-stone-800">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="font-serif text-2xl sm:text-[28px] font-semibold tracking-tight text-stone-900 pt-4 pb-1"
            >
              {block.slice(3).trim()}
            </h2>
          );
        }

        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={index}
              className="my-8 py-6 border-y border-stone-200 font-serif italic text-xl sm:text-2xl leading-relaxed text-stone-900"
            >
              {block.slice(2).trim()}
            </blockquote>
          );
        }

        const isOpeningParagraph = !renderedFirstParagraph;
        renderedFirstParagraph = true;

        return (
          <p
            key={index}
            className={
              isOpeningParagraph
                ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-stone-900'
                : undefined
            }
          >
            {block}
          </p>
        );
      })}
    </div>
  );
}
