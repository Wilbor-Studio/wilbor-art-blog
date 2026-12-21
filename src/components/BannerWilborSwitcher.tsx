"use client";

import { useTheme } from 'next-themes';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import SignatureLight from '../../public/wilborPhotos/Assinatura Clara.png';
import SignatureDark from '../../public/wilborPhotos/Assinatura Escura.png';
import HeaderBgLight from '../../public/wilborPhotos/Fundo header claro 2.png';
import HeaderBgDark from '../../public/wilborPhotos/Fundo header escuro 2.png';

export default function BannerWilborSwitcher({
  forceWhiteLogo = false,
  onClick,
  expanded,
}: {
  forceWhiteLogo?: boolean
  /** Substitui a ida para /projects (ex.: abrir e fechar a grade). */
  onClick?: () => void
  /** Com onClick, estado do banner de destaques que ele controla (aria-expanded). */
  expanded?: boolean
} = {}) {
  const router = useRouter();
  const { theme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const handleGoProjects = () => {
    // Sempre volta para a listagem geral de projetos, removendo qualquer filtro/tag
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wilbor:close-expanded-project'));
    }

    router.push('/projects');
    router.refresh();
  };

  // Define se o header deve seguir o modo escuro
  let isDarkHeader = false;
  if (mounted) {
    const resolvedTheme = theme === 'system' ? systemTheme : theme;
    isDarkHeader = resolvedTheme === 'dark';
  }

  const backgroundSrc = isDarkHeader ? HeaderBgDark : HeaderBgLight;
  const signatureSrc = isDarkHeader ? SignatureLight : SignatureDark;

  return (
    <div
      onClick={onClick ?? handleGoProjects}
      {...(onClick && {
        role: 'button',
        tabIndex: 0,
        'aria-expanded': expanded,
        ...(expanded !== undefined && { 'aria-controls': 'featured-banner' }),
        'aria-label': expanded === undefined
          ? 'Voltar ao início'
          : expanded ? 'Recolher projetos em destaque' : 'Mostrar projetos em destaque',
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }
        },
      })}
      className={`relative ${forceWhiteLogo ? 'h-full w-full' : 'h-20 sm:h-32 w-full max-w-[460px]'} cursor-pointer hover:opacity-90 transition-opacity`}
      style={{
        cursor: 'pointer',
      }}
    >
      {/* Grafite "Wilbor" como decoração de fundo. No header fica preso à
          ponta direita da coluna das seções, atrás da lupa e do botão do
          menu (que ficam nessa ponta). O desenho ocupa só a parte direita
          do PNG, então no computador a caixa passa 7rem da coluna para a
          seta do grafite ficar sob os ícones, e não terminar antes deles. */}
      {forceWhiteLogo ? (
        <div className="absolute inset-0 overflow-hidden px-4 sm:px-8 md:px-12">
          <div className="relative mx-auto h-full w-full max-w-4xl">
            <div className="absolute inset-y-0 left-0 right-0 md:-right-28">
              <Image
                src={backgroundSrc}
                alt=""
                fill
                priority
                className="object-contain object-right pointer-events-none select-none opacity-60"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src={backgroundSrc}
            alt=""
            fill
            priority
            className="object-contain object-right pointer-events-none select-none opacity-60"
          />
        </div>
      )}

      {/* Assinatura / logo por cima, à esquerda. No header (forceWhiteLogo)
          ela fica na mesma coluna dos títulos das seções (mesmo padding e
          largura máxima de textSection e do menu), alinhada com o início
          deles. O PNG tem 32px de sobra transparente à esquerda em 576px
          (5,56% da largura): o translate tira essa sobra para o traço, e
          não a caixa da imagem, começar na linha dos títulos. */}
      {forceWhiteLogo ? (
        <div className="relative h-full px-4 sm:px-8 md:px-12">
          <div className="mx-auto flex h-full w-full max-w-4xl items-center">
            <Image
              src={signatureSrc}
              alt="Wilbor Studio logo"
              className="h-16 sm:h-20 w-auto object-contain"
              style={{ transform: 'translateX(-5.56%)' }}
              priority
            />
          </div>
        </div>
      ) : (
        <div className="relative h-full flex items-center pl-0 sm:pl-1">
          <Image
            src={signatureSrc}
            alt="Wilbor Studio logo"
            className="h-12 sm:h-24 w-auto object-contain"
            priority
          />
        </div>
      )}
    </div>
  );
}
