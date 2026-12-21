'use client';

import { useHiveAuth } from '@/admin/HiveAuthProvider';
import Collapse from '@/components/Collapse';
import type { SearchPost } from '@/components/ProjectSearch';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** Quantos projetos entram quando nenhum está marcado como destaque. */
const FALLBACK_COUNT = 5;
/** Tempo de cada slide no automático. */
const AUTOPLAY_MS = 5000;
/** Depois de a pessoa mexer, o automático espera isso para voltar. */
const RESUME_AFTER_MS = 8000;
/** Quanto o mouse precisa arrastar para passar de slide. */
const DRAG_THRESHOLD = 50;

type FeaturedPost = SearchPost & { isFeatured?: boolean };
type Slide = { permlink: string; title: string; image: string };

/**
 * Projetos do banner: os marcados com a tag 'destaque' (botão "☆ Destacar"
 * do painel do artista), na ordem da grade. Sem nenhum marcado, os mais
 * recentes. Projetos escondidos ficam de fora para quem visita, e projetos
 * sem imagem de capa também (o banner é só foto).
 */
function useFeaturedSlides(posts: FeaturedPost[]): Slide[] {
  const { isAdmin } = useHiveAuth();
  return useMemo(() => {
    const seen = new Set<string>();
    const all: (Slide & { featured: boolean })[] = [];
    for (const post of posts) {
      const permlink = post.permlink;
      if (!permlink || seen.has(permlink)) continue;
      if (post.isHidden && !isAdmin) continue;
      const image = post.thumbnailSrc || (post.type === 'photo' ? post.src : undefined);
      if (!image) continue;
      seen.add(permlink);
      all.push({ permlink, title: post.title || permlink, image, featured: Boolean(post.isFeatured) });
    }
    const featured = all.filter(slide => slide.featured);
    return (featured.length > 0 ? featured : all.slice(0, FALLBACK_COUNT))
      .map(({ permlink, title, image }) => ({ permlink, title, image }));
  }, [posts, isAdmin]);
}

/**
 * Splash "PROJETOS EM DESTAQUE", logo abaixo do header.
 *
 * Passa sozinho a cada AUTOPLAY_MS e volta ao primeiro depois do último.
 * Também é interativo, com a mesma navegação do carrossel dos projetos:
 * arrastar (dedo ou mouse), clicar na metade esquerda/direita da imagem e
 * as bolinhas por cima da imagem, um pouco maiores que as do carrossel.
 * Mexer pausa o automático por RESUME_AFTER_MS; com o mouse em cima ele
 * também espera. Quem pede menos movimento no sistema não tem automático.
 *
 * "Ver projeto" chama `onOpenProject`, que abre a seção Projetos e o card.
 *
 * Retrátil pela faixa do header (a da logo), como a grade era antes:
 * `open` vem de fora. Fechado, o automático para.
 */
export default function FeaturedBanner({
  posts,
  open,
  onOpenProject,
}: {
  posts: FeaturedPost[];
  open: boolean;
  onOpenProject: (permlink: string) => void;
}) {
  const slides = useFeaturedSlides(posts);
  const openRef = useRef(open);
  openRef.current = open;
  const count = slides.length;
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [current, setCurrent] = useState(0);
  const currentRef = useRef(0);
  currentRef.current = current;

  // Pausas do automático: até quando a interação segura, e mouse em cima.
  const pausedUntil = useRef(0);
  const hovering = useRef(false);
  const holdAutoplay = () => { pausedUntil.current = Date.now() + RESUME_AFTER_MS; };

  const scrollToIndex = useCallback((index: number, smooth = true) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== currentRef.current && index >= 0 && index < count) setCurrent(index);
  };

  // Automático.
  useEffect(() => {
    if (count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (!openRef.current || hovering.current || Date.now() < pausedUntil.current || document.hidden) return;
      scrollToIndex((currentRef.current + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, scrollToIndex]);

  // Mantém o slide atual alinhado quando a largura muda (girar o celular).
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      scrollToIndex(currentRef.current, false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollToIndex]);

  const go = (step: number) => {
    const next = Math.min(count - 1, Math.max(0, current + step));
    if (next !== current) scrollToIndex(next);
  };

  // Arrastar com o mouse (no toque a rolagem nativa já acompanha o dedo).
  const drag = useRef({ active: false, moved: false, startX: 0, startScroll: 0, dx: 0 });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    holdAutoplay();
    const el = scrollerRef.current;
    if (!el || count < 2 || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag.current = { active: true, moved: false, startX: event.clientX, startScroll: el.scrollLeft, dx: 0 };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el) return;
    const state = drag.current;
    if (state.active) {
      state.dx = event.clientX - state.startX;
      if (!state.moved && Math.abs(state.dx) > 5) {
        state.moved = true;
        el.setPointerCapture(event.pointerId);
        el.style.scrollSnapType = 'none';
        el.style.cursor = 'grabbing';
      }
      if (state.moved) el.scrollLeft = state.startScroll - state.dx;
      return;
    }
    if (event.pointerType !== 'mouse' || count < 2) return;
    const rect = el.getBoundingClientRect();
    const left = event.clientX - rect.left < rect.width / 2;
    el.style.cursor = (left ? current > 0 : current < count - 1) ? 'pointer' : '';
  };

  const endDrag = () => {
    const el = scrollerRef.current;
    const state = drag.current;
    if (!el || !state.active) return;
    state.active = false;
    if (!state.moved) return;
    el.style.scrollSnapType = 'x mandatory';
    el.style.cursor = '';
    const step = state.dx <= -DRAG_THRESHOLD ? 1 : state.dx >= DRAG_THRESHOLD ? -1 : 0;
    scrollToIndex(Math.min(count - 1, Math.max(0, current + step)));
  };

  // Clique/toque: metade esquerda volta, metade direita avança. Depois de
  // um arraste, o clique que o navegador dispara ao soltar é ignorado.
  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || count < 2) return;
    if (drag.current.moved) {
      drag.current.moved = false;
      return;
    }
    holdAutoplay();
    const rect = el.getBoundingClientRect();
    go(event.clientX - rect.left < rect.width / 2 ? -1 : 1);
  };

  if (count === 0) return null;
  const slide = slides[Math.min(current, count - 1)];

  return (
    <section id="destaques" className="w-full bg-black">
      {/* id medido por useFillViewportBands (a altura do banner aberto sai
          da conta das faixas; fechado, é zero) e controlado pelo header. */}
      <Collapse id="featured-banner" open={open} keepMounted>
    <div
      aria-roledescription="carrossel"
      aria-label="Projetos em destaque"
      className="relative w-full overflow-hidden bg-black"
      onMouseEnter={() => { hovering.current = true; }}
      onMouseLeave={() => {
        hovering.current = false;
        if (!drag.current.active && scrollerRef.current) scrollerRef.current.style.cursor = '';
      }}
    >
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onTouchStart={holdAutoplay}
        className="carousel-scroller flex aspect-video max-h-[65vh] w-full overflow-x-auto overflow-y-hidden"
        style={{
          scrollSnapType: 'x mandatory',
          overscrollBehaviorX: 'contain',
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {slides.map((item, idx) => (
          <div
            key={item.permlink}
            className="relative h-full w-full shrink-0"
            style={{ flex: '0 0 100%', scrollSnapAlign: 'center', scrollSnapStop: 'always' }}
            aria-hidden={idx !== current}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={item.title}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              className="block h-full w-full select-none object-cover"
            />
          </div>
        ))}
      </div>

      {/* Escurece a base da foto para o título e as bolinhas aparecerem. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

      {/* Título na mesma coluna das seções, alinhado com o resto do site. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-14 px-4 sm:bottom-16 sm:px-8 md:px-12">
        <div className="mx-auto w-full max-w-4xl text-left text-white">
          <h2 className="text-2xl font-extrabold uppercase leading-tight tracking-[0.02em] sm:text-4xl">
            {slide.title}
          </h2>
          <button
            type="button"
            onClick={event => {
              event.stopPropagation();
              onOpenProject(slide.permlink);
            }}
            className={[
              // O tailwind.css dá borda, fundo e padding a todo <button>.
              'contact-button pointer-events-auto mt-4 inline-flex items-center gap-2',
              'border border-white bg-black/40 px-4 py-2 text-white',
              'font-mono text-[11px] uppercase tracking-wider',
            ].join(' ')}
          >
            Ver projeto
          </button>
        </div>
      </div>

      {count > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-3 sm:bottom-5">
          {slides.map((item, idx) => (
            <button
              key={item.permlink}
              type="button"
              onClick={event => {
                event.stopPropagation();
                holdAutoplay();
                scrollToIndex(idx);
              }}
              aria-label={`Ir para ${item.title}`}
              aria-current={idx === current}
              className="pointer-events-auto rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{
                // Um pouco maiores que as do carrossel dos projetos (13px).
                width: 16,
                height: 16,
                padding: 0,
                border: 0,
                background: idx === current ? '#ef4444' : 'rgba(255,255,255,0.45)',
              }}
            />
          ))}
        </div>
      )}
    </div>
      </Collapse>
    </section>
  );
}
