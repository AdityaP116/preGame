import type { ApplicationFormData } from './application.types';

export const GOOGLE_APPS_SCRIPT_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbzoD_4APN7HXmcxHMhvaJj0NfEFOhGoXiSaQMMblTLT57uvNb6KTJaIHGIO7VdqapM3/exec';

export interface ApplicationSubmissionPayload {
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  whatsapp: string;
  email: string;
  birthState: string;
  birthCity: string;
  residenceState: string;
  residenceCity: string;
  instagram: string;
  youtube: string;
  otherSocial: string;
  edge: string;
  occupation: string;
  aboutYou: string;
  hearAbout: string;
  termsAccepted: boolean;
  privacyAccepted: boolean;
  videoDriveLink: string;
}

export interface ApplicationSubmissionResult {
  success: boolean;
  applicationId?: string;
  error?: string;
}

/**
 * Maps the frontend form data structure to the exact Google Apps Script expected payload schema.
 */
export function mapFormDataToPayload(data: ApplicationFormData): ApplicationSubmissionPayload {
  return {
    firstName: (data.firstName || '').trim(),
    lastName: (data.lastName || '').trim(),
    dob: data.dateOfBirth || '',
    gender: data.gender || '',
    whatsapp: (data.whatsappNumber || '').replace(/\D/g, ''),
    email: (data.emailAddress || '').trim(),
    birthState: (data.birthState || '').trim(),
    birthCity: (data.birthCity || '').trim(),
    residenceState: (data.sameAsBirth ? data.birthState : data.residenceState || '').trim(),
    residenceCity: (data.sameAsBirth ? data.birthCity : data.residenceCity || '').trim(),
    instagram: (data.instagramUrl || '').trim(),
    youtube: (data.youtubeUrl || '').trim(),
    otherSocial: (data.otherUrl || '').trim(),
    edge: (data.talent || '').trim(),
    occupation: data.occupation || '',
    aboutYou: (data.aboutYou || '').trim(),
    hearAbout: (data.discoverySource || '').trim(),
    termsAccepted: Boolean(data.agreedToTerms),
    privacyAccepted: Boolean(data.consentedToPrivacy),
    videoDriveLink: (data.videoDriveLink || '').trim(),
  };
}

/**
 * Submits the application form payload to the Google Apps Script Web App.
 */
export async function submitApplication(
  data: ApplicationFormData
): Promise<ApplicationSubmissionResult> {
  const payload = mapFormDataToPayload(data);

  const response = await fetch(GOOGLE_APPS_SCRIPT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Submission failed (status: ${response.status}). Please try again.`);
  }

  const resultText = await response.text();
  try {
    const json = JSON.parse(resultText);
    if (json.success === false) {
      return {
        success: false,
        error: json.error || 'Failed to submit application. Please check your details and try again.',
      };
    }
    return {
      success: true,
      applicationId: json.applicationId || json.ref || undefined,
    };
  } catch {
    // If response is not standard JSON but HTTP 200 OK was returned
    return {
      success: true,
    };
  }
}

export interface VideoSubmissionRequest {
  applicationId: string;
  videoDriveLink: string;
}

/**
 * Updates the existing application record with the participant's video Google Drive folder link.
 */
export async function submitVideoLink({
  applicationId,
  videoDriveLink,
}: VideoSubmissionRequest): Promise<ApplicationSubmissionResult> {
  const payload: Record<string, unknown> = {
    action: 'updateVideo',
    applicationId,
    videoDriveLink: videoDriveLink.trim(),
  };

  const response = await fetch(GOOGLE_APPS_SCRIPT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Video submission failed (status: ${response.status}). Please try again.`);
  }

  const resultText = await response.text();
  try {
    const json = JSON.parse(resultText);
    if (json.success === false) {
      return {
        success: false,
        error: json.error || 'Failed to submit video link. Please try again.',
      };
    }
    return {
      success: true,
      applicationId: json.applicationId || applicationId,
    };
  } catch {
    return {
      success: true,
      applicationId,
    };
  }
}
