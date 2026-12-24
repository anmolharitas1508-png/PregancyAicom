import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';

const normalizeDocument = document => ({
  uri: document.uri,
  name: document.name || 'Medical document',
  mimeType: document.type || '',
  sizeBytes: document.size || null,
  bookmark: document.bookmark || null,
});

const isAllowedMedicalDocument = document => {
  const extension = document.name?.split('.').pop()?.toLowerCase();
  const mimeType = (document.type || '').toLowerCase();
  return (
    ['pdf', 'jpg', 'jpeg', 'png', 'heic', 'heif'].includes(extension) ||
    ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif'].includes(mimeType)
  );
};

export const isMedicalDocumentPickerCancelled = error =>
  isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED;

export const pickMedicalDocuments = async ({multiple = false} = {}) => {
  const result = await pick({
    allowMultiSelection: multiple,
    mode: 'open',
    requestLongTermAccess: true,
    type: [types.pdf, types.images],
  });
  const selectedDocuments = Array.isArray(result) ? result : [result];
  if (selectedDocuments.some(document => !isAllowedMedicalDocument(document))) {
    throw new Error('Choose a PDF, JPG, PNG, or HEIC file.');
  }
  return selectedDocuments.map(normalizeDocument);
};
