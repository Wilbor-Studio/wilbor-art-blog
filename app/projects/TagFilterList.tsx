"use client";
import ShareTagButton from '@/components/ShareTagButton';
import {
  isTyping,
  normalizeSearch,
  rankProjects,
  rankTags,
  SearchPost,
  useSearchProjects,
} from '@/components/ProjectSearch';
import { clsx } from 'clsx/lite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BiCheck, BiSearch, BiX } from 'react-icons/bi';

const MAX_PROJECTS = 6;

/**
 * Parte de filtro do menu (desktop e celular): um título que diz que é
 * filtro, um campo para achar projeto ou tag, e as tags como etiquetas de
 * preço (pretas, com a ponta e o furo do barbante; marcada = vermelha, com
 * ✓) com a quantidade de projetos de cada uma.
 *
 * O campo filtra ali mesmo, sem abrir outra tela: as etiquetas que não
 * batem somem e, acima delas, aparecem os projetos pelo nome (tocar abre o
 * card). "/" leva o foco para o campo enquanto o menu está aberto.
 */
export default function TagFilterList({
  tags,
  tagCounts,
  selectedTags,
  onToggle,
  onClear,
  posts,
  onSelectProject,
}: {
  tags: string[];
  /** Projetos visíveis por tag; sem ele, as etiquetas saem sem número. */
  tagCounts?: Record<string, number>;
  selectedTags: string[];
  onToggle: (tag: string) => void;
  onClear: () => void;
  /** Itens da grade, para achar projetos pelo nome (só na página principal). */
  posts?: SearchPost[];
  /** Abre o card de um projeto (e fecha o menu). */
  onSelectProject?: (permlink: string) => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const projects = useSearchProjects(posts ?? []);
  const q = normalizeSearch(query);

  const visibleTags = useMemo(() => {
    if (!q) return tags;
    const ranked = rankTags(tags.map(tag => ({ tag, count: tagCounts?.[tag] ?? 0 })), q);
    return ranked.map(({ tag }) => tag);
  }, [tags, tagCounts, q]);

  const foundProjects = useMemo(
    () => (q && onSelectProject ? rankProjects(projects, q, MAX_PROJECTS) : []),
    [projects, q, onSelectProject],
  );

  // "/" com o menu aberto: foco no campo (a busca do Ctrl+K deixa passar).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (tags.length === 0) return null;

  const nothingFound = q && visibleTags.length === 0 && foundProjects.length === 0;

  return (
    <section
      aria-labelledby="tag-filter-title"
      className="mt-4 border-t border-gray-200 pt-6 dark:border-neutral-700"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
        <h2
          id="tag-filter-title"
          className="font-mono text-xs uppercase tracking-[0.18em] text-gray-500 dark:text-neutral-400"
        >
          Filtrar projetos
        </h2>
        {selectedTags.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-0 border-0 bg-transparent p-0 font-mono text-xs text-gray-500 shadow-none hover:underline dark:text-neutral-400"
          >
            limpar
          </button>
        )}
      </div>

      {/* Campo de busca: data-menu-search avisa a busca do Ctrl+K que o "/"
          é daqui enquanto o menu está aberto. */}
      <label
        data-menu-search=""
        className={clsx(
          'mb-4 flex h-10 items-center gap-2 rounded-md border px-3',
          'border-gray-300 bg-white dark:border-neutral-700 dark:bg-neutral-950',
          'focus-within:border-neutral-900 dark:focus-within:border-neutral-400',
        )}
      >
        <BiSearch aria-hidden size={18} className="shrink-0 text-gray-400 dark:text-neutral-500" />
        <input
          ref={inputRef}
          // type="search": o tailwind.css estiliza input[type=text] com
          // borda, fundo e padding próprios.
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape' && query) {
              event.stopPropagation();
              setQuery('');
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (foundProjects[0]) onSelectProject?.(foundProjects[0].permlink);
              else if (visibleTags[0]) onToggle(visibleTags[0]);
            }
          }}
          placeholder={onSelectProject ? 'Projeto ou tag' : 'Buscar tag'}
          aria-label={onSelectProject ? 'Buscar projeto ou tag' : 'Buscar tag'}
          autoComplete="off"
          spellCheck={false}
          className={clsx(
            'h-full w-full min-w-0 border-0 bg-transparent p-0 font-mono text-sm outline-none',
            'text-gray-900 placeholder:text-gray-400 dark:text-neutral-100 dark:placeholder:text-neutral-500',
            '[&::-webkit-search-cancel-button]:hidden',
          )}
        />
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(''); inputRef.current?.focus(); }}
            aria-label="Limpar busca"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded border-0 bg-transparent p-0 text-gray-400 shadow-none hover:text-gray-700 dark:hover:text-neutral-200"
          >
            <BiX size={18} aria-hidden />
          </button>
        )}
      </label>

      {foundProjects.length > 0 && (
        <ul className="mb-4 flex flex-col">
          {foundProjects.map(project => (
            <li key={project.permlink}>
              <button
                type="button"
                onClick={() => onSelectProject?.(project.permlink)}
                className={clsx(
                  'flex w-full items-center gap-3 rounded-md border-0 bg-transparent px-1 py-1.5 text-left shadow-none',
                  'font-mono text-sm text-gray-800 hover:bg-gray-100 dark:text-neutral-100 dark:hover:bg-neutral-800',
                )}
              >
                <span className="h-9 w-9 shrink-0 overflow-hidden rounded bg-gray-100 dark:bg-neutral-800">
                  {project.thumb && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={project.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate uppercase">{project.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {nothingFound && (
        <p className="mb-4 px-1 font-mono text-sm text-gray-500 dark:text-neutral-400">
          Nada encontrado para “{query.trim()}”.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {visibleTags.map(tag => {
          const selected = selectedTags.includes(tag);
          const count = tagCounts?.[tag];
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onToggle(tag)}
              aria-pressed={selected}
              title={selected ? `Tirar o filtro ${tag}` : `Filtrar por ${tag}`}
              // Etiqueta de preço: a ponta à esquerda vem do clip-path.
              style={{ clipPath: 'polygon(12px 0, 100% 0, 100% 100%, 12px 100%, 0 50%)' }}
              className={clsx(
                'relative inline-flex min-h-[40px] items-center gap-2 rounded-r-[3px] border-0 py-0 pl-6 pr-3',
                'font-mono text-sm shadow-none transition-colors touch-manipulation',
                selected
                  ? 'bg-[#c03131] text-white'
                  : 'bg-neutral-950 text-white hover:bg-neutral-700 dark:bg-black dark:hover:bg-neutral-700',
              )}
            >
              {/* O furo do barbante, na cor do fundo do menu. */}
              <span
                aria-hidden
                className="absolute left-[9px] top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-white dark:bg-neutral-900"
              />
              {selected && <BiCheck aria-hidden="true" size={16} className="-ml-1" />}
              {tag}
              {count !== undefined && (
                // O número fica separado, como o preço na etiqueta.
                <span className="border-l border-white/25 pl-2 text-xs text-white/60">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Compartilhar o portfólio das tags marcadas com um cliente */}
      {selectedTags.length > 0 && (
        <div className="mt-5">
          <ShareTagButton tags={selectedTags} />
        </div>
      )}
    </section>
  );
}
