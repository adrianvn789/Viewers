/**
 * AI Service API client for the horus-ai extension.
 *
 * Provides typed functions for communicating with the AI backend:
 * - Structure catalog (regions, structures, search)
 * - Segmentation trigger
 *
 * Base URL is derived from window.location.origin + '/api/v1/ai'.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Structure {
  id: string;
  name_en: string;
  name_es: string;
  task: string;
  label_index: number;
  region: string;
  color_rgb: [number, number, number];
  type: 'anatomical' | 'pathology';
  supported: boolean;
}

export interface Region {
  id: string;
  name_en: string;
  name_es: string;
  default_structures: string[];
}

export interface StructureCatalog {
  version: string;
  regions: Region[];
  structures: Structure[];
}

export interface TriggerSegmentationResponse {
  status: string;
  structures: string[];
  skipped_already_done: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const AI_BASE_URL = '/api/v1/ai';

function getAuthHeaders(): Record<string, string> {
  // The OHIF DICOMweb proxy already forwards cookies / auth headers.
  // For direct AI service calls we rely on the same session cookie that
  // Nginx forwards to the AI backend.  No explicit token needed when
  // the request goes through the reverse proxy on the same origin.
  return {};
}

// ---------------------------------------------------------------------------
// Structure Catalog
// ---------------------------------------------------------------------------

/**
 * Fetch the full structure catalog (regions + structures) with localized names.
 */
export async function fetchStructureCatalog(lang: string = 'en'): Promise<StructureCatalog> {
  const response = await fetch(`${AI_BASE_URL}/structures?lang=${lang}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch structure catalog: ${response.status}`);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// Segmentation Trigger
// ---------------------------------------------------------------------------

/**
 * Trigger segmentation for a study with the given structure IDs.
 *
 * Returns 202 when segmentation is queued, 200 when all structures
 * were already segmented.
 */
export async function triggerSegmentation(
  studyId: string,
  structureIds: string[]
): Promise<TriggerSegmentationResponse> {
  const response = await fetch(`${AI_BASE_URL}/studies/${studyId}/segment`, {
    method: 'POST',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ structures: structureIds }),
  });
  if (!response.ok) {
    throw new Error(`Failed to trigger segmentation: ${response.status}`);
  }
  return response.json();
}
