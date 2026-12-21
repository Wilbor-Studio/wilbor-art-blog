/**
 * Seta da paginação (página anterior / próxima).
 *
 * Provisória: o Wilbor vai desenhar as setas dele. Quando chegarem, basta
 * trocar o <svg> abaixo pela arte (um <Image> ou outro <svg>), mantendo a
 * direção: a arte aponta para a direita e a da esquerda é espelhada.
 *
 * Traço com pontas arredondadas e a cabeça um pouco aberta, para lembrar
 * uma seta feita à mão, no mesmo clima dos botões "impressos" do Contato.
 */
export default function PageArrow({
  direction,
  className,
}: {
  direction: 'left' | 'right';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
      style={direction === 'left' ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M3 10.5 C 11 9.6, 19 10.4, 28 10" />
      <path d="M20.5 3.5 L 28.5 10 L 21 16.8" />
    </svg>
  );
}
