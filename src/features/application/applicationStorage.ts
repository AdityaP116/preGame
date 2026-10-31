/**
 * Application Progress Persistence
 *
 * Stores only the minimal progress marker needed to resume the video submission
 * step on the same browser/device without requiring accounts, authentication,
 * or storing any personal application details (such as names, contact info, etc.).
 */

export interface ApplicationProgressMarker {
  step: 'video_submission';
  applicationId: string;
  updatedAt: number;
}

export const APPLICATION_PROGRESS_STORAGE_KEY = 'pregame_applicant_progress';

/**
 * Saves a progress marker indicating that the application form was successfully
 * submitted and the applicant is now on the video submission step.
 */
export function saveApplicationProgress(applicationId: string): void {
  if (typeof window === 'undefined' || !applicationId) return;

  try {
    const marker: ApplicationProgressMarker = {
      step: 'video_submission',
      applicationId: applicationId.trim(),
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(
      APPLICATION_PROGRESS_STORAGE_KEY,
      JSON.stringify(marker)
    );
  } catch {
    // Gracefully handle storage quota or private-browsing security errors
  }
}

/**
 * Retrieves the saved progress marker if present and valid.
 * Automatically clears and ignores any corrupt or malformed entries.
 */
export function loadApplicationProgress(): ApplicationProgressMarker | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(APPLICATION_PROGRESS_STORAGE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    if (
      data &&
      typeof data === 'object' &&
      data.step === 'video_submission' &&
      typeof data.applicationId === 'string' &&
      data.applicationId.trim().length > 0
    ) {
      return {
        step: 'video_submission',
        applicationId: data.applicationId.trim(),
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
      };
    }

    // Corrupt or invalid shape: remove marker to default cleanly to normal form
    window.localStorage.removeItem(APPLICATION_PROGRESS_STORAGE_KEY);
    return null;
  } catch {
    try {
      window.localStorage.removeItem(APPLICATION_PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore
    }
    return null;
  }
}

/**
 * Clears the progress marker when the full application process is complete
 * or when the applicant explicitly requests to start a new application.
 */
export function clearApplicationProgress(): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(APPLICATION_PROGRESS_STORAGE_KEY);
  } catch {
    // Gracefully handle storage access errors
  }
}
