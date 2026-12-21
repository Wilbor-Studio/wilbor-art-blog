"use client";
import { clsx } from 'clsx/lite';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

/**
 * Sol e lua no traço das setas da paginação (PageArrow): linha solta, pontas
 * redondas, curvas levemente tortas, como desenhado à mão.
 */
function HandIcon({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <HandIcon className={className}>
      <path d="M12.3 7.3 C 15 7.1, 16.9 9.2, 16.8 12.1 C 16.7 14.8, 14.6 16.9, 11.9 16.8 C 9.2 16.7, 7.1 14.6, 7.2 11.9 C 7.3 9.4, 9.2 7.5, 11.6 7.4" />
      <path d="M12 2.7 L12.2 4.6" />
      <path d="M11.9 19.5 L12 21.4" />
      <path d="M2.7 12.1 L4.6 11.9" />
      <path d="M19.4 12 L21.3 12.2" />
      <path d="M5.3 5.3 L6.6 6.6" />
      <path d="M17.4 17.3 L18.8 18.8" />
      <path d="M18.7 5.4 L17.4 6.7" />
      <path d="M6.6 17.4 L5.3 18.6" />
    </HandIcon>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <HandIcon className={className}>
      <path d="M15.4 4.3 C 10.5 3.8, 6.6 7.9, 6.9 12.7 C 7.2 17.2, 11.4 20.5, 16.1 19.8 C 17.6 19.6, 18.9 18.9, 19.8 18.1 C 14.7 18.4, 11.2 14.7, 11.4 10.5 C 11.6 7.7, 13.2 5.5, 15.4 4.3" />
    </HandIcon>
  );
}

const OPTIONS = [
  { value: 'light', label: 'Claro', Icon: SunIcon },
  { value: 'dark', label: 'Escuro', Icon: MoonIcon },
] as const;

/**
 * Seletor de tema do menu (desktop e celular). Uma pílula desliza até a
 * opção escolhida e o ícone dela cresce e fica vermelho. Segue o tema
 * em uso, mesmo quando ele vem do sistema. Com movimento reduzido, troca
 * sem animação.
 *
 * A página toda passa de um tema para o outro num esmaecimento (View
 * Transitions; duração em tailwind.css). Sem suporte no navegador, troca
 * direto, como antes.
 */
function switchTheme(value: string, setTheme: (theme: string) => void) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof document.startViewTransition !== 'function') {
    setTheme(value);
    return;
  }
  document.startViewTransition(() => {
    // O next-themes só aplica a classe depois de renderizar; aqui ela entra
    // na hora, para o navegador capturar o tema novo. Ele aplica a mesma.
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(value);
    root.style.colorScheme = value;
    setTheme(value);
  });
}

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // O tema só é conhecido no cliente; antes disso não marca nenhuma opção.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const current = mounted ? resolvedTheme : undefined;

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      // Cantos quase retos, no estilo impresso do site.
      className="relative grid grid-cols-2 rounded-[3px] bg-gray-100 p-1 dark:bg-neutral-800"
    >
      {/* Pílula da opção ativa: desliza entre as duas metades. */}
      <span
        aria-hidden="true"
        className={clsx(
          'absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[2px]',
          'bg-white shadow-sm dark:bg-neutral-950',
          'transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)]',
          'motion-reduce:transition-none',
          current ? 'opacity-100' : 'opacity-0',
          current === 'dark' ? 'translate-x-full' : 'translate-x-0',
        )}
      />
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => switchTheme(value, setTheme)}
            className={clsx(
              'relative z-10 flex min-h-[40px] items-center justify-center gap-1.5',
              'rounded-[2px] border-0 bg-transparent px-2 shadow-none',
              'font-mono text-xs transition-colors duration-300',
              active
                ? 'text-neutral-950 dark:text-white'
                : 'text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-neutral-100',
            )}
          >
            {/* Ativo, o ícone ganha o vermelho das setas. */}
            <Icon
              className={clsx(
                // Só cresce, sem girar: o sol desenhado à mão não é simétrico,
                // e o giro de 90° fazia os raios tortos "dançarem" por cima do
                // esmaecimento da troca de tema.
                'transition-[scale,color] duration-500 ease-out motion-reduce:transition-none',
                active && 'scale-110 text-[#c03131]',
              )}
            />
            {label}
          </button>
        );
      })}
    </div>
  );
}
