'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import QRCode from 'qrcode';
import { IconX } from './IconX';
import SignatureDark from '../../public/wilborPhotos/Assinatura Escura.png';

/**
 * QR code do site, na seção Contato.
 *
 * Dois usos:
 * - quem está no computador aponta a câmera do celular para o QR pequeno e
 *   abre o site no telefone;
 * - o artista toca em "Mostrar QR code" no celular, e o QR ocupa a tela
 *   (fundo branco, tela sem apagar) para outras pessoas lerem. Dá para baixar
 *   o PNG para imprimir ou mandar, e abrir direto pelo endereço /#qr.
 *
 * O endereço vem da própria página (window.location.origin): em produção é o
 * domínio do site, sem depender de variável de ambiente.
 */

/** Hash que abre o QR em tela cheia direto (ex.: wilbor.art/#qr). */
const QR_HASH = '#qr';

function useSiteUrl() {
  const [url, setUrl] = useState('');
  useEffect(() => setUrl(window.location.origin), []);
  return url;
}

const BRAND_RED = '#c03131';
const INK = '#0a0a0a';

type QrMatrix = { size: number; dark: (row: number, col: number) => boolean };

/**
 * Módulos do QR. Margem de 1 módulo: o "papel" em volta já dá o respiro que
 * a câmera precisa.
 */
function useQrMatrix(url: string): QrMatrix | undefined {
  const [matrix, setMatrix] = useState<QrMatrix>();
  useEffect(() => {
    if (!url) return;
    const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
    setMatrix({ size: modules.size, dark: (r, c) => Boolean(modules.get(r, c)) });
  }, [url]);
  return matrix;
}

/** Os três quadrados de canto (7x7) ganham o vermelho da marca. */
function finderOrigins(size: number): [number, number][] {
  return [[0, 0], [0, size - 7], [size - 7, 0]];
}

function inFinder(size: number, r: number, c: number) {
  return finderOrigins(size).some(([fr, fc]) =>
    r >= fr && r < fr + 7 && c >= fc && c < fc + 7);
}

/**
 * Desenha o QR em qualquer "pincel" (SVG ou canvas): módulos pretos e os
 * cantos com anel vermelho e miolo preto.
 */
function paintQr(
  matrix: QrMatrix,
  rect: (x: number, y: number, w: number, h: number, color: string) => void,
) {
  const { size, dark } = matrix;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (dark(r, c) && !inFinder(size, r, c)) rect(c, r, 1, 1, INK);
    }
  }
  for (const [r, c] of finderOrigins(size)) {
    rect(c, r, 7, 1, BRAND_RED);
    rect(c, r + 6, 7, 1, BRAND_RED);
    rect(c, r + 1, 1, 5, BRAND_RED);
    rect(c + 6, r + 1, 1, 5, BRAND_RED);
    rect(c + 2, r + 2, 3, 3, INK);
  }
}

function QrImage({ matrix, className }: { matrix: QrMatrix; className?: string }) {
  const rects: React.ReactElement[] = [];
  paintQr(matrix, (x, y, w, h, color) => {
    rects.push(<rect key={rects.length} x={x} y={y} width={w} height={h} fill={color} />);
  });
  return (
    <svg
      role="img"
      aria-label="QR code do site"
      viewBox={`-1 -1 ${matrix.size + 2} ${matrix.size + 2}`}
      shapeRendering="crispEdges"
      className={`block bg-white ${className ?? ''}`}
    >
      {rects}
    </svg>
  );
}

/**
 * PNG para imprimir ou mandar: o mesmo cartão da tela cheia (assinatura, QR
 * e endereço), em 1200x1500.
 */
async function buildPng(matrix: QrMatrix, shortUrl: string) {
  const W = 1200, H = 1500, PAD = 110;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const signature = new window.Image();
  signature.src = SignatureDark.src;
  await signature.decode().catch(() => {});
  if (signature.naturalWidth) {
    const sw = 620;
    const sh = sw * signature.naturalHeight / signature.naturalWidth;
    ctx.drawImage(signature, (W - sw) / 2, 60, sw, sh);
  }

  const qrSize = W - PAD * 2;
  const cell = qrSize / (matrix.size + 2);
  const top = 380;
  paintQr(matrix, (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(PAD + (x + 1) * cell, top + (y + 1) * cell, w * cell + 0.5, h * cell + 0.5);
  });

  ctx.fillStyle = INK;
  ctx.font = '500 44px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(shortUrl.toUpperCase().split('').join(' '), W / 2, top + qrSize + 90);

  return canvas.toDataURL('image/png');
}

const printedButton = [
  'contact-button inline-flex items-center justify-center gap-2 px-3 py-2.5',
  'font-mono text-[11px] uppercase tracking-wider border',
].join(' ');

export default function SiteQrCode({ className }: { className?: string }) {
  const url = useSiteUrl();
  const matrix = useQrMatrix(url);
  const [open, setOpen] = useState(false);

  // Layout effect, como o #contact do rodapé: roda antes do scroll spy trocar
  // o hash pela seção visível.
  useLayoutEffect(() => {
    if (window.location.hash === QR_HASH) setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    if (window.location.hash === QR_HASH) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  if (!matrix) return null;

  const shortUrl = url.replace(/^https?:\/\//, '');

  return (
    <div className={`flex items-center gap-4 ${className ?? ''}`}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mostrar QR code do site em tela cheia"
        // Cartão impresso: borda preta e a sombra chapada vermelha dos botões.
        className="contact-button shrink-0 cursor-zoom-in border border-neutral-900 bg-white p-1.5"
      >
        <QrImage matrix={matrix} className="size-24 sm:size-28" />
      </button>
      <div className="flex min-w-0 flex-col items-start gap-2 text-left">
        <p className="m-0 font-mono text-[11px] uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
          Aponte a câmera para abrir o site
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={[
            printedButton,
            'border-neutral-500 bg-transparent text-neutral-800',
            'hover:border-neutral-900 hover:text-neutral-950',
            'dark:border-neutral-400 dark:text-neutral-100',
            'dark:hover:border-white dark:hover:text-white',
          ].join(' ')}
        >
          Mostrar QR code
        </button>
      </div>
      {open && <QrOverlay matrix={matrix} url={url} shortUrl={shortUrl} onClose={close} />}
    </div>
  );
}

function QrOverlay({
  matrix,
  url,
  shortUrl,
  onClose,
}: {
  matrix: QrMatrix
  url: string
  shortUrl: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const { documentElement } = document;
    const prevOverflow = documentElement.style.overflow;
    documentElement.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    // Tela acesa enquanto o QR está aberto: o artista mostra o celular e a
    // tela não apaga no meio da leitura. Onde não há suporte, segue sem.
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});

    return () => {
      documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      lock?.release().catch(() => {});
    };
  }, [onClose]);

  const download = async () => {
    const dataUrl = await buildPng(matrix, shortUrl);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'wilbor-qrcode.png';
    link.click();
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Wilbor Studio', url });
      } catch {
        // A pessoa fechou o menu de compartilhar: nada a fazer.
      }
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Sempre preto no branco, nos dois temas: é o contraste que as câmeras
  // leem melhor.
  // Ações discretas, só texto: a tela é do QR.
  const textAction = [
    'border-0 bg-transparent p-1 shadow-none',
    'font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500',
    'underline decoration-neutral-300 underline-offset-4',
    'hover:text-neutral-900 hover:decoration-[#c03131]',
  ].join(' ');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="QR code do site"
      onClick={onClose}
      // Tudo branco e sem moldura: só a assinatura, o QR e o endereço.
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white px-6 text-neutral-900"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar QR code"
        className="absolute right-3 top-3 flex size-14 items-center justify-center border-0 bg-transparent p-0 shadow-none transition-transform hover:scale-105 active:scale-95 sm:right-6 sm:top-6"
      >
        {/* O X desenhado pelo artista, com as cores padrão dele: branco no
            tema claro e escuro no tema escuro. */}
        <IconX size={48} />
      </button>

      <div onClick={event => event.stopPropagation()} className="flex flex-col items-center">
        <Image
          src={SignatureDark}
          alt="Wilbor Studio"
          priority
          className="mb-8 h-auto w-[min(44vw,180px)] select-none"
        />
        <QrImage matrix={matrix} className="size-[min(76vw,52vh)]" />
        <p className="m-0 mt-5 font-mono text-xs uppercase tracking-[0.3em] text-neutral-500">{shortUrl}</p>
        <div className="mt-10 flex gap-6">
          <button type="button" onClick={download} className={textAction}>
            Baixar PNG
          </button>
          <button type="button" onClick={share} className={textAction}>
            {copied ? 'Link copiado' : 'Compartilhar'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
