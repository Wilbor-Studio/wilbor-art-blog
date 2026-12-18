'use client';

import { useEffect, useState } from 'react';

/**
 * Proporção (largura / altura) do vídeo de um iframe embutido.
 *
 * Os posts trazem só `<iframe src="https://player.vimeo.com/video/ID">`,
 * sem largura e altura, e a caixa do vídeo era sempre 16:9. Vídeos antigos
 * em 4:3 (como o da Orquestra Voadora) ficavam com faixas pretas dos lados.
 * Para o Vimeo, a proporção vem do oEmbed público dele (aceita CORS, sem
 * chave). Enquanto não chega, e para outros players, fica 16:9.
 */
export const DEFAULT_VIDEO_ASPECT = 16 / 9;

// Uma busca por vídeo, compartilhada entre cards e renderizações.
const cache = new Map<string, Promise<number | null>>();

function vimeoId(src: string): string | null {
  const match = src.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

function fetchVimeoAspect(id: string): Promise<number | null> {
  let pending = cache.get(id);
  if (!pending) {
    pending = fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}`)}`)
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        const width = Number(data?.width);
        const height = Number(data?.height);
        return width > 0 && height > 0 ? width / height : null;
      })
      .catch(() => null);
    cache.set(id, pending);
  }
  return pending;
}

export default function useVideoAspectRatio(src: string | undefined): number {
  const id = src ? vimeoId(src) : null;
  const [aspect, setAspect] = useState(DEFAULT_VIDEO_ASPECT);

  useEffect(() => {
    if (!id) {
      setAspect(DEFAULT_VIDEO_ASPECT);
      return;
    }
    let alive = true;
    fetchVimeoAspect(id).then(value => {
      // Diferenças pequenas (1,76 a 1,82) não pedem caixa nova: só ajusta
      // quando o vídeo foge mesmo do 16:9, para não mexer no layout à toa.
      if (alive && value && Math.abs(value - DEFAULT_VIDEO_ASPECT) > 0.1) setAspect(value);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  return aspect;
}
