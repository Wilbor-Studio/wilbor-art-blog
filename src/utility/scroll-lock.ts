/**
 * Trava a rolagem da página enquanto um menu ou painel cobre a tela.
 *
 * Só `body { overflow: hidden }` não bastava: a página ainda rolava por
 * baixo do menu (no celular pelo toque, e por scrollTo), o header sumia ao
 * rolar e levava o menu junto. Agora trava o <html> também, e conta quem
 * pediu: dois painéis abertos ao mesmo tempo não destravam um ao outro.
 */
let locks = 0;
let saved: { html: string, body: string } | null = null;

export function lockPageScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (locks === 0) {
    const html = document.documentElement;
    saved = { html: html.style.overflow, body: document.body.style.overflow };
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0 && saved) {
      document.documentElement.style.overflow = saved.html;
      document.body.style.overflow = saved.body;
      saved = null;
    }
  };
}

/** Algum menu ou painel está travando a página? (o header não some enquanto isso) */
export function isPageScrollLocked(): boolean {
  return locks > 0;
}
