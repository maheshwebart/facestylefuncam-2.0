type UploadSource = 'file-picker' | 'camera' | 'preset';

type TrackingPayload = Record<string, unknown> & {
  event: string;
  message: string;
  timestamp?: string;
};

declare global {
  interface Window {
    dataLayer?: TrackingPayload[];
  }
}

const getTimestamp = () => new Date().toISOString();

const toKilobytes = (bytes?: number) => {
  if (typeof bytes !== 'number' || Number.isNaN(bytes)) {
    return undefined;
  }
  return Math.round(bytes / 1024);
};

const pushToDataLayer = (payload: TrackingPayload) => {
  if (typeof window === 'undefined') {
    return;
  }
  if (!Array.isArray(window.dataLayer)) {
    window.dataLayer = [];
  }
  window.dataLayer.push({
    timestamp: getTimestamp(),
    ...payload,
  });
};

export const trackImageUpload = (params: {
  source: UploadSource;
  fileType?: string | null;
  fileSizeBytes?: number;
}) => {
  const { source, fileType, fileSizeBytes } = params;
  const normalizedType = fileType ?? 'unknown';
  pushToDataLayer({
    event: 'facestyle_image_upload',
    message: `Image uploaded via ${source}${normalizedType ? ` (${normalizedType})` : ''}`.trim(),
    uploadSource: source,
    fileType: normalizedType,
    fileSizeKb: toKilobytes(fileSizeBytes),
  });
};

export const trackImageProcessingStart = (params: {
  styleIds: string[];
  styleNames: string[];
  hasReference: boolean;
  hasCustomPrompt: boolean;
  gender: 'female' | 'male';
}) => {
  const { styleIds, styleNames, hasReference, hasCustomPrompt, gender } = params;
  const styleCount = styleIds.length;
  const descriptor = styleCount > 0
    ? `${styleCount} ${styleCount === 1 ? 'style' : 'styles'}`
    : hasReference
      ? 'reference look'
      : hasCustomPrompt
        ? 'custom prompt'
        : 'default AI look';

  pushToDataLayer({
    event: 'facestyle_image_processing',
    message: `Image processing started with ${descriptor}`,
    styleIds,
    styleNames,
    styleCount,
    hasReference,
    hasCustomPrompt,
    gender,
  });
};

export const trackStyleApplied = (params: {
  styleIds: string[];
  styleNames: string[];
  hasReference: boolean;
  hasCustomPrompt: boolean;
  gender: 'female' | 'male';
  processingTimeMs?: number | null;
  resultLabel: string;
}) => {
  const { styleIds, styleNames, hasReference, hasCustomPrompt, gender, processingTimeMs, resultLabel } = params;
  pushToDataLayer({
    event: 'facestyle_style_applied',
    message: `Image styling complete: ${resultLabel}`,
    styleIds,
    styleNames,
    styleCount: styleIds.length,
    hasReference,
    hasCustomPrompt,
    gender,
    processingTimeMs: typeof processingTimeMs === 'number' ? Math.max(processingTimeMs, 0) : undefined,
  });
};

