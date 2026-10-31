import { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useUIStore } from '../../store/useUIStore';
import { soundManager } from '../../lib/soundManager';
import './legalModal.css';

export type LegalDocType = 'terms' | 'privacy' | null;

interface LegalModalProps {
  type: LegalDocType;
  onClose: () => void;
}

export function LegalModal({ type, onClose }: LegalModalProps) {
  const lenis = useExperienceStore((state) => state.lenis);
  const setFormOpen = useExperienceStore((state) => state.setFormOpen);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const isOpen = Boolean(type);

  // Lock body scroll, pause Lenis, and freeze background 3D canvas frameloop while open
  useEffect(() => {
    if (isOpen) {
      lenis?.stop();
      setFormOpen(true);
      document.body.style.overflow = 'hidden';
      // Reset scroll to top on open
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    } else {
      const isParentModalOpen = Boolean(
        useUIStore.getState().activeModal ||
        (typeof document !== 'undefined' && document.querySelector('.application-page-wrapper'))
      );
      if (isParentModalOpen) {
        lenis?.stop();
        setFormOpen(true);
        document.body.style.overflow = 'hidden';
      } else {
        lenis?.start();
        setFormOpen(false);
        document.body.style.overflow = '';
      }
    }

    return () => {
      const isParentModalOpen = Boolean(
        useUIStore.getState().activeModal ||
        (typeof document !== 'undefined' && document.querySelector('.application-page-wrapper'))
      );
      if (isParentModalOpen) {
        lenis?.stop();
        setFormOpen(true);
        document.body.style.overflow = 'hidden';
      } else {
        lenis?.start();
        setFormOpen(false);
        document.body.style.overflow = '';
      }
    };
  }, [isOpen, lenis, setFormOpen]);

  // Handle ESC key to dismiss
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playButtonClick();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Close handlers
  const handleClose = useCallback(() => {
    soundManager.playButtonClick();
    onClose();
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) {
        handleClose();
      }
    },
    [handleClose]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`legal-modal-backdrop ${isOpen ? 'legal-modal-backdrop--open' : ''}`}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      aria-hidden={!isOpen}
    >
      <div className="legal-editorial-window" onClick={(e) => e.stopPropagation()}>
        {/* ========================================================
            FIXED TOP BAR
            Left: PREGAME + Badge (TERMS / PRIVACY)
            Right: × CLOSE
            ======================================================== */}
        <header className="legal-top-bar">
          <div className="legal-brand-cluster">
            <div className="legal-brand">
              <span>PREGAME</span>
              <span className="legal-brand-dot" aria-hidden="true" />
            </div>
            <span className="legal-tag-badge">
              {type === 'terms' ? 'LEGAL // TERMS' : 'LEGAL // PRIVACY'}
            </span>
          </div>

          <button
            type="button"
            className="legal-close-btn"
            onClick={handleClose}
            aria-label="Close legal document"
            data-cursor-hover
          >
            <span>× CLOSE</span>
          </button>
        </header>

        {/* ========================================================
            SCROLLABLE 2D EDITORIAL CONTENT
            ======================================================== */}
        <div ref={scrollContainerRef} className="legal-editorial-scroll">
          <div className="legal-editorial-content">
            {type === 'terms' ? (
              /* --------------------------------------------------
                 TERMS & CONDITIONS
                 -------------------------------------------------- */
              <section className="legal-section">
                <h2 id="legal-modal-title" className="legal-section-title">
                  <span>TERMS & CONDITIONS</span>
                  <span className="legal-lightning" aria-hidden="true">⚡</span>
                </h2>

                <p className="legal-body-text legal-body-text--lead">
                  All participation and submissions on the PREGAME platform are governed by these official rules, terms, and conditions.
                </p>

                <hr className="legal-divider" />

                {/* Section 01 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    01. PARTICIPATION ELIGIBILITY
                  </h3>
                  <div className="legal-statement-highlight">
                    AGE 18+ // STRICT COMPLIANCE
                  </div>
                  <p className="legal-body-text">
                    Participation in PREGAME is open to individuals aged 18 or older residing in India. Applicants must be 18 or older. All applications submitted through this platform are subject to strict editorial and compliance screening.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 02 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    02. APPLICATION ACCURACY & INTEGRITY
                  </h3>
                  <div className="legal-statement-highlight">
                    ZERO IMPERSONATION POLICY
                  </div>
                  <p className="legal-body-text">
                    By submitting this form, you affirm that all information provided—including personal background, date of birth, location, and social media handles—is truthful, accurate, and completely your own. Any misrepresentation or impersonation will lead to immediate disqualification.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 03 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    03. SELECTION & SHOW FORMAT
                  </h3>
                  <p className="legal-body-text">
                    Submission of this application does not guarantee audition or final selection into the PREGAME show. The selection panel reserves unilateral discretion in reviewing, shortlisting, and approving participants based on editorial, creative, and production criteria.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 04 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    04. THE ₹10,00,000 PRIZE
                  </h3>
                  <div className="legal-statement-highlight">
                    ₹10,00,000 GRAND PRIZE // TDS COMPLIANT
                  </div>
                  <p className="legal-body-text">
                    The ₹10,00,000 Grand Prize is contingent upon the final winner surviving all competitive rounds, fulfilling all challenge conditions, and complying with all broadcast rules as determined by the PREGAME production guidelines. Applicable government taxes and TDS will be deducted in accordance with Indian Law.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 05 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    05. MEDIA RELEASE & INTELLECTUAL PROPERTY
                  </h3>
                  <p className="legal-body-text">
                    Shortlisted participants will be required to execute a formal participant agreement granting PREGAME and its producers the worldwide rights to film, record, broadcast, distribute, and promote all performance footage across television, digital streaming, and social channels.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Footer Action */}
                <div className="legal-footer-section">
                  <button
                    type="button"
                    className="legal-done-button"
                    onClick={handleClose}
                    data-cursor-hover
                  >
                    <span>I UNDERSTAND & AGREE</span>
                    {/* <span aria-hidden="true">⚡</span> */}
                  </button>
                  <div className="legal-footer-support">
                    <span>Questions? Contact compliance at</span>
                    <a href="mailto:[EMAIL_ADDRESS]">[EMAIL_ADDRESS]</a>
                  </div>
                </div>
              </section>
            ) : (



              /* --------------------------------------------------
                 PRIVACY POLICY & DPDP NOTICE
                 -------------------------------------------------- */
              <section className="legal-section">
                <h2 id="legal-modal-title" className="legal-section-title">
                  <span>PRIVACY POLICY & CONSENT</span>
                </h2>

                <p className="legal-body-text legal-body-text--lead">
                  In accordance with the Digital Personal Data Protection (DPDP) Act and applicable data protection laws, this Notice informs you of how PREGAME collects, uses, and safeguards your personal data.
                </p>

                <hr className="legal-divider" />

                {/* Section 01 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    01. DATA COLLECTED
                  </h3>
                  <p className="legal-body-text">
                    When you apply, we may collect your name, date of birth, gender, phone number, email address, birthplace, current city and state, social media or website links, occupation, talent description, application answers, how you heard about PREGAME, audition materials, and video-submission links. YouTube and other social links are optional where the form identifies them as optional.
                  </p>
                  <p className="legal-body-text">
                    PREGAME accepts applications from people aged 18 or older. We use your date of birth to assess this eligibility requirement. If additional identity, health, or safety information is needed later in the production process, we will explain what is requested and why at that time.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 02 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    02.  PURPOSE OF PROCESSING
                  </h3>
                  <p className="legal-body-text">
                    We use the personal information you provide for the following specific purposes:
                  </p>
                  <ul className="legal-list">
                    <li className="legal-list-item">Casting review: To review your application, talent description, social links, and audition materials; assess your suitability for PREGAME; and manage casting decisions.</li>
                    <li className="legal-list-item">Application communications: To contact you using the WhatsApp number, phone number, or email address you provide. Messages may relate to application receipt, requests for clarification, shortlisting decisions, audition schedules, location briefings, and next steps in the selection process.</li>
                    <li className="legal-list-item">Eligibility checks: To assess whether you meet the show’s eligibility requirements, including the minimum age of 18 and any applicable location requirements. We will request identity or other supporting information only when reasonably necessary to verify eligibility.</li>
                    <li className="legal-list-item">Production planning: To plan casting and production logistics, balance participants and challenges, coordinate schedules and locations, and prepare for the stages of the show.</li>
                    <li className="legal-list-item">Participant safety: To support reasonable safety planning and coordination during auditions and production. If health, emergency-contact, or other sensitive details become necessary, we will explain what is needed and why before requesting them.</li>
                    <li className="legal-list-item">Application administration: To maintain application records, respond to questions or privacy requests, and address suspected misuse or legal requirements related to the application process.</li>
                  </ul>
                </div>

                <hr className="legal-divider" />

                {/* Section 03 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    03.  DATA STORAGE & RETENTION
                  </h3>
                  <p className="legal-body-text">
                    PREGAME stores application information and audition materials in digital systems used to manage casting and production. Access is limited to authorized team members and service providers who need the information for the purposes described in this notice. Service providers handling information for PREGAME are required to protect it and use it only for their assigned services.
                    We apply reasonable technical and organizational safeguards to protect personal information from unauthorized access, disclosure, alteration, loss, or misuse. These safeguards include access restrictions and appropriate security controls for the systems and accounts used to handle application data. We review access and security practices as needed.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 04 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    04.  THIRD-PARTY SHARING
                  </h3>
                  <div className="legal-statement-highlight">
                    ZERO DATA MONETIZATION // 100% PRIVATE
                  </div>
                  <p className="legal-body-text">
                    PREGAME's authorized casting and production personnel may review your application and audition materials to assess your application and coordinate the show. Relevant information may be shared with safety or medical personnel when needed to support participant safety. Service providers may process information on PREGAME’s behalf to support application handling, communications, or data storage, and may use it only to provide those services. We may also disclose information when required by law or reasonably necessary to address a legal, safety, or security issue.
                  </p>

                  <p className="legal-body-text">
                    PREGAME does not sell or rent applicants’ personal information or share it with sponsors or advertisers for their own marketing. If we need to use your information for a new purpose or share it in a way not covered by this notice, we will provide any notice and seek any consent required by applicable law.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Section 05 */}
                <div className="legal-clause-block">
                  <h3 className="legal-clause-title">
                    05. YOUR RIGHTS
                  </h3>
                  <p className="legal-body-text">
                    Subject to applicable law, you may request access to information about your personal data, ask us to correct or update it, withdraw your consent, or request its deletion when it is no longer needed or legally required to be retained. You may also raise a privacy grievance. Withdrawing consent may mean we cannot continue processing your application.
                  </p>
                </div>

                <hr className="legal-divider" />

                {/* Footer Action */}
                <div className="legal-footer-section">
                  <button
                    type="button"
                    className="legal-done-button"
                    onClick={handleClose}
                    data-cursor-hover
                  >
                    <span>I UNDERSTAND</span>
                    {/* <span aria-hidden="true">⚡</span>   */}
                  </button>
                  <div className="legal-footer-support">
                    <span>Privacy questions? Reach us at:</span>
                    <a href="mailto:[EMAIL_ADDRESS]">[EMAIL_ADDRESS]</a>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div >,
    document.body
  );
}
