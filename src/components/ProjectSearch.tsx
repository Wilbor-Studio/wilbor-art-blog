'use client';

import { useHiveAuth } from '@/admin/HiveAuthProvider';
import { CONTROL_TAGS } from '@/lib/hive/control-tags';
import { lockPageScroll } from '@/utility/scroll-lock';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BiHash, BiSearch } from 'react-icons/bi';

/** Pede à grade (PhotoProjectsContainer) que abra um projeto pelo permlink. */
export const OPEN_PROJECT_EVENT = 'wilbor:open-project';
/** Abre a busca (a lupa do header dispara este evento). */
export const OPEN_SEARCH_EVENT = 'wilbor:open-search';

/** Campo de texto com foco: ali o "/" é digitação, não atalho. */
export function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)));
}

export type SearchPost = {
  permlink?: string
  title?: string
  tags?: string[]
  thumbnailSrc?: string
  src?: string
  type?: string
  isHidden?: boolean
};

export type SearchProject = { kind: 'project', permlink: string, title: string, tags: string[], thumb?: string };

type Result =
  | { kind: 'tag', tag: string, count: number }
  | SearchProject;

const MAX_TAGS = 6;
const MAX_PROJECTS = 30;

export function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/**
 * Um item por projeto, na ordem da grade (os posts vêm um por mídia).
 * Projetos escondidos só para o artista logado, como na grade.
 */
export function useSearchProjects(posts: SearchPost[]): SearchProject[] {
  const { isAdmin } = useHiveAuth();
  return useMemo(() => {
    const seen = new Set<string>();
    const list: SearchProject[] = [];
    for (const post of posts) {
      const permlink = post.permlink;
      if (!permlink || seen.has(permlink)) continue;
      if (post.isHidden && !isAdmin) continue;
      seen.add(permlink);
      list.push({
        kind: 'project',
        permlink,
        title: post.title || permlink,
        tags: (post.tags || []).filter(tag => !CONTROL_TAGS.has(tag)),
        thumb: post.thumbnailSrc || (post.type === 'photo' ? post.src : undefined),
      });
    }
    return list;
  }, [posts, isAdmin]);
}

/**
 * Projetos que batem com a busca (já normalizada), dos mais parecidos aos
 * menos: título que começa com a busca, depois palavra do título que começa
 * com ela, depois título que só contém; achado só pela tag fica por último.
 */
export function rankProjects(projects: SearchProject[], q: string, limit: number): SearchProject[] {
  const score = (project: SearchProject) => {
    const title = normalizeSearch(project.title);
    if (title.startsWith(q)) return 3;
    if (title.split(/[^a-z0-9]+/).some(word => word.startsWith(q))) return 2;
    if (title.includes(q)) return 1;
    if (project.tags.some(tag => normalizeSearch(tag).includes(q))) return 0;
    return -1;
  };
  return projects
    .map(project => ({ project, s: score(project) }))
    .filter(({ s }) => s >= 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map(({ project }) => project);
}

/** Tags que batem com a busca (já normalizada): as que começam com ela antes. */
export function rankTags<T extends { tag: string, count: number }>(tags: T[], q: string): T[] {
  return tags
    .filter(({ tag }) => normalizeSearch(tag).includes(q))
    .sort((a, b) =>
      Number(normalizeSearch(b.tag).startsWith(q)) - Number(normalizeSearch(a.tag).startsWith(q))
      || b.count - a.count);
}

/** O menu tem campo de busca próprio: com ele na tela, o "/" vai para lá. */
export const MENU_SEARCH_SELECTOR = '[data-menu-search]';

/**
 * Busca de projetos por nome ou tag, aberta com Ctrl+K (⌘K no Mac), com "/"
 * ou pela lupa do header.
 *
 * Projeto escolhido: a grade abre o card dele (indo para a página certa e
 * limpando o filtro, se ele estiver de fora). Tag escolhida: filtra a grade.
 * A busca ignora acentos e maiúsculas. Projetos escondidos só aparecem para
 * o artista logado, como na grade.
 */
export default function ProjectSearch({
  posts,
  tags,
  onSelectProject,
  onSelectTag,
}: {
  /** Os itens da grade (um por mídia: vários por projeto). */
  posts: SearchPost[]
  tags: { tag: string, count: number }[]
  onSelectProject: (permlink: string) => void
  onSelectTag: (tag: string) => void
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const projects = useSearchProjects(posts);

  const results = useMemo<Result[]>(() => {
    const q = normalizeSearch(query);
    if (!q) {
      return [
        ...tags.slice(0, MAX_TAGS).map(({ tag, count }) => ({ kind: 'tag' as const, tag, count })),
        ...projects.slice(0, 8),
      ];
    }
    const tagResults = rankTags(tags, q)
      .slice(0, MAX_TAGS)
      .map(({ tag, count }) => ({ kind: 'tag' as const, tag, count }));
    const projectResults = rankProjects(projects, q, MAX_PROJECTS);
    return [...tagResults, ...projectResults];
  }, [query, tags, projects]);

  // Ctrl+K / ⌘K abre e fecha; "/" também abre (fora de campos de texto).
  // Na fase de captura, antes de qualquer outro elemento, e pelo `code`
  // também (tecla física K, em qualquer layout de teclado). O navegador só
  // fica com o Ctrl+K quando a página não recebe a tecla: foco na barra de
  // endereço ou dentro de um vídeo (iframe). Para isso há a lupa do header.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isK = event.key?.toLowerCase() === 'k' || event.code === 'KeyK';
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && isK) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(current => !current);
      } else if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey
        && !isTyping(event.target) && !document.querySelector(MENU_SEARCH_SELECTOR)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpenRequest = () => setOpen(true);
    window.addEventListener('keydown', onKey, { capture: true });
    window.addEventListener(OPEN_SEARCH_EVENT, onOpenRequest);
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenRequest);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const unlock = lockPageScroll();
    // Depois de montar: o foco no input precisa do elemento na tela.
    requestAnimationFrame(() => inputRef.current?.focus());
    return unlock;
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);

  // Mantém o item ativo visível ao navegar pelas setas.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (result: Result | undefined) => {
    if (!result) return;
    setOpen(false);
    if (result.kind === 'tag') onSelectTag(result.tag);
    else onSelectProject(result.permlink);
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive(i => Math.min(i + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(i => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[active]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
  };

  if (!open) return null;

  const firstProject = results.findIndex(r => r.kind === 'project');
  const hasTags = results.length > 0 && results[0].kind === 'tag';

  const sectionLabel = (text: string) => (
    <div className="px-4 pt-3 pb-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-400 dark:text-neutral-500">
      {text}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-[12vh]"
      onMouseDown={event => {
        // Clique fora do painel fecha.
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar projetos"
        className="w-full max-w-xl overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex items-center gap-3 border-b border-neutral-200 px-4 dark:border-neutral-800">
          <BiSearch size={20} className="shrink-0 text-neutral-400" aria-hidden />
          <input
            ref={inputRef}
            // type="search": o tailwind.css estiliza input[type=text] com
            // borda, fundo e padding próprios.
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Buscar projeto ou tag…"
            aria-label="Buscar projeto ou tag"
            aria-controls="project-search-results"
            aria-activedescendant={results[active] ? `project-search-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            className="h-14 w-full min-w-0 border-0 bg-transparent font-mono text-base text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="hidden shrink-0 rounded border border-neutral-300 px-1.5 py-0.5 font-mono text-[11px] text-neutral-400 sm:inline dark:border-neutral-700">
            esc
          </kbd>
        </div>

        <div
          ref={listRef}
          id="project-search-results"
          role="listbox"
          className="max-h-[60vh] overflow-y-auto pb-2"
        >
          {results.length === 0 && (
            <p className="px-4 py-10 text-center font-mono text-sm text-neutral-400">
              Nada encontrado para “{query}”.
            </p>
          )}
          {results.map((result, index) => {
            const isActive = index === active;
            const row = [
              'flex cursor-pointer items-center gap-3 px-4 py-2.5 font-mono text-sm',
              isActive
                ? 'bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-white'
                : 'text-neutral-600 dark:text-neutral-300',
            ].join(' ');
            return (
              <div key={result.kind === 'tag' ? `tag-${result.tag}` : result.permlink}>
                {index === 0 && hasTags && sectionLabel('Tags')}
                {index === firstProject && sectionLabel('Projetos')}
                <div
                  id={`project-search-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isActive}
                  className={row}
                  onMouseMove={() => { if (!isActive) setActive(index); }}
                  onClick={() => choose(result)}
                >
                  {result.kind === 'tag' ? (
                    <>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-500 dark:bg-neutral-900">
                        <BiHash size={18} aria-hidden />
                      </span>
                      <span className="flex-1 truncate">{result.tag}</span>
                      <span className="text-xs text-neutral-400 dark:text-neutral-500">
                        {result.count === 1 ? '1 projeto' : `${result.count} projetos`}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="h-9 w-9 shrink-0 overflow-hidden rounded-md bg-neutral-100 dark:bg-neutral-900">
                        {result.thumb && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={result.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate uppercase">{result.title}</span>
                        {result.tags.length > 0 && (
                          <span className="block truncate text-xs text-neutral-400 dark:text-neutral-500">
                            {result.tags.slice(0, 4).map(tag => `#${tag}`).join(' ')}
                          </span>
                        )}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden items-center gap-4 border-t border-neutral-200 px-4 py-2 font-mono text-[11px] text-neutral-400 sm:flex dark:border-neutral-800">
          <span>↑ ↓ navegar</span>
          <span>enter abrir</span>
          <span>esc fechar</span>
        </div>
      </div>
    </div>
  );
}
