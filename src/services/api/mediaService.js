import {
  API_BASE_URL,
  ApiError,
  apiRequest,
  devBypassHeaders,
} from './apiClient';
import { getFirebaseToken } from '../firebaseToken';
import { newIdempotencyKey } from './idempotency';

export const MEDIA_PAGE_SIZE = 20;
export const MEDIA_MAX_PAGE_SIZE = 100;
export const MEDIA_CATEGORY_MAX_LENGTH = 32;


export const MEDIA_CATEGORIES = {
  PROFILE_IMAGE: 'profile_image',
  ULTRASOUND_SCAN: 'ultrasound_scan',
  MEDICAL_REPORT: 'medical_report',
  LAB_REPORT: 'lab_report',
  PRESCRIPTION: 'prescription',
  OTHER: 'other',
};

export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 120000;

const IMAGE_ONLY_CATEGORIES = [
  MEDIA_CATEGORIES.PROFILE_IMAGE,
  MEDIA_CATEGORIES.ULTRASOUND_SCAN,
];

const MIME_BY_EXTENSION = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  pdf: 'application/pdf',
};

const extensionOf = name =>
  (typeof name === 'string' && name.includes('.')
    ? name.split('.').pop()
    : ''
  ).toLowerCase();

export const mimeTypeOf = file => {
  const type = (file?.mimeType || file?.type || '').toLowerCase();
  if (type && type !== 'application/octet-stream') {
    return type;
  }
  return MIME_BY_EXTENSION[extensionOf(file?.name || file?.fileName)] || '';
};

const isImageType = type => type.startsWith('image/');
const isAllowedType = type =>
  isImageType(type)
    ? ['image/jpeg', 'image/png', 'image/heic', 'image/heif'].includes(type)
    : type === 'application/pdf';

export const categoryForAttachment = (file, preferredCategory) => {
  const image = isImageType(mimeTypeOf(file));
  if (IMAGE_ONLY_CATEGORIES.includes(preferredCategory) && !image) {
    return MEDIA_CATEGORIES.MEDICAL_REPORT;
  }
  return preferredCategory;
};
export const validateUpload = (file, category) => {
  if (!file?.uri) {
    return 'Choose a file to upload.';
  }
  if (!Object.values(MEDIA_CATEGORIES).includes(category)) {
    return 'Choose what kind of document this is.';
  }
  const size = file.sizeBytes ?? file.size ?? file.fileSize;
  if (typeof size === 'number' && size > MEDIA_MAX_BYTES) {
    return 'This file is larger than 10 MB. Choose a smaller file.';
  }
  const type = mimeTypeOf(file);
  if (type && !isAllowedType(type)) {
    return 'Choose a JPEG, PNG, HEIC, or PDF file.';
  }
  if (type && IMAGE_ONLY_CATEGORIES.includes(category) && !isImageType(type)) {
    return category === MEDIA_CATEGORIES.PROFILE_IMAGE
      ? 'Choose a photo (JPEG, PNG, or HEIC).'
      : 'Ultrasound scans must be images (JPEG, PNG, or HEIC).';
  }
  return '';
};

const uploadErrorMessage = error => {
  switch (error?.status) {
    case 413:
      return 'This file is larger than 10 MB. Choose a smaller file.';
    case 415:
      return 'This file type is not allowed. Choose a JPEG, PNG, HEIC, or PDF file.';
    case 404:
      return 'This pregnancy could not be found.';
    default:
      return error?.message || 'Could not upload the file. Please try again.';
  }
};

// Send the same `idempotencyKey` when retrying the same file, so it is not
// stored twice.
export const uploadMedia = async ({
  file,
  category,
  pregnancyId,
  idempotencyKey,
}) => {
  const problem = validateUpload(file, category);
  if (problem) {
    throw new ApiError(problem, { status: 0, code: 'INVALID_UPLOAD' });
  }

  const type = mimeTypeOf(file) || 'application/octet-stream';
  const name =
    file.name ||
    file.fileName ||
    `upload.${
      Object.keys(MIME_BY_EXTENSION).find(
        key => MIME_BY_EXTENSION[key] === type,
      ) || 'bin'
    }`;

  const form = new FormData();
  form.append('file', { uri: file.uri, name, type });
  form.append('category', category);
  if (pregnancyId) {
    form.append('pregnancy_id', pregnancyId);
  }

  try {
    return await apiRequest('/media/upload', {
      method: 'POST',
      body: form,
      headers: { 'Idempotency-Key': idempotencyKey || newIdempotencyKey() },
      timeoutMs: UPLOAD_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status) {
      error.message = uploadErrorMessage(error);
    }
    throw error;
  }
};

export const uploadPendingAttachments = async (
  attachments,
  preferredCategory,
  { pregnancyId } = {},
) => {
  const failed = [];
  const result = [];
  for (const file of attachments || []) {
    if (!file || file.mediaId) {
      result.push(file);
      continue;
    }
    try {
      const media = await uploadMedia({
        file,
        category: categoryForAttachment(file, preferredCategory),
        pregnancyId,
      });
      result.push({ ...file, mediaId: media.id });
    } catch (error) {
      failed.push(`${file.name || 'File'}: ${error?.message || 'Upload failed.'}`);
      result.push(file);
    }
  }
  return { attachments: result, failed };
};

export const listMedia = ({
  pregnancyId,
  category,
  limit = MEDIA_PAGE_SIZE,
  offset = 0,
} = {}) => {
  const params = [
    ['pregnancy_id', pregnancyId],
    ['category', category],
    [
      'limit',
      Math.min(Math.max(Math.trunc(limit) || 1, 1), MEDIA_MAX_PAGE_SIZE),
    ],
    ['offset', Math.max(Math.trunc(offset) || 0, 0)],
  ]
    .filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
  return apiRequest(`/media?${params}`);
};

export const getMedia = mediaId =>
  apiRequest(`/media/${encodeURIComponent(mediaId)}`);

// The file is removed from storage right away: ask the user to confirm first.
export const deleteMedia = mediaId =>
  apiRequest(`/media/${encodeURIComponent(mediaId)}`, { method: 'DELETE' });

// GET /media/{id}/file as an <Image> source. Only the owner's token can
// download it.
export const getMediaFileSource = async (mediaId, { refresh = false } = {}) => ({
  uri: `${API_BASE_URL}/media/${encodeURIComponent(mediaId)}/file`,
  headers: {
    ...devBypassHeaders(),
    Authorization: `Bearer ${await getFirebaseToken(refresh)}`,
  },
});

export const formatFileSize = bytes => {
  if (typeof bytes !== 'number' || bytes < 0) {
    return '';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const isImageMedia = item =>
  typeof item?.content_type === 'string' &&
  item.content_type.startsWith('image/');
