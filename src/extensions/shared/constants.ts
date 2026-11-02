export const APP_NAMESPACE = '@jameslaymusic/membership-directory';

export const DIRECTORY_COLLECTION_SUFFIX = 'membership-directory-entries';

export const DIRECTORY_COLLECTION_ID = `${APP_NAMESPACE}/${DIRECTORY_COLLECTION_SUFFIX}`;

/**
 * Base path of the public provider (dynamic) page.
 * The full URL is `${PROVIDER_PAGE_PATH}/${profileSlug}`, e.g. `/provider/jane-doe`.
 * Keep this in sync with the dynamic page you configure in the Wix Editor.
 */
export const PROVIDER_PAGE_PATH = '/provider';
