/** Figurennamen mit passendem Fürwort („deinen Turm“, „deine Dame“). */
import { t } from '../i18n.js';

const PIECE_NAMES: Record<string, { fem?: boolean }> = {
  p: {},
  n: {},
  b: {},
  r: {},
  q: { fem: true },
  k: {},
  a: {},
  c: {},
  e: {},
  j: {},
};

/** „Bauern“ ist die einzige Akkusativform, die vom Nominativ abweicht. */
export function pieceAccusative(type: string): string {
  const name = PIECE_NAMES[type];
  const piece =
    type === 'p' ? t('piece.pawnAccusative') : t(`piece.${type}` as Parameters<typeof t>[0]);
  if (!name) return t('xp.accMasc', { piece: type });
  return t(name.fem ? 'xp.accFem' : 'xp.accMasc', { piece });
}

export function pieceNominative(type: string): string {
  const name = PIECE_NAMES[type];
  const piece = t(`piece.${type}` as Parameters<typeof t>[0]);
  if (!name) return t('xp.nomMasc', { piece: type });
  return t(name.fem ? 'xp.nomFem' : 'xp.nomMasc', { piece });
}

/** „den Turm“, „die Dame“. */
export function pieceDefinite(type: string): string {
  const piece =
    type === 'p' ? t('piece.pawnAccusative') : t(`piece.${type}` as Parameters<typeof t>[0]);
  return t(PIECE_NAMES[type]?.fem ? 'piece.defFem' : 'piece.defMasc', { piece });
}
