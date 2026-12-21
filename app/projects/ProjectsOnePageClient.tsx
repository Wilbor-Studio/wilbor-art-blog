'use client';

import ViewSwitcher, { SwitcherSelection } from '@/app/ViewSwitcher';
import About from '@/app/about/page';
import { PATH_GRID } from '@/app/paths';
import Collapse from '@/components/Collapse';
import CollapsibleSection from '@/components/CollapsibleSection';
import FeaturedBanner from '@/components/FeaturedBanner';
import { TEXT_SECTION_INNER, TEXT_SECTION_SHELL } from '@/components/textSection';
import useFillViewportBands from '@/components/useFillViewportBands';
import { readTagsFromParams, writeTagsToUrl } from '@/utility/tag-filter';
import ExhibitionsContent from '@/components/ExhibitionsContent';
import PartnersContent from '@/components/PartnersContent';
import SoundContent from '@/components/SoundContent';
import ScrollReveal from '@/components/ScrollReveal';
import ClosedBandsShimmer from '@/components/ClosedBandsShimmer';
import ProjectSearch, { OPEN_PROJECT_EVENT } from '@/components/ProjectSearch';
import { useRouter, useSearchParams } from 'next/navigation';
import { memo, useCallback, useEffect, useState } from 'react';
import ProjectsClient from './ProjectsClient';

const MemoizedProjectsClient = memo(ProjectsClient);
const MemoizedAbout = memo(About);
const MemoizedExhibitionsContent = memo(ExhibitionsContent);
const MemoizedPartnersContent = memo(PartnersContent);

export default function ProjectsOnePageClient({ projectsProps }: { projectsProps: any }) {
  const [activeSection, setActiveSection] = useState<SwitcherSelection>('destaques');
  // Tags marcadas no filtro (várias; ver utility/tag-filter).
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  // A grade fica na seção PROJETOS, abaixo do banner de destaques, e
  // começa fechada como as outras seções. Abre pela faixa dela, pelo "ver
  // projeto" do banner, ao escolher uma tag, ao chegar por link de projeto
  // ou ao tocar em "PROJETOS" no menu.
  const [projectsOpen, setProjectsOpen] = useState(false);
  // Com tudo fechado, as faixas das seções dividem a altura da tela.
  useFillViewportBands();
  // Banner de destaques: começa aberto e recolhe/abre pelo toque na faixa
  // do header (a da logo), como a grade fazia antes.
  const [featuredOpen, setFeaturedOpen] = useState(true);
  const toggleFeatured = useCallback(() => {
    setFeaturedOpen(open => !open);
    // Volta ao topo para a pessoa ver o resultado do toque.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  // Rola até a faixa PROJETOS, logo abaixo do header.
  const scrollToProjects = useCallback(() => {
    window.requestAnimationFrame(() => {
      const section = document.getElementById('projects');
      if (!section) return;
      const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0;
      const y = section.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  }, []);

  const searchParams = useSearchParams();
  const router = useRouter();

  // Always reset scroll and URL to /projects (preservando query params como project e tag)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (window.location.pathname === PATH_GRID) {
      // Preservar os parâmetros de query string (project, tag, etc)
      const url = new URL(window.location.href);
      const queryString = url.search;
      const newUrl = PATH_GRID + queryString;
      window.history.replaceState(null, '', newUrl);
      // Só fazer scroll para o topo se não houver parâmetro project na URL
      if (!url.searchParams.has('project')) {
        window.scrollTo(0, 0);
      }
    }
  }, []);

  // Sync tag with URL on mount and update
  useEffect(() => {
    const tagsFromUrl = readTagsFromParams(searchParams);
    setSelectedTags(tagsFromUrl);
    if (tagsFromUrl.length > 0 || searchParams.get('project')) setProjectsOpen(true);
  }, [searchParams]);

  const handleTagsChange = useCallback((tags: string[]) => {
    const url = new URL(window.location.href);
    // O parâmetro project, se houver, fica: só as tags mudam.
    writeTagsToUrl(url, tags);
    window.history.pushState({}, '', url.toString());
    setSelectedTags(tags);
    if (tags.length > 0) setProjectsOpen(true);
  }, []);
  // Tag escolhida no menu: além de filtrar, leva até a grade.
  const handleDrawerTagsChange = useCallback((tags: string[]) => {
    handleTagsChange(tags);
    if (tags.length > 0) scrollToProjects();
  }, [handleTagsChange, scrollToProjects]);

  // Busca (Ctrl+K): abre a grade, se estiver recolhida, e pede a ela o
  // projeto, ou filtra pela tag e rola até o começo da grade.
  const handleSearchProject = useCallback((permlink: string) => {
    setProjectsOpen(true);
    window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: permlink }));
  }, []);
  const handleSearchTag = useCallback((tag: string) => {
    // Fecha o card aberto (e tira o projeto da URL) antes de filtrar.
    window.dispatchEvent(new CustomEvent('wilbor:close-expanded-project'));
    handleTagsChange([tag]);
    scrollToProjects();
  }, [handleTagsChange, scrollToProjects]);

  // Handler para navegação por hash (scroll suave até a seção)
  const handleMenuItemClick = useCallback((href: string) => {
    if (typeof window === 'undefined') return;
    
    const url = new URL(href, window.location.origin);
    let targetId: string | null = null;
    
    if (url.hash) {
      targetId = url.hash.substring(1); // Remove o #
    } else if (url.pathname === PATH_GRID) {
      // Se for apenas /projects sem hash, vai para a seção projects
      targetId = 'projects';
    }
    
    if (targetId) {
      // Destaques: o banner é o topo da página. Abre se estiver recolhido e
      // volta ao início, com a URL limpa.
      if (targetId === 'destaques') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.hash = '';
        window.history.replaceState(null, '', PATH_GRID + cleanUrl.search);
        setFeaturedOpen(true);
        setActiveSection('destaques');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (targetId === 'projects') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('tag');
        cleanUrl.searchParams.delete('project');
        cleanUrl.hash = '';
        window.history.replaceState(null, '', PATH_GRID + cleanUrl.search);

        setSelectedTags([]);
        setActiveSection('projects');
        setProjectsOpen(true);
        window.dispatchEvent(new CustomEvent('wilbor:close-expanded-project'));
        router.replace(PATH_GRID + cleanUrl.search);
        scrollToProjects();
        return;
      }

      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        // O menu funciona como sanfona: a seção tocada abre e as outras que
        // estiverem abertas fecham (a grade de projetos fica de fora; ela é
        // do header). Fechar uma seção acima faz a tocada subir durante a
        // animação, então o destino da rolagem já desconta o conteúdo que
        // vai recolher acima dela.
        const targetTop = targetElement.getBoundingClientRect().top;
        let collapsingAbove = 0;
        document
          .querySelectorAll<HTMLButtonElement>('section[id] button[data-band-row][aria-expanded="true"]')
          .forEach(row => {
            if (targetElement.contains(row)) return;
            const content = document.getElementById(row.getAttribute('aria-controls') ?? '');
            const box = content?.getBoundingClientRect();
            if (box && box.top < targetTop) collapsingAbove += box.height;
            row.click();
          });

        // Abre a tocada pela primeira faixa de título dela (a mesma que a
        // pessoa tocaria), se estiver fechada. Em Exposições, abre
        // Exposições e deixa Publicações como está.
        const titleRow = targetElement.querySelector<HTMLButtonElement>('button[data-band-row]');
        if (titleRow?.getAttribute('aria-expanded') === 'false') titleRow.click();

        // Altura real do header (ele cresce com as faixas da página).
        const headerHeight = document.querySelector('header')?.getBoundingClientRect().height
          ?? (window.innerWidth >= 768 ? 90 : 64);
        const yOffset = targetTop + window.pageYOffset - collapsingAbove - headerHeight;
        window.scrollTo({ top: yOffset, behavior: 'smooth' });
        // Acabadas a rolagem e a animação, confere: imagens da grade
        // carregando acima mudam a altura da página no caminho. Se a seção
        // não parou embaixo do header e ainda dá para rolar, ajusta. (No fim
        // da página não dá: a seção para onde a rolagem acaba.)
        window.setTimeout(() => {
          const drift = targetElement.getBoundingClientRect().top - headerHeight;
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          const canMove = drift > 0 ? window.scrollY < maxScroll - 1 : window.scrollY > 0;
          if (Math.abs(drift) > 4 && canMove) {
            window.scrollTo({ top: window.scrollY + drift, behavior: 'smooth' });
          }
        }, 900);
        // Atualiza a URL sem recarregar a página, preservando query params
        const url = new URL(window.location.href);
        const queryString = url.search;
        const newHref = targetId === 'projects' 
          ? PATH_GRID + queryString 
          : `${PATH_GRID}${queryString}#${targetId}`;
        window.history.pushState(null, '', newHref);
      }
    } else {
      // Fallback: se não encontrar a seção, recarrega a página
      window.location.href = href;
    }
  }, [router, scrollToProjects]);

  // Atualiza rota /projects#secao conforme o usuário rola (scroll spy baseado na seção mais próxima do centro)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // A lista é lida a cada atualização: "Bota o som" só entra na página
    // depois que o post chega do Hive, e o contato é o <footer id="contact">.
    const getSections = () => Array.from(
      document.querySelectorAll<HTMLElement>('section[id], footer[id]'),
    );

    let ticking = false;

    const updateActiveSection = () => {
      ticking = false;
      const sections = getSections();
      const viewportCenter = window.innerHeight / 2;
      const viewportTop = 0;
      const viewportBottom = window.innerHeight;

      let closestId: SwitcherSelection = 'projects';
      let minDistance = Infinity;

      sections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        // Só considera seções que estão visíveis na viewport (pelo menos parcialmente)
        const isVisible = rect.bottom > viewportTop && rect.top < viewportBottom;
        
        if (isVisible) {
          const sectionCenter = rect.top + rect.height / 2;
          const distance = Math.abs(sectionCenter - viewportCenter);
          if (distance < minDistance) {
            minDistance = distance;
            closestId = sec.id as SwitcherSelection;
          }
        }
      });

      // Se nenhuma seção visível foi encontrada, volta para projects
      if (minDistance === Infinity) {
        closestId = 'projects';
      }

      // No topo da página, com o banner aberto, a seção é Destaques (com
      // as faixas fechadas, a mais perto do centro seria outra).
      const banner = document.getElementById('featured-banner');
      if (window.scrollY < 8 && banner && banner.getBoundingClientRect().height > 0) {
        closestId = 'destaques';
      }

      setActiveSection(closestId);

      // Preservar query params ao atualizar a URL
      const url = new URL(window.location.href);
      const queryString = url.search;
      // Destaques (o topo) e Projetos ficam com a URL limpa, sem hash.
      const targetUrl =
        closestId === 'projects' || closestId === 'destaques' 
          ? PATH_GRID + queryString 
          : `${PATH_GRID}${queryString}#${closestId}`;
      const currentUrl = window.location.pathname + window.location.search + window.location.hash;

      if (currentUrl !== targetUrl) {
        window.history.replaceState(null, '', targetUrl);
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActiveSection);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    // Atualiza logo no início para corrigir URL se vier com hash antigo
    updateActiveSection();

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <>
      <ViewSwitcher
        currentSelection={activeSection}
        isLandingPage={true}
        drawerTagsProps={{
          tags: projectsProps.tags.map((t: any) => t.tag),
          tagCounts: Object.fromEntries(projectsProps.tags.map((t: any) => [t.tag, t.count])),
          selectedTags,
          setSelectedTags: handleDrawerTagsChange,
          posts: projectsProps.posts,
          onSelectProject: handleSearchProject,
        }}
        onMenuItemClick={handleMenuItemClick}
        projectsOpen={featuredOpen}
        onToggleProjects={toggleFeatured}
      />
      {/* O banner aberto conta como aberto; a faixa PROJETOS entra pela
          conta das faixas (aria-expanded). */}
      <ClosedBandsShimmer gridOpen={featuredOpen} />
      <ProjectSearch
        posts={projectsProps.posts}
        tags={projectsProps.tags}
        onSelectProject={handleSearchProject}
        onSelectTag={handleSearchTag}
      />

      <div className="flex flex-col w-full">
        {/* PROJETOS EM DESTAQUE: splash logo abaixo do header, sem faixa de
            título própria; o header abre e fecha. */}
        <FeaturedBanner posts={projectsProps.posts} open={featuredOpen} onOpenProject={handleSearchProject} />

        {/* PROJETOS: faixa de título como as outras seções (acordeão com
            elas) e, abaixo, a grade de cards, mais larga que a coluna do
            título. Fechada, a grade só esconde (não desmonta): projeto
            aberto e filtro continuam onde estavam ao reabrir. */}
        <section
          id="projects"
          className="w-full bg-[var(--tone-projects)]"
        >
          <div className="max-w-6xl mx-auto">
            <div className={TEXT_SECTION_SHELL}>
              <div className={TEXT_SECTION_INNER}>
                <CollapsibleSection
                  size="title"
                  label="Projetos"
                  labelOpen="Projetos"
                  id="projects-grid"
                  open={projectsOpen}
                  onOpenChange={setProjectsOpen}
                  contentOutside
                />
              </div>
            </div>
          </div>
          <Collapse id="projects-grid" open={projectsOpen} keepMounted className="min-h-screen bg-white pt-6 dark:bg-neutral-950 md:pt-8">
            <MemoizedProjectsClient
              {...projectsProps}
              hideSwitcher={true}
              externalSelectedTags={selectedTags}
              onTagsChange={handleTagsChange}
            />
          </Collapse>
        </section>

        {/* ABOUT COMO SEÇÃO DA LANDING */}
        <section id="about" className="w-full bg-[var(--tone-about)] border-t border-neutral-200/40 dark:border-neutral-800/70">
          <div className="max-w-6xl mx-auto">
            <ScrollReveal forceMount>
              <MemoizedAbout />
            </ScrollReveal>
          </div>
        </section>

        {/* EXHIBITIONS COMO SEÇÃO DA LANDING */}
        <section id="exhibitions" className="w-full overflow-hidden bg-[var(--tone-exhibitions)] border-t border-neutral-200/40 dark:border-neutral-800/70">
          <div className="max-w-6xl mx-auto">
            <ScrollReveal forceMount>
              <MemoizedExhibitionsContent />
            </ScrollReveal>
          </div>
        </section>

        {/* BOTA O SOM: só aparece depois que o artista publica a seção */}
        <SoundContent />

        {/* PARTNERS COMO SEÇÃO DA LANDING */}
        <section id="partners" className="w-full bg-[var(--tone-partners)] border-t border-neutral-200/40 dark:border-neutral-800/70">
          <div className="max-w-6xl mx-auto">
            <ScrollReveal forceMount>
              <MemoizedPartnersContent />
            </ScrollReveal>
          </div>
        </section>
      </div>
    </>
  );
}
