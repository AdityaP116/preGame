import { useState, useMemo, useCallback, useEffect, useRef, memo, lazy, Suspense, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  type ApplicationFormData,
  type FormErrors,
  type Gender,
  type Occupation,
  type DiscoverySource,
  INITIAL_APPLICATION_FORM_DATA,
  validateApplicationForm,
} from './application.types';
import { submitApplication, submitVideoLink } from './applicationApi';
import { INDIAN_STATES } from './indiaLocations';
import { PregameDropdown } from './PregameDropdown';
import type { LegalDocType } from './LegalModal';
import { useExperienceStore } from '../../store/useExperienceStore';
import { soundManager } from '../../lib/soundManager';
import {
  saveApplicationProgress,
  loadApplicationProgress,
  clearApplicationProgress,
  APPLICATION_PROGRESS_STORAGE_KEY,
} from './applicationStorage';
import './application.css';

const STATE_OPTIONS = INDIAN_STATES.map((s) => s.name);

// The form shell can be opened without paying the download/parse cost of its
// optional overlays. Import each only when the corresponding UI is requested.
const LegalModal = lazy(() => import('./LegalModal').then((m) => ({ default: m.LegalModal })));
const DaresListOverlay = lazy(() => import('../dares/DaresListOverlay').then((m) => ({ default: m.DaresListOverlay })));
const VideoSubmissionGuideModal = lazy(() =>
  import('./VideoSubmissionGuideModal').then((m) => ({ default: m.VideoSubmissionGuideModal }))
);

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non-binary', label: 'Non-Binary' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

/* =========================================================================
 * MEMOIZED SECTION COMPONENTS (Prevents entire form re-rendering on typing)
 * ========================================================================= */

interface PlaceOfBirthSectionProps {
  birthState: string;
  birthCity: string;
  birthCityOptions: string[];
  birthStateError?: string;
  birthCityError?: string;
  onChange: (
    e:
      | ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
      | { target: { name: string; value: string; type: string } }
  ) => void;
}

const PlaceOfBirthSection = memo(function PlaceOfBirthSection({
  birthState,
  birthCity,
  birthCityOptions,
  birthStateError,
  birthCityError,
  onChange,
}: PlaceOfBirthSectionProps) {
  return (
    <section className="form-section">
      <div className="form-section-header">
        <span className="form-section-number">01</span>
        <h2 className="form-section-heading">PLACE OF BIRTH</h2>
        <p className="form-section-desc">Where you were born and where your story began.</p>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label htmlFor="birthState" className="form-label">
            State <span className="form-label-required">*</span>
          </label>
          <PregameDropdown
            id="birthState"
            name="birthState"
            value={birthState}
            options={STATE_OPTIONS}
            placeholder="Select State / Territory"
            onChange={onChange}
            hasError={Boolean(birthStateError)}
            ariaRequired
          />
          {birthStateError && <span className="form-error-msg">{birthStateError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="birthCity" className="form-label">
            City <span className="form-label-required">*</span>
          </label>
          {birthCityOptions.length > 0 ? (
            <PregameDropdown
              id="birthCity"
              name="birthCity"
              value={birthCity}
              options={birthCityOptions}
              placeholder="Select City"
              onChange={onChange}
              hasError={Boolean(birthCityError)}
              ariaRequired
            />
          ) : (
            <input
              type="text"
              id="birthCity"
              name="birthCity"
              value={birthCity}
              onChange={onChange}
              placeholder={birthState ? 'Enter your city' : 'Select state first'}
              disabled={!birthState}
              className={`form-input ${birthCityError ? 'form-input--error' : ''}`}
              aria-required="true"
            />
          )}
          {birthCityError && <span className="form-error-msg">{birthCityError}</span>}
        </div>
      </div>
    </section>
  );
});

interface PlaceOfResidenceSectionProps {
  sameAsBirth: boolean;
  birthState: string;
  birthCity: string;
  residenceState: string;
  residenceCity: string;
  residenceCityOptions: string[];
  residenceStateError?: string;
  residenceCityError?: string;
  onChange: (
    e:
      | ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
      | { target: { name: string; value: string; type: string } }
  ) => void;
}

const PlaceOfResidenceSection = memo(function PlaceOfResidenceSection({
  sameAsBirth,
  birthState,
  birthCity,
  residenceState,
  residenceCity,
  residenceCityOptions,
  residenceStateError,
  residenceCityError,
  onChange,
}: PlaceOfResidenceSectionProps) {
  const effectiveState = sameAsBirth ? birthState : residenceState;
  const effectiveCity = sameAsBirth ? birthCity : residenceCity;

  return (
    <section className="form-section">
      <div className="form-section-header">
        <span className="form-section-number">02</span>
        <h2 className="form-section-heading">PLACE OF RESIDENCE</h2>
        <p className="form-section-desc">Where you currently live.</p>
      </div>

      <label className="form-checkbox-row" style={{ marginBottom: 4 }}>
        <input
          type="checkbox"
          name="sameAsBirth"
          checked={sameAsBirth}
          onChange={onChange}
          className="form-checkbox-input"
        />
        <span className="form-checkbox-label" style={{ fontWeight: 600 }}>
          Same as place of birth
        </span>
      </label>

      <div className="form-grid-2">
        <div className="form-group">
          <label htmlFor="residenceState" className="form-label">
            State <span className="form-label-required">*</span>
          </label>
          <PregameDropdown
            id="residenceState"
            name="residenceState"
            value={effectiveState}
            options={STATE_OPTIONS}
            placeholder="Select State / Territory"
            onChange={onChange}
            disabled={sameAsBirth}
            hasError={Boolean(residenceStateError)}
            ariaRequired
          />
          {residenceStateError && <span className="form-error-msg">{residenceStateError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="residenceCity" className="form-label">
            City <span className="form-label-required">*</span>
          </label>
          {residenceCityOptions.length > 0 ? (
            <PregameDropdown
              id="residenceCity"
              name="residenceCity"
              value={effectiveCity}
              options={residenceCityOptions}
              placeholder="Select City"
              onChange={onChange}
              disabled={sameAsBirth}
              hasError={Boolean(residenceCityError)}
              ariaRequired
            />
          ) : (
            <input
              type="text"
              id="residenceCity"
              name="residenceCity"
              value={effectiveCity}
              onChange={onChange}
              placeholder={
                sameAsBirth
                  ? birthCity || 'Same as birth'
                  : residenceState
                    ? 'Enter your current city'
                    : 'Select state first'
              }
              disabled={sameAsBirth || !residenceState}
              className={`form-input ${residenceCityError ? 'form-input--error' : ''}`}
              aria-required="true"
            />
          )}
          {residenceCityError && <span className="form-error-msg">{residenceCityError}</span>}
        </div>
      </div>
    </section>
  );
});

interface PersonalDetailsSectionProps {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  whatsappNumber: string;
  emailAddress: string;
  firstNameError?: string;
  lastNameError?: string;
  dateOfBirthError?: string;
  genderError?: string;
  whatsappError?: string;
  emailError?: string;
  onChange: (
    e:
      | ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
      | { target: { name: string; value: string; type: string } }
  ) => void;
}

const PersonalDetailsSection = memo(function PersonalDetailsSection({
  firstName,
  lastName,
  dateOfBirth,
  gender,
  whatsappNumber,
  emailAddress,
  firstNameError,
  lastNameError,
  dateOfBirthError,
  genderError,
  whatsappError,
  emailError,
  onChange,
}: PersonalDetailsSectionProps) {
  const maxDobDate = useMemo(() => new Date().toISOString().split('T')[0], []);

  return (
    <section className="form-section">
      <div className="form-section-header">
        <span className="form-section-number">03</span>
        <h2 className="form-section-heading">PERSONAL DETAILS</h2>
        <p className="form-section-desc">Your verified contact and identity information.</p>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label htmlFor="firstName" className="form-label">
            First Name <span className="form-label-required">*</span>
          </label>
          <input
            type="text"
            id="firstName"
            name="firstName"
            value={firstName}
            onChange={onChange}
            placeholder="e.g. Aryan"
            className={`form-input ${firstNameError ? 'form-input--error' : ''}`}
            aria-required="true"
          />
          {firstNameError && <span className="form-error-msg">{firstNameError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="lastName" className="form-label">
            Last Name <span className="form-label-required">*</span>
          </label>
          <input
            type="text"
            id="lastName"
            name="lastName"
            value={lastName}
            onChange={onChange}
            placeholder="e.g. Sharma"
            className={`form-input ${lastNameError ? 'form-input--error' : ''}`}
            aria-required="true"
          />
          {lastNameError && <span className="form-error-msg">{lastNameError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="dateOfBirth" className="form-label">
            Date of Birth <span className="form-label-required">*</span>
          </label>
          <input
            type="date"
            id="dateOfBirth"
            name="dateOfBirth"
            value={dateOfBirth}
            onChange={onChange}
            max={maxDobDate}
            className={`form-input ${dateOfBirthError ? 'form-input--error' : ''}`}
            aria-required="true"
            onClick={(e) => {
              if (window.innerWidth <= 768) {
                try {
                  e.currentTarget.showPicker?.();
                } catch (err) {
                  // Ignore if unsupported
                }
              }
            }}
            onFocus={(e) => {
              if (window.innerWidth <= 768) {
                // Prevent keyboard on Android by blurring. iOS handles this natively.
                if (/android/i.test(navigator.userAgent) && 'showPicker' in HTMLInputElement.prototype) {
                  e.currentTarget.blur();
                }
              }
            }}
            onKeyDown={(e) => {
              if (window.innerWidth <= 768) {
                e.preventDefault();
              }
            }}
          />
          {dateOfBirthError && <span className="form-error-msg">{dateOfBirthError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="gender" className="form-label">
            Gender <span className="form-label-required">*</span>
          </label>
          <PregameDropdown
            id="gender"
            name="gender"
            value={gender}
            options={GENDER_OPTIONS}
            placeholder="Select Gender"
            onChange={onChange}
            hasError={Boolean(genderError)}
            ariaRequired
          />
          {genderError && <span className="form-error-msg">{genderError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="whatsappNumber" className="form-label">
            WhatsApp Number <span className="form-label-required">*</span>
          </label>
          <div className="form-phone-wrapper">
            <span className="form-phone-prefix">+91</span>
            <input
              type="tel"
              id="whatsappNumber"
              name="whatsappNumber"
              value={whatsappNumber}
              onChange={onChange}
              placeholder="10-digit mobile number"
              maxLength={10}
              className={`form-input ${whatsappError ? 'form-input--error' : ''}`}
              aria-required="true"
            />
          </div>
          {whatsappError && <span className="form-error-msg">{whatsappError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="emailAddress" className="form-label">
            Email Address <span className="form-label-required">*</span>
          </label>
          <input
            type="email"
            id="emailAddress"
            name="emailAddress"
            value={emailAddress}
            onChange={onChange}
            placeholder="name@example.com"
            className={`form-input ${emailError ? 'form-input--error' : ''}`}
            aria-required="true"
          />
          {emailError && <span className="form-error-msg">{emailError}</span>}
        </div>
      </div>
    </section>
  );
});

interface SocialPresenceSectionProps {
  instagramUrl: string;
  youtubeUrl: string;
  otherUrl: string;
  instagramError?: string;
  youtubeError?: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

const SocialPresenceSection = memo(function SocialPresenceSection({
  instagramUrl,
  youtubeUrl,
  otherUrl,
  instagramError,
  youtubeError,
  onChange,
}: SocialPresenceSectionProps) {
  return (
    <section className="form-section">
      <div className="form-section-header">
        <span className="form-section-number">04</span>
        <h2 className="form-section-heading">SOCIAL PRESENCE</h2>
        <p className="form-section-desc">
          Show us where you create, connect and express yourself.
        </p>
      </div>

      <div className="form-grid-1">
        <div className="form-group">
          <label htmlFor="instagramUrl" className="form-label">
            Instagram <span className="form-label-required">*</span>
          </label>
          <input
            type="text"
            id="instagramUrl"
            name="instagramUrl"
            value={instagramUrl}
            onChange={onChange}
            placeholder="Instagram profile link or @handle"
            className={`form-input ${instagramError ? 'form-input--error' : ''}`}
            aria-required="true"
          />
          {instagramError && <span className="form-error-msg">{instagramError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="youtubeUrl" className="form-label">
            YouTube <span className="form-label-optional">(Optional)</span>
          </label>
          <input
            type="text"
            id="youtubeUrl"
            name="youtubeUrl"
            value={youtubeUrl}
            onChange={onChange}
            placeholder="YouTube channel link or audition video link"
            className={`form-input ${youtubeError ? 'form-input--error' : ''}`}
          />
          {youtubeError && <span className="form-error-msg">{youtubeError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="otherUrl" className="form-label">
            Other <span className="form-label-optional">(Optional)</span>
          </label>
          <input
            type="text"
            id="otherUrl"
            name="otherUrl"
            value={otherUrl}
            onChange={onChange}
            placeholder="Other social / website / portfolio link"
            className="form-input"
          />
        </div>
      </div>
    </section>
  );
});

interface YouSectionProps {
  talent: string;
  occupation: Occupation;
  aboutYou: string;
  talentError?: string;
  occupationError?: string;
  onChange: (e: ChangeEvent<HTMLSelectElement | HTMLTextAreaElement>) => void;
}

const YouSection = memo(function YouSection({
  talent,
  occupation,
  aboutYou,
  talentError,
  occupationError,
  onChange,
}: YouSectionProps) {
  return (
    <section className="form-section">
      <div className="form-section-header">
        <span className="form-section-number">05</span>
        <h2 className="form-section-heading">YOU</h2>
        <p className="form-section-desc">
          What makes you unforgettable in a high-stakes arena?
        </p>
      </div>

      <div className="form-grid-1">
        <div className="form-group">
          <label htmlFor="talent" className="form-label">
            What is your Edge? <span className="form-label-required">*</span>
          </label>
          <textarea
            id="talent"
            name="talent"
            rows={4}
            value={talent}
            onChange={onChange}
            placeholder="Tell us what you’re exceptionally good at."
            className={`form-textarea ${talentError ? 'form-textarea--error' : ''}`}
            aria-required="true"
          />
          {talentError && <span className="form-error-msg">{talentError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="occupation" className="form-label">
            What is your occupation? <span className="form-label-required">*</span>
          </label>
          <select
            id="occupation"
            name="occupation"
            value={occupation}
            onChange={onChange}
            className={`form-select ${occupationError ? 'form-select--error' : ''}`}
            aria-required="true"
          >
            <option value="">Select Occupation</option>
            <option value="Student">Student</option>
            <option value="Working Professional">Working Professional</option>
            <option value="Self-Employed / Entrepreneur">Self-Employed / Entrepreneur</option>
            <option value="Unemployed">Unemployed</option>
            <option value="Other">Other</option>
          </select>
          {occupationError && <span className="form-error-msg">{occupationError}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="aboutYou" className="form-label">
            Tell us about yourself <span className="form-label-optional">(Optional)</span>
          </label>
          <textarea
            id="aboutYou"
            name="aboutYou"
            rows={3}
            value={aboutYou}
            onChange={onChange}
            placeholder="A quick story, personality trait, or why you want to enter PREGAME."
            className="form-textarea"
          />
        </div>
      </div>
    </section>
  );
});

interface DiscoverySourceSectionProps {
  discoverySource: DiscoverySource;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
}

const DiscoverySourceSection = memo(function DiscoverySourceSection({
  discoverySource,
  onChange,
}: DiscoverySourceSectionProps) {
  return (
    <section className="form-section">
      <div className="form-section-header">
        <h2 className="form-section-heading form-section-heading--wrap">
          How did you hear about PREGAME?
        </h2>
      </div>

      <div className="form-group">
        <select
          id="discoverySource"
          name="discoverySource"
          value={discoverySource}
          onChange={onChange}
          className="form-select"
        >
          <option value="">Select Source (Optional)</option>
          <option value="Instagram">Instagram</option>
          <option value="YouTube">YouTube</option>
          <option value="Friend / Word of Mouth">Friend / Word of Mouth</option>
          <option value="College / Campus">College / Campus</option>
          <option value="Event">Event</option>
          <option value="Other">Other</option>
        </select>
      </div>
    </section>
  );
});

interface FinalConsentSectionProps {
  agreedToTerms: boolean;
  consentedToPrivacy: boolean;
  termsError?: string;
  privacyError?: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onOpenLegal: (type: LegalDocType) => void;
}

const FinalConsentSection = memo(function FinalConsentSection({
  agreedToTerms,
  consentedToPrivacy,
  termsError,
  privacyError,
  onChange,
  onOpenLegal,
}: FinalConsentSectionProps) {
  return (
    <section className="form-section" style={{ borderBottom: 'none', paddingBottom: 10 }}>
      <div className="form-section-header">
        <span className="form-section-number">06</span>
        <h2 className="form-section-heading">FINAL CONSENT</h2>
        <p className="form-section-desc">
          Please review the legal acknowledgments and agree to proceed.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Checkbox 1 */}
        <div className="form-group">
          <label className="form-checkbox-row">
            <input
              type="checkbox"
              name="agreedToTerms"
              checked={agreedToTerms}
              onChange={onChange}
              className="form-checkbox-input"
              aria-required="true"
            />
            <span className="form-checkbox-label">
              By clicking submit, I confirm that I have read, understood, and unconditionally agreed to the PREGAME{' '}
              <button
                type="button"
                className="form-checkbox-link"
                style={{ background: 'none', border: 'none', padding: 0, font: 'inherit' }}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenLegal('terms');
                }}
              >
                terms and conditions
              </button>
              .
            </span>
          </label>
          {termsError && (
            <span className="form-error-msg" style={{ marginLeft: 36 }}>
              {termsError}
            </span>
          )}
        </div>

        {/* Checkbox 2 */}
        <div className="form-group">
          <label className="form-checkbox-row">
            <input
              type="checkbox"
              name="consentedToPrivacy"
              checked={consentedToPrivacy}
              onChange={onChange}
              className="form-checkbox-input"
              aria-required="true"
            />
            <span className="form-checkbox-label">
              By submitting this form, you consent to us collecting and using your personal details
              such as name, date of birth, gender, WhatsApp number, email, place of birth and residence,
              social media handles, PREGAME details, audition video links, social media handles, and any other
              personal facts you have shared with us in the application form for reviewing your application,
              sending event updates, and planning the PREGAME show. For details on how we handle your data,
              please read our full{' '}
              <button
                type="button"
                className="form-checkbox-link"
                style={{ background: 'none', border: 'none', padding: 0, font: 'inherit' }}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenLegal('privacy');
                }}
              >
                Privacy Policy
              </button>
              , including the Notice for Consent section.
            </span>
          </label>
          {privacyError && (
            <span className="form-error-msg" style={{ marginLeft: 36 }}>
              {privacyError}
            </span>
          )}
        </div>
      </div>
    </section>
  );
});

/* =========================================================================
 * MAIN APPLICATION FORM ROOT
 * ========================================================================= */

interface ApplicationFormProps {
  isOpen: boolean;
  initialShowGuide?: boolean;
  onClose: () => void;
}

export function ApplicationForm({ isOpen, initialShowGuide, onClose }: ApplicationFormProps) {
  const [formData, setFormData] = useState<ApplicationFormData>(INITIAL_APPLICATION_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(() => {
    const saved = loadApplicationProgress();
    return saved?.step === 'video_submission';
  });
  const [activeLegalModal, setActiveLegalModal] = useState<LegalDocType>(null);
  const [applicationRef, setApplicationRef] = useState<string>(() => {
    const saved = loadApplicationProgress();
    return saved?.applicationId || '';
  });

  // Video Submission State
  const [videoDriveLink, setVideoDriveLink] = useState('');
  const [videoConsent, setVideoConsent] = useState(false);
  const [videoErrors, setVideoErrors] = useState<{ driveLink?: string; consent?: string; general?: string }>({});
  const [isVideoSubmitting, setIsVideoSubmitting] = useState(false);
  const [isVideoSubmitted, setIsVideoSubmitted] = useState(false);
  const [isDaresOverlayOpen, setIsDaresOverlayOpen] = useState(false);
  const [isUploadInstructionsOpen, setIsUploadInstructionsOpen] = useState(Boolean(initialShowGuide));

  useEffect(() => {
    if (initialShowGuide) {
      setIsUploadInstructionsOpen(true);
    }
  }, [initialShowGuide]);

  // Check and restore application progress if applicant returns to video submission
  useEffect(() => {
    if (isOpen && !isVideoSubmitted) {
      const saved = loadApplicationProgress();
      if (saved && saved.step === 'video_submission') {
        setIsSubmitted(true);
        setApplicationRef(saved.applicationId);
      }
    }
  }, [isOpen, isVideoSubmitted]);

  // Synchronize across tabs if progress is updated or cleared
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === APPLICATION_PROGRESS_STORAGE_KEY) {
        if (!e.newValue) {
          setIsSubmitted(false);
          setApplicationRef('');
        } else {
          try {
            const data = JSON.parse(e.newValue);
            if (data?.step === 'video_submission' && typeof data.applicationId === 'string' && data.applicationId.trim()) {
              setIsSubmitted(true);
              setApplicationRef(data.applicationId.trim());
            }
          } catch {
            // Ignore parse error
          }
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const lenis = useExperienceStore((state) => state.lenis);
  const setFormOpen = useExperienceStore((state) => state.setFormOpen);
  const formTopRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Pause / Resume Lenis background smooth scrolling and 3D render loop when application form opens
  useEffect(() => {
    if (isOpen) {
      lenis?.stop();
      setFormOpen(true);
      document.body.style.overflow = 'hidden';
    } else {
      lenis?.start();
      setFormOpen(false);
      document.body.style.overflow = '';
    }
    return () => {
      lenis?.start();
      setFormOpen(false);
      document.body.style.overflow = '';
    };
  }, [isOpen, activeLegalModal, lenis, setFormOpen]);

  // Cities for Place of Birth
  const birthCities = useMemo(() => {
    const selectedState = INDIAN_STATES.find((s) => s.name === formData.birthState);
    return selectedState ? selectedState.cities : [];
  }, [formData.birthState]);

  // Memoized stable birth city options
  const birthCityOptions = useMemo(
    () => (birthCities.length > 0 ? [...birthCities, 'Other'] : []),
    [birthCities]
  );

  // Cities for Place of Residence
  const residenceCities = useMemo(() => {
    const stateName = formData.sameAsBirth ? formData.birthState : formData.residenceState;
    const selectedState = INDIAN_STATES.find((s) => s.name === stateName);
    return selectedState ? selectedState.cities : [];
  }, [formData.sameAsBirth, formData.birthState, formData.residenceState]);

  // Memoized stable residence city options
  const residenceCityOptions = useMemo(
    () => (residenceCities.length > 0 ? [...residenceCities, 'Other'] : []),
    [residenceCities]
  );

  const handleInputChange = useCallback(
    (
      e:
        | ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
        | { target: { name: string; value: string; type?: string; checked?: boolean } }
    ) => {
      const { name, value, type } = e.target;
      const checked = (e.target as HTMLInputElement).checked ?? false;

      setFormData((prev) => {
        const updated = {
          ...prev,
          [name]: type === 'checkbox' ? checked : value,
        };

        // If toggling sameAsBirth
        if (name === 'sameAsBirth') {
          if (checked) {
            updated.residenceState = prev.birthState;
            updated.residenceCity = prev.birthCity;
          }
        }

        // If updating birthState and sameAsBirth is true
        if (name === 'birthState' && prev.sameAsBirth) {
          updated.residenceState = value;
          updated.residenceCity = '';
        }

        // If updating birthCity and sameAsBirth is true
        if (name === 'birthCity' && prev.sameAsBirth) {
          updated.residenceCity = value;
        }

        return updated;
      });

      // Clear field error and submission error on edit (without scheduling unnecessary re-renders)
      setSubmitError((prev) => (prev !== null ? null : prev));
      setErrors((prev) => {
        if (!prev[name as keyof ApplicationFormData]) return prev;
        const copy = { ...prev };
        delete copy[name as keyof ApplicationFormData];
        return copy;
      });
    },
    []
  );

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (isSubmitting || isSubmitted) return;

      const validationErrors = validateApplicationForm(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);

        // Scroll to the first error
        const firstErrorKey = Object.keys(validationErrors)[0];
        const errorElement = document.querySelector(`[name="${firstErrorKey}"]`);
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      setErrors({});
      setSubmitError(null);
      setIsSubmitting(true);

      try {
        const result = await submitApplication(formData);

        if (result.success) {
          setIsSubmitted(true);
          const fallbackRef = `PG-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
          const assignedRef = result.applicationId || fallbackRef;
          setApplicationRef(assignedRef);
          saveApplicationProgress(assignedRef);

          if (formTopRef.current) {
            formTopRef.current.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (containerRef.current) {
            containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
          }
        } else {
          setSubmitError(result.error || 'Submission could not be completed. Please try again.');
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'A network error occurred while submitting your application. Please check your connection and try again.';
        setSubmitError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, isSubmitting, isSubmitted]
  );

  const handleBackToGame = useCallback(() => {
    soundManager.playButtonClick();
    onClose();

    if (lenis) {
      lenis.start();
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }

    try {
      window.history.replaceState(null, '', '#scene-01');
    } catch {
      // Ignore in restricted environments
    }
  }, [onClose, lenis]);

  const handleVideoSubmit = useCallback(
    async (e?: FormEvent) => {
      if (e) e.preventDefault();
      if (isVideoSubmitting || isVideoSubmitted) return;

      const newErrors: { driveLink?: string; consent?: string } = {};
      const trimmedLink = videoDriveLink.trim();

      if (!trimmedLink) {
        newErrors.driveLink = 'Google Drive folder link is required.';
      }

      if (!videoConsent) {
        newErrors.consent = 'You must agree to the video consent to submit your video.';
      }

      if (Object.keys(newErrors).length > 0) {
        setVideoErrors(newErrors);
        return;
      }

      setVideoErrors({});
      setIsVideoSubmitting(true);

      try {
        const result = await submitVideoLink({
          applicationId: applicationRef,
          videoDriveLink: trimmedLink,
        });

        if (result.success) {
          clearApplicationProgress();
          setIsVideoSubmitted(true);
          if (formTopRef.current) {
            formTopRef.current.scrollTo({ top: 0, behavior: 'smooth' });
          }
        } else {
          setVideoErrors({
            general: result.error || 'Failed to submit video drive link. Please try again.',
          });
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'A network error occurred while submitting your video. Please check your connection and try again.';
        setVideoErrors({ general: message });
      } finally {
        setIsVideoSubmitting(false);
      }
    },
    [isVideoSubmitting, isVideoSubmitted, videoDriveLink, videoConsent, applicationRef]
  );

  const handleStartNewApplication = useCallback(() => {
    soundManager.playButtonClick();
    clearApplicationProgress();
    setFormData(INITIAL_APPLICATION_FORM_DATA);
    setErrors({});
    setSubmitError(null);
    setIsSubmitted(false);
    setApplicationRef('');
    setVideoDriveLink('');
    setVideoConsent(false);
    setVideoErrors({});
    setIsVideoSubmitting(false);
    setIsVideoSubmitted(false);

    if (formTopRef.current) {
      formTopRef.current.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const handleOpenLegalModal = useCallback((type: LegalDocType) => {
    setActiveLegalModal(type);
  }, []);

  // Handle ESC key to dismiss and return to Scene 01
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleBackToGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleBackToGame]);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div
      ref={containerRef}
      data-lenis-prevent
      className={`application-page-wrapper ${isOpen ? 'application-page-wrapper--open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={!isSubmitted && !isVideoSubmitted ? 'application-form-title' : undefined}
      aria-label={isVideoSubmitted ? 'Video Submission Received' : isSubmitted ? 'Application Received' : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleBackToGame();
        }
      }}
    >
      <div className="application-glass-panel" onClick={(e) => e.stopPropagation()}>
        {/* ========================================================
            FIXED TOP HEADER BAR
            Left: PREGAME
            Right: × CLOSE (Preserves Scene 01 return behavior)
            ======================================================== */}
        <header className="application-top-bar">
          <div className="application-brand">
            <span>PREGAME</span>
            <span className="application-brand-dot" aria-hidden="true" />
          </div>

          <button
            type="button"
            className="application-close-btn"
            onClick={handleBackToGame}
            aria-label="Back to PREGAME"
            data-cursor-hover
          >
            <span>× CLOSE</span>
          </button>
        </header>

        {/* ========================================================
            SCROLLABLE EDITORIAL FORM AREA
            ======================================================== */}
        <div
          ref={formTopRef}
          className={`application-editorial-scroll ${isSubmitted || isVideoSubmitted ? 'application-editorial-scroll--success' : ''}`}
        >
          <div className="application-editorial-content">
            {isVideoSubmitted ? (
              /* ========================================================
                 AFTER SUCCESSFUL VIDEO SUBMISSION
                 ======================================================== */
              <div className="application-success-card video-submission-success-card">
                <div className="application-success-badge" aria-hidden="true">
                  ✓
                </div>
                <h2 className="application-success-title">VIDEO SUBMISSION RECEIVED</h2>
                <div className="application-success-ref">
                  REFERENCE NO: {applicationRef}
                </div>
                <p className="application-success-desc">
                  Your participant application has been successfully submitted to the PREGAME selection board.
                  Our casting coordinators review every submission thoroughly. If shortlisted, you will be
                  contacted directly
                  {formData.whatsappNumber && formData.emailAddress
                    ? ` via WhatsApp (${formData.whatsappNumber}) and Email (${formData.emailAddress})`
                    : formData.whatsappNumber
                    ? ` via WhatsApp (${formData.whatsappNumber})`
                    : formData.emailAddress
                    ? ` via Email (${formData.emailAddress})`
                    : ' via your registered WhatsApp and Email'}
                  {' '}with audition call details.
                </p>
                <div className="video-success-confirmation-box">
                  <span className="video-success-icon" aria-hidden="true">✓</span>
                  <p className="video-success-msg">
                    Your Google Drive folder link has been submitted successfully.
                  </p>
                </div>
                <button
                  type="button"
                  className="application-submit-btn"
                  style={{ maxWidth: 360, marginTop: 32 }}
                  onClick={handleBackToGame}
                  data-cursor-hover
                >
                  RETURN TO PREGAME
                </button>
                <div className="application-restart-wrap" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="application-restart-btn"
                    onClick={handleStartNewApplication}
                    data-cursor-hover
                  >
                    Start a new application
                  </button>
                </div>
              </div>
            ) : isSubmitted ? (
              /* ========================================================
                 POST-APPLICATION SUCCESS STATE & NEXT STEP VIDEO SUBMISSION
                 ======================================================== */
              <div className="application-success-card">
                <div className="application-success-badge" aria-hidden="true">
                  ✓
                </div>
                <h2 className="application-success-title">APPLICATION RECEIVED</h2>
                {applicationRef && (
                  <div className="application-success-ref">
                    REFERENCE NO: {applicationRef}
                  </div>
                )}

                {/* ========================================================
                 NEXT STEP & DARES LIST
                 ======================================================== */}
                <div className="next-step-section">
                  <div className="next-step-header">
                    <span className="next-step-badge">NEXT STEP:</span>
                  </div>

                  <div className="next-step-dares-wrap">
                    <button
                      type="button"
                      className="dares-list-trigger-btn"
                      onClick={() => {
                        soundManager.playButtonClick();
                        setIsDaresOverlayOpen(true);
                      }}
                      data-cursor-hover
                      aria-label="Open PREGAME Dares List"
                    >
                      <div className="dares-trigger-left">
                        <span className="dares-trigger-icon" aria-hidden="true">⚡</span>
                        <div className="dares-trigger-text">
                          <span className="dares-trigger-title">DARES LIST</span>
                          <span className="dares-trigger-subtitle">
                            Browse all 100 available dares • Pick any 10 to film
                          </span>
                        </div>
                      </div>
                      <span className="dares-trigger-arrow" aria-hidden="true">↗</span>
                    </button>
                  </div>

                  {/* ========================================================
                   VIDEO INSTRUCTIONS
                   ======================================================== */}
                  <div className="video-instructions-wrapper">
                    <h3 className="video-instructions-heading">VIDEO INSTRUCTIONS</h3>

                    <div className="video-instructions-list">
                      <div className="video-instruction-item">
                        <h4 className="video-instruction-title">01 — CLEAR VIDEO</h4>
                        <p className="video-instruction-text">
                          Your video should be clear and properly visible.
                        </p>
                        <p className="video-instruction-text">
                          The dare must be easy to understand from the footage.
                        </p>
                        <p className="video-instruction-text video-instruction-note">
                          Avoid blurry, extremely dark, or heavily compressed videos.
                        </p>
                      </div>

                      <div className="video-instruction-item">
                        <h4 className="video-instruction-title">02 — CLEAR AUDIO</h4>
                        <p className="video-instruction-text">
                          Make sure the sound is clear.
                        </p>
                        <p className="video-instruction-text">
                          Voices, conversations, and important sounds should be understandable.
                        </p>
                      </div>

                      <div className="video-instruction-item">
                        <h4 className="video-instruction-title">03 — OUTDOOR DARES</h4>
                        <p className="video-instruction-text">
                          Outdoor dares should be performed in crowded public places.
                        </p>
                        <p className="video-instruction-text">
                          The public environment should be clearly visible where appropriate.
                        </p>
                        <p className="video-instruction-text video-instruction-note">
                          Do not perform outdoor dares in isolated or unsafe locations.
                        </p>
                      </div>

                      <div className="video-instruction-item">
                        <h4 className="video-instruction-title">04 — SAFETY FIRST</h4>
                        <p className="video-instruction-text">
                          Do not perform any dare in a way that puts yourself or another person in danger.
                        </p>
                        <p className="video-instruction-text video-instruction-note">
                          Do not damage property or perform illegal or dangerous activities.
                        </p>
                      </div>

                      <div className="video-instruction-item">
                        <h4 className="video-instruction-title">05 — AUTHENTIC VIDEO</h4>
                        <p className="video-instruction-text">
                          The submitted video must show you actually performing the dare.
                        </p>
                        <p className="video-instruction-text video-instruction-note">
                          Do not submit fake, AI-generated, or misleading footage.
                        </p>
                      </div>

                      <div className="video-instruction-item">
                        <h4 className="video-instruction-title">06 — ORGANIZE YOUR VIDEOS</h4>
                        <p className="video-instruction-text">
                          Keep your completed dare videos together inside one Google Drive folder.
                        </p>
                        <p className="video-instruction-text">
                          Keep the folder organized so the PREGAME team can easily review your submission.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ========================================================
                   HOW TO UPLOAD VIDEO LINK
                   ======================================================== */}
                  <div className="upload-guide-link-wrap">
                    <button
                      type="button"
                      className="upload-guide-link-btn"
                      onClick={() => {
                        soundManager.playButtonClick();
                        setIsUploadInstructionsOpen(true);
                      }}
                      data-cursor-hover
                    >
                      <span className="upload-guide-icon" aria-hidden="true">↗</span>
                      <span>HOW TO UPLOAD YOUR VIDEO</span>
                    </button>
                  </div>

                  {/* ========================================================
                   GOOGLE DRIVE LINK INPUT
                   ======================================================== */}
                  <div className="video-drive-field-group">
                    <label htmlFor="videoDriveLinkInput" className="video-drive-label">
                      GOOGLE DRIVE FOLDER LINK <span className="form-label-required">*</span>
                    </label>
                    <input
                      type="text"
                      id="videoDriveLinkInput"
                      name="videoDriveLink"
                      value={videoDriveLink}
                      onChange={(e) => {
                        setVideoDriveLink(e.target.value);
                        if (videoErrors.driveLink) {
                          setVideoErrors((prev) => ({ ...prev, driveLink: undefined }));
                        }
                      }}
                      placeholder="Paste your Google Drive folder link"
                      className={`form-input video-drive-input ${videoErrors.driveLink ? 'form-input--error' : ''}`}
                      aria-required="true"
                    />
                    {videoErrors.driveLink && (
                      <span className="form-error-msg video-field-error">
                        {videoErrors.driveLink}
                      </span>
                    )}
                  </div>

                  {/* ========================================================
                   VIDEO CONSENT CHECKBOX & EXACT TEXT
                   ======================================================== */}
                  <div className="video-consent-group">
                    <h4 className="video-consent-heading">VIDEO CONSENT</h4>
                    <label className="form-checkbox-row video-consent-checkbox-row">
                      <input
                        type="checkbox"
                        checked={videoConsent}
                        onChange={(e) => {
                          setVideoConsent(e.target.checked);
                          if (videoErrors.consent) {
                            setVideoErrors((prev) => ({ ...prev, consent: undefined }));
                          }
                        }}
                        className="form-checkbox-input"
                        aria-required="true"
                      />
                      <span className="form-checkbox-label video-consent-body">
                        By participating in PREGAME or voluntarily submitting/sharing a video with PREGAME, you consent to PREGAME using, editing, reposting, and publishing the submitted video and your appearance on its social media platforms and promotional channels.
                        <span className="video-consent-break" />
                        You understand that the content may be publicly available and may be used for promotional, marketing, and entertainment purposes.
                      </span>
                    </label>
                    {videoErrors.consent && (
                      <span className="form-error-msg video-field-error" style={{ marginLeft: 34 }}>
                        {videoErrors.consent}
                      </span>
                    )}
                  </div>

                  {/* Video general submission error */}
                  {videoErrors.general && (
                    <div className="form-submit-error" role="alert" style={{ margin: '18px 0' }}>
                      <span className="form-submit-error-icon" aria-hidden="true">⚠</span>
                      <div className="form-submit-error-text">
                        <strong>Submission Failed:</strong> {videoErrors.general}
                      </div>
                    </div>
                  )}

                  {/* ========================================================
                   SUBMIT VIDEO CTA
                   ======================================================== */}
                  <div className="video-submit-action-wrap">
                    <button
                      type="button"
                      className="application-submit-btn video-submit-btn"
                      disabled={isVideoSubmitting}
                      onClick={handleVideoSubmit}
                      data-cursor-hover
                    >
                      {isVideoSubmitting ? (
                        <>
                          <span className="submit-spinner" aria-hidden="true" />
                          <span>SUBMITTING VIDEO...</span>
                        </>
                      ) : (
                        <span>SUBMIT VIDEO</span>
                      )}
                    </button>
                  </div>

                  <div className="application-restart-wrap">
                    <button
                      type="button"
                      className="application-restart-btn"
                      onClick={handleStartNewApplication}
                      data-cursor-hover
                    >
                      Start a new application
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* 4. FORM HEADER */}
                <header className="application-header">
                  <h1 id="application-form-title" className="application-title">
                    APPLICATION FORM
                  </h1>
                  <p className="application-subtitle">
                    Apply as a Participant
                  </p>
                  <p className="application-subtitle-desc">
                    Show us what you’ve got. Fill in your details below.
                  </p>
                </header>

                <form className="application-form" onSubmit={handleSubmit} noValidate>
                  {/* 01 — PLACE OF BIRTH */}
                  <PlaceOfBirthSection
                    birthState={formData.birthState}
                    birthCity={formData.birthCity}
                    birthCityOptions={birthCityOptions}
                    birthStateError={errors.birthState}
                    birthCityError={errors.birthCity}
                    onChange={handleInputChange}
                  />

                  {/* 02 — PLACE OF RESIDENCE */}
                  <PlaceOfResidenceSection
                    sameAsBirth={formData.sameAsBirth}
                    birthState={formData.birthState}
                    birthCity={formData.birthCity}
                    residenceState={formData.residenceState}
                    residenceCity={formData.residenceCity}
                    residenceCityOptions={residenceCityOptions}
                    residenceStateError={errors.residenceState}
                    residenceCityError={errors.residenceCity}
                    onChange={handleInputChange}
                  />

                  {/* 03 — PERSONAL DETAILS */}
                  <PersonalDetailsSection
                    firstName={formData.firstName}
                    lastName={formData.lastName}
                    dateOfBirth={formData.dateOfBirth}
                    gender={formData.gender}
                    whatsappNumber={formData.whatsappNumber}
                    emailAddress={formData.emailAddress}
                    firstNameError={errors.firstName}
                    lastNameError={errors.lastName}
                    dateOfBirthError={errors.dateOfBirth}
                    genderError={errors.gender}
                    whatsappError={errors.whatsappNumber}
                    emailError={errors.emailAddress}
                    onChange={handleInputChange}
                  />

                  {/* 04 — SOCIAL PRESENCE */}
                  <SocialPresenceSection
                    instagramUrl={formData.instagramUrl}
                    youtubeUrl={formData.youtubeUrl}
                    otherUrl={formData.otherUrl}
                    instagramError={errors.instagramUrl}
                    youtubeError={errors.youtubeUrl}
                    onChange={handleInputChange}
                  />

                  {/* 05 — YOU */}
                  <YouSection
                    talent={formData.talent}
                    occupation={formData.occupation}
                    aboutYou={formData.aboutYou}
                    talentError={errors.talent}
                    occupationError={errors.occupation}
                    onChange={handleInputChange}
                  />

                  {/* OPTIONAL DISCOVERY FIELD */}
                  <DiscoverySourceSection
                    discoverySource={formData.discoverySource}
                    onChange={handleInputChange}
                  />

                  {/* 06 — FINAL CONSENT */}
                  <FinalConsentSection
                    agreedToTerms={formData.agreedToTerms}
                    consentedToPrivacy={formData.consentedToPrivacy}
                    termsError={errors.agreedToTerms}
                    privacyError={errors.consentedToPrivacy}
                    onChange={handleInputChange}
                    onOpenLegal={handleOpenLegalModal}
                  />

                  {/* 13. DISCLAIMER CONTAINER */}
                  <div className="form-disclaimer" role="note">
                    <h3 className="form-disclaimer-title">IMPORTANT</h3>
                    <p className="form-disclaimer-text">
                      Submitting this form does not guarantee your participation. All applications are subject to review and shortlisting.
                    </p>
                  </div>

                  {submitError && (
                    <div className="form-submit-error" role="alert">
                      <span className="form-submit-error-icon" aria-hidden="true">⚠</span>
                      <div className="form-submit-error-text">
                        <strong>Submission Failed:</strong> {submitError}
                      </div>
                    </div>
                  )}

                  {/* 14. SUBMIT BUTTON */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="application-submit-btn"
                    data-cursor-hover
                  >
                    {isSubmitting ? (
                      <>
                        <span className="submit-spinner" aria-hidden="true" />
                        <span>TRANSMITTING APPLICATION...</span>
                      </>
                    ) : (
                      <span>SUBMIT APPLICATION</span>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Legal Viewer Modal - only mounted when requested */}
      {activeLegalModal && (
        <Suspense fallback={null}>
          <LegalModal
            type={activeLegalModal}
            onClose={() => {
              setActiveLegalModal(null);
              setFormOpen(true);
              lenis?.stop();
              document.body.style.overflow = 'hidden';
            }}
          />
        </Suspense>
      )}

      {/* PREGAME Dares List Overlay - only mounted when requested */}
      {isDaresOverlayOpen && (
        <Suspense fallback={null}>
          <DaresListOverlay
            isOpen={isDaresOverlayOpen}
            onClose={() => setIsDaresOverlayOpen(false)}
          />
        </Suspense>
      )}

      {/* PREGAME Official Video Submission Guide PDF Viewer */}
      {isUploadInstructionsOpen && (
        <Suspense fallback={null}>
          <VideoSubmissionGuideModal
            isOpen={isUploadInstructionsOpen}
            onClose={() => setIsUploadInstructionsOpen(false)}
          />
        </Suspense>
      )}
    </div>,
    document.body
  );
}
