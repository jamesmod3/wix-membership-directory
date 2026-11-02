import type { APIRoute } from 'astro';
import { auth } from '@wix/essentials';
import { files } from '@wix/media';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const memberId = (new URL(request.url).searchParams.get('memberId') || '').trim();
    const mimeType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();

    if (!memberId) {
      return json({ error: 'Missing member ID.' }, 400);
    }

    // Only signed-in members may upload, and only for their own profile.
    // HTTP endpoints are public, so inspect the caller's access token directly.
    let callerId: string | null = null;
    try {
      const tokenInfo = await auth.getTokenInfo();
      if (tokenInfo.subjectType === 'MEMBER') {
        callerId = tokenInfo.subjectId;
      }
    } catch (error) {
      console.log('[Upload Photo] getTokenInfo failed:', error);
    }

    if (!callerId) {
      return json({ error: 'You must be signed in to upload a photo.' }, 401);
    }
    if (callerId !== memberId) {
      return json({ error: 'Not authorized.' }, 403);
    }

    if (!ALLOWED_TYPES[mimeType]) {
      return json({
        error: 'Unsupported file type. Upload a JPG, PNG, WebP, GIF or AVIF image.',
        code: mimeType || 'MISSING_CONTENT_TYPE',
      }, 400);
    }

    const bytes = await request.arrayBuffer();
    if (bytes.byteLength === 0) {
      return json({ error: 'The file is empty.' }, 400);
    }
    if (bytes.byteLength > MAX_BYTES) {
      return json({ error: 'Image is too large. The maximum size is 5 MB.' }, 400);
    }

    const extension = ALLOWED_TYPES[mimeType];
    const fileName = `${memberId.slice(0, 12)}-${Date.now()}.${extension}`;

    let uploadUrl: string | undefined;
    try {
      const generateUploadUrl = auth.elevate(files.generateFileUploadUrl);
      ({ uploadUrl } = await generateUploadUrl(mimeType, {
        fileName,
        filePath: `/membership-directory/${memberId}`,
        private: false,
      }));
    } catch (error: any) {
      const code = error?.details?.applicationError?.code || error?.code || '';
      const isPermissionError = String(code) === '403'
        || ['PERMISSION_DENIED', 'FORBIDDEN', 'UNAUTHORIZED', 'MISSING_PERMISSIONS'].includes(String(code).toUpperCase());
      console.error(
        '[Upload Photo] generateFileUploadUrl failed:',
        code,
        error?.message,
        JSON.stringify(error?.details || {}),
      );
      if (isPermissionError) {
        console.error(
          '[Upload Photo] The app is missing the Manage Media Manager permission. ' +
          'Enable SCOPE.DC-MEDIA.MANAGE-MEDIAMANAGER in Dev Center, release a major version, ' +
          'and update the app on the site.',
        );
      }
      return json({
        error: isPermissionError
          ? 'Photo uploads aren\'t enabled yet — the app is missing the Media Manager permission.'
          : 'Could not start the photo upload.',
        code,
        detail: error?.message || String(error),
      }, 502);
    }

    if (!uploadUrl) {
      return json({ error: 'Could not create an upload URL.' }, 500);
    }

    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      body: bytes,
    });

    const uploadBody = await uploadResponse.text();

    if (!uploadResponse.ok) {
      console.error('[Upload Photo] Upload failed:', uploadResponse.status, uploadBody.slice(0, 500));
      return json({
        error: 'Upload failed. Please try again.',
        code: `HTTP_${uploadResponse.status}`,
      }, 502);
    }

    let result: any = null;
    try {
      result = JSON.parse(uploadBody);
    } catch {
      console.error('[Upload Photo] Upload response was not JSON:', uploadBody.slice(0, 500));
      return json({
        error: 'The photo upload finished but the response could not be read.',
        detail: uploadBody.slice(0, 200),
      }, 502);
    }

    const uploaded = result?.file || result?.[0]?.file || result;
    if (!uploaded?.url) {
      console.error('[Upload Photo] Unexpected upload response:', JSON.stringify(result));
      return json({ error: 'Upload failed. Please try again.' }, 502);
    }

    return json({ id: uploaded.id, url: uploaded.url });
  } catch (error: any) {
    console.error('[Upload Photo] Unexpected error:', error?.message || error, JSON.stringify(error?.details || {}));
    return json({
      error: 'Photo upload failed.',
      code: error?.details?.applicationError?.code || error?.code || '',
      detail: error?.message || String(error),
    }, 500);
  }
};
