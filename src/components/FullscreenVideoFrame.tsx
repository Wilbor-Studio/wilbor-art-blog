'use client';

import { useEffect, useState } from 'react';
import { BiExpand, BiX } from 'react-icons/bi';

/**
 * Caixa de vídeo embutido (Vimeo, YouTube, IPFS) com botão de tela cheia
 * próprio para celular e tablet.
 *
 * Por que existe: no celular o vídeo fica com ~330px de largura, e nessa
 * largura o player do Vimeo entra no modo compacto e esconde o botão de tela
 * cheia atrás de uma seta. Com o celular deitado, o vídeo continuava preso
 * no card, pequeno e fora do centro.
 *
 * Em tela cheia o mesmo iframe vai para uma camada preta que cobre a tela
 * (fixed, inset 0), no maior retângulo na proporção do vídeo (`aspect`,
 * 16:9 se não vier) que cabe nela, centralizado: em pé ocupa
 * a largura, deitado ocupa a altura. Só muda o estilo, então o iframe não
 * recarrega e o vídeo segue tocando de onde estava. O tamanho vem da janela
 * medida em JS (e refeito ao girar o aparelho), não de unidades como dvh.
 *
 * Não pede a tela cheia do sistema (requestFullscreen): no iPhone ela não
 * existe para isso, e onde existe às vezes entrava e saía na hora, deixando
 * o vídeo encolhido num canto da caixa preta.
 *
 * O `position: fixed` só cobre a tela se nenhum ancestral tiver transform
 * (ele vira a referência do fixed). Por isso o corpo do card aberto não usa
 * mais `translateZ(0)`.
 */
export default function FullscreenVideoFrame({
  children,
  className,
  style,
  aspect = 16 / 9,
}: {
  children: React.ReactNode
  /** Caixa no fluxo da página (guarda o espaço enquanto o vídeo está em tela cheia). */
  className?: string
  style?: React.CSSProperties
  /** Largura / altura do vídeo, para a tela cheia não criar faixas pretas a mais. */
  aspect?: number
}) {
  const [isFull, setIsFull] = useState(false);
  // Largura do vídeo em tela cheia: o maior retângulo na proporção do
  // vídeo que cabe na janela.
  const [fullWidth, setFullWidth] = useState(0);

  useEffect(() => {
    if (!isFull) return;
    // clientWidth desconta a barra de rolagem; innerHeight é a altura
    // visível (no iPhone, já sem as barras do Safari).
    const fit = () => setFullWidth(Math.min(
      document.documentElement.clientWidth || window.innerWidth,
      window.innerHeight * aspect,
    ));
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFull(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', fit);
    };
  }, [isFull, aspect]);

  const full = isFull && fullWidth > 0;

  // A árvore (caixa > palco > moldura > iframe) é a mesma nos dois estados:
  // só os estilos mudam, para o React não recriar o iframe.
  return (
    <div className={className} style={style}>
      <div
        style={full
          ? { position: 'fixed', inset: 0, zIndex: 2147483000, background: 'black' }
          : { position: 'absolute', inset: 0 }}
      >
        <div
          style={full
            ? {
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: fullWidth,
              height: fullWidth / aspect,
              transform: 'translate(-50%, -50%)',
            }
            : { position: 'absolute', inset: 0 }}
        >
          {children}
        </div>
        <button
          type="button"
          onClick={event => {
            event.stopPropagation();
            setIsFull(full => !full);
          }}
          aria-label={full ? 'Sair da tela cheia' : 'Ver em tela cheia'}
          title={full ? 'Sair da tela cheia' : 'Ver em tela cheia'}
          className={[
            // O tailwind.css dá borda, fundo, sombra e padding a todo <button>.
            'shadow-none p-0 m-0',
            'absolute items-center justify-center rounded-full',
            // Contorno claro: o botão fica sobre vídeo, muitas vezes preto.
            'border border-white/40 bg-black/70 text-white',
            'touch-manipulation',
            full
              ? 'flex h-11 w-11'
              // Só em tela de toque: no computador o player já tem o botão.
              : 'hidden [@media(pointer:coarse)]:flex h-9 w-9',
          ].join(' ')}
          style={full
            ? {
              top: 'max(12px, env(safe-area-inset-top))',
              right: 'max(12px, env(safe-area-inset-right))',
            }
            : { top: 8, right: 8 }}
        >
          {full ? <BiX size={28} /> : <BiExpand size={20} />}
        </button>
      </div>
    </div>
  );
}
