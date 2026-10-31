export type Gender = 'male' | 'female' | 'non-binary' | 'prefer-not-to-say' | '';

export type Occupation =
  | 'Student'
  | 'Working Professional'
  | 'Self-Employed / Entrepreneur'
  | 'Unemployed'
  | 'Other'
  | '';

export type DiscoverySource =
  | 'Instagram'
  | 'YouTube'
  | 'Friend / Word of Mouth'
  | 'College / Campus'
  | 'Event'
  | 'Other'
  | '';

export interface ApplicationFormData {
  // 01 — Place of Birth
  birthState: string;
  birthCity: string;

  // 02 — Place of Residence
  sameAsBirth: boolean;
  residenceState: string;
  residenceCity: string;

  // 03 — Personal Details
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  whatsappNumber: string;
  emailAddress: string;

  // 04 — Social Presence
  instagramUrl: string;
  youtubeUrl: string;
  otherUrl: string;

  // 05 — You
  talent: string;
  occupation: Occupation;
  aboutYou: string;

  // Optional Discovery Field
  discoverySource: DiscoverySource;

  // 06 — Final Consent
  agreedToTerms: boolean;
  consentedToPrivacy: boolean;

  // Video Drive Link (Supported / Optional)
  videoDriveLink?: string;
}

export type FormErrors = Partial<Record<keyof ApplicationFormData, string>>;

export const INITIAL_APPLICATION_FORM_DATA: ApplicationFormData = {
  birthState: '',
  birthCity: '',
  sameAsBirth: false,
  residenceState: '',
  residenceCity: '',
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
  whatsappNumber: '',
  emailAddress: '',
  instagramUrl: '',
  youtubeUrl: '',
  otherUrl: '',
  talent: '',
  occupation: '',
  aboutYou: '',
  discoverySource: '',
  agreedToTerms: false,
  consentedToPrivacy: false,
  videoDriveLink: '',
};

/**
 * Validates whether a provided string is a valid web URL.
 * Handles both protocol-prefixed (https://) and standard web domain links (youtube.com/...).
 */
export function isValidUrl(urlString: string): boolean {
  const trimmed = urlString.trim();
  if (!trimmed) return true;

  try {
    const hasProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed);
    const urlToTest = hasProtocol ? trimmed : `https://${trimmed}`;
    const parsed = new URL(urlToTest);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return Boolean(
      parsed.hostname &&
      parsed.hostname.includes('.') &&
      !parsed.hostname.startsWith('.') &&
      !parsed.hostname.endsWith('.')
    );
  } catch {
    return false;
  }
}

export function validateApplicationForm(data: ApplicationFormData): FormErrors {
  const errors: FormErrors = {};

  // 01 — Place of Birth
  if (!data.birthState.trim()) {
    errors.birthState = 'State is required.';
  }
  if (!data.birthCity.trim()) {
    errors.birthCity = 'City is required.';
  }

  // 02 — Place of Residence
  if (!data.sameAsBirth) {
    if (!data.residenceState.trim()) {
      errors.residenceState = 'Residence state is required.';
    }
    if (!data.residenceCity.trim()) {
      errors.residenceCity = 'Residence city is required.';
    }
  }

  // 03 — Personal Details
  if (!data.firstName.trim()) {
    errors.firstName = 'First name is required.';
  }
  if (!data.lastName.trim()) {
    errors.lastName = 'Last name is required.';
  }
  if (!data.dateOfBirth.trim()) {
    errors.dateOfBirth = 'Date of birth is required.';
  } else {
    // Check minimum age (at least 18 on submission date)
    const today = new Date();
    const dobMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(data.dateOfBirth.trim());
    let age: number;

    if (dobMatch) {
      const birthYear = parseInt(dobMatch[1], 10);
      const birthMonth = parseInt(dobMatch[2], 10);
      const birthDay = parseInt(dobMatch[3], 10);

      age = today.getFullYear() - birthYear;
      const monthDiff = today.getMonth() + 1 - birthMonth;
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDay)) {
        age--;
      }
    } else {
      const dob = new Date(data.dateOfBirth);
      if (isNaN(dob.getTime())) {
        age = -1;
      } else {
        age = today.getFullYear() - dob.getFullYear();
        const monthDiff = today.getMonth() - dob.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
          age--;
        }
      }
    }

    if (isNaN(age) || age < 18) {
      errors.dateOfBirth = 'Participants must be at least 18 years of age.';
    }
  }

  if (!data.gender) {
    errors.gender = 'Please select a gender.';
  }

  const cleanPhone = data.whatsappNumber.replace(/\D/g, '');
  if (!cleanPhone) {
    errors.whatsappNumber = 'WhatsApp number is required.';
  } else if (cleanPhone.length !== 10) {
    errors.whatsappNumber = 'Please enter a valid 10-digit Indian mobile number.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.emailAddress.trim()) {
    errors.emailAddress = 'Email address is required.';
  } else if (!emailRegex.test(data.emailAddress.trim())) {
    errors.emailAddress = 'Please enter a valid email address.';
  }

  // 04 — Social Presence
  if (!data.instagramUrl.trim()) {
    errors.instagramUrl = 'Instagram handle or profile link is required.';
  }

  if (data.youtubeUrl && data.youtubeUrl.trim()) {
    if (!isValidUrl(data.youtubeUrl)) {
      errors.youtubeUrl = 'Please enter a valid URL.';
    }
  }

  // 05 — You
  if (!data.talent.trim()) {
    errors.talent = 'Please tell us what you are exceptionally good at.';
  }

  if (!data.occupation) {
    errors.occupation = 'Please select your occupation.';
  }

  // 06 — Final Consent
  if (!data.agreedToTerms) {
    errors.agreedToTerms = 'You must agree to the PREGAME terms and conditions to proceed.';
  }

  if (!data.consentedToPrivacy) {
    errors.consentedToPrivacy = 'Your consent to data handling is required to submit this application.';
  }

  return errors;
}
