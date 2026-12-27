import type { BilingualText, LanguageMode, Warbond, WarbondItem } from '@/types';

const MUST_HAVE_RU_OVERRIDES: Record<string, string> = {
  'true grit armor': 'Броня «Железная хватка»',
};

export function pickLocalizedName(
  text: BilingualText,
  mode: LanguageMode
): string {
  return mode === 'ru' ? text.nameRu : text.nameEn;
}

function findMustHaveItem(
  warbond: Warbond,
  rawLabel: string
): WarbondItem | undefined {
  const q = rawLabel.trim().toLowerCase();
  const allItems = warbond.pages.flatMap((p) => p.items);
  const nonCosmetic = allItems.filter((i) => !i.isCosmetic);

  for (const pool of [nonCosmetic, allItems]) {
    const exact = pool.find((i) => i.nameEn.toLowerCase() === q);
    if (exact) return exact;
  }

  for (const pool of [nonCosmetic, allItems]) {
    const byPrefix = pool.find(
      (i) =>
        q.startsWith(i.nameEn.toLowerCase()) ||
        i.nameEn.toLowerCase().startsWith(q)
    );
    if (byPrefix) return byPrefix;
  }

  return undefined;
}

export function resolveWarbondMustHaveRu(
  warbond: Warbond,
  rawLabel: string
): string {
  const override = MUST_HAVE_RU_OVERRIDES[rawLabel.trim().toLowerCase()];
  if (override) return override;
  const matched = findMustHaveItem(warbond, rawLabel);
  return matched ? matched.nameRu : rawLabel;
}

export function localizeWarbondMustHave(
  warbond: Warbond,
  rawLabel: string,
  mode: LanguageMode
): { label: string; tooltip?: string } {
  if (mode === 'en') {
    return { label: rawLabel };
  }
  const nameRu = resolveWarbondMustHaveRu(warbond, rawLabel);
  if (mode === 'ru') {
    return { label: nameRu };
  }
  return {
    label: rawLabel,
    tooltip: nameRu !== rawLabel ? nameRu : undefined,
  };
}
