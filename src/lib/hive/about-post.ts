import { isBlockedPermlink } from '@/lib/hive/blocked-posts';

/**
 * Post longo da seção "sobre" (o "saber mais sobre a história"): é achado
 * pelo título. Não é projeto, então a grade o deixa de fora — mas não pode
 * entrar na lista de bloqueio, que também esconde do próprio "sobre".
 */
const TITLE_KEYWORDS = [
  'sobre mim',
  'about me',
  'sobre wilbor',
  'biografia',
  'perfil',
];

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function isAboutPost(post: { title?: string | null; permlink?: string | null }) {
  if (isBlockedPermlink(post.permlink)) return false;
  const title = normalizeText(post.title || '');
  return TITLE_KEYWORDS.some(keyword => title.includes(normalizeText(keyword)));
}
