import { PROVIDER_PAGE_PATH } from './constants';

/**
 * Turns a free-text name into a URL-safe slug.
 * "Jane's Counseling, LLC" -> "janes-counseling-llc"
 */
export function slugify(input: string, maxLength = 60): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
}

/** Builds the public provider page URL for a slug. */
export function providerUrl(slug: string): string {
  return `${PROVIDER_PAGE_PATH}/${encodeURIComponent(slug)}`;
}
