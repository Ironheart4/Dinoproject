// Privacy.tsx — POPIA Privacy Policy
// This page describes the processing that exists in the application today.
// Bracketed placeholders must be completed and verified by the owner. Do not
// replace them with invented legal details.
import { Link } from 'react-router-dom'
import { Shield, ExternalLink } from 'lucide-react'
import LegalDocument, { LegalCallout, LegalPlaceholder } from '../components/LegalDocument'
import type { LegalSection } from '../components/LegalDocument'
import {
  INFORMATION_OFFICER_EMAIL_PLACEHOLDER,
  INFORMATION_OFFICER_PHONE_PLACEHOLDER,
  INFORMATION_OFFICER_PLACEHOLDER,
  INFORMATION_REGULATOR_COMPLAINTS_URL,
  INFORMATION_REGULATOR_URL,
  LEGAL_ENTITY_NAME,
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_LAST_UPDATED,
  PRIVACY_POLICY_VERSION,
  REGISTERED_ADDRESS,
  RETENTION_PLACEHOLDER,
} from '../lib/privacy'
import { useDocumentTitle } from '../lib/useDocumentTitle'

const sections: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    searchText: 'responsible party legal entity information officer address contact',
    content: (
      <>
        <p>
          DinoProject is an independent dinosaur education and exploration platform. For the
          purposes of the Protection of Personal Information Act, 4 of 2013 (&ldquo;POPIA&rdquo;),
          the responsible party is:
        </p>
        <ul>
          <li>Legal entity: {LEGAL_ENTITY_NAME}</li>
          <li>Registered address: {REGISTERED_ADDRESS}</li>
          <li>Information Officer: <LegalPlaceholder>{INFORMATION_OFFICER_PLACEHOLDER}</LegalPlaceholder></li>
          <li>
            Information Officer email:{' '}
            <LegalPlaceholder>{INFORMATION_OFFICER_EMAIL_PLACEHOLDER}</LegalPlaceholder>
          </li>
          <li>
            Information Officer telephone:{' '}
            <LegalPlaceholder>{INFORMATION_OFFICER_PHONE_PLACEHOLDER}</LegalPlaceholder>
          </li>
        </ul>
        <p>
          Until a dedicated privacy address is confirmed, privacy questions may be sent to{' '}
          <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>. This is the
          existing project contact and must be confirmed by the owner as the official privacy
          channel.
        </p>
        <LegalCallout title="Owner verification required" tone="warning">
          The Information Officer name, email and telephone number are placeholders. They must not
          be published as final until the owner has verified them and, where applicable, registered
          the Information Officer with the Information Regulator.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'scope',
    title: 'Scope of this policy',
    searchText: 'scope website app services account forum quiz AI payments',
    content: (
      <>
        <p>
          This policy explains how DinoProject collects, uses, stores, shares and protects personal
          information when you use the website, create an account, take quizzes, save favourites,
          post in the forum, support the project through PayPal, or use the DinoBot assistant.
        </p>
        <p>
          It applies to the public DinoProject application. The private administration panel is
          available only to authorised administrators and is governed by the same principles, with
          additional access controls.
        </p>
        <p>
          This policy does not replace the Terms and Conditions. The Terms govern your use of the
          service; this policy governs personal information. Where both apply, read them together.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: 'Personal information we collect',
    searchText: 'name email password profile bio picture quiz scores favourites forum posts replies subscription PayPal AI chat logs',
    content: (
      <>
        <p>We collect the following categories of personal information:</p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Examples</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Account information</td>
                <td>Display name, email address, password (stored as a hash by Supabase Auth), account creation date, role.</td>
                <td>You, when you register.</td>
              </tr>
              <tr>
                <td>Profile information</td>
                <td>Optional bio and profile picture.</td>
                <td>You, in account settings.</td>
              </tr>
              <tr>
                <td>Learning activity</td>
                <td>Quiz scores, completion dates, favourite dinosaurs, recently viewed items and saved interface preferences stored in your browser.</td>
                <td>Your use of the service.</td>
              </tr>
              <tr>
                <td>Community content</td>
                <td>Forum posts, replies, display name, role and timestamps.</td>
                <td>You, when you post.</td>
              </tr>
              <tr>
                <td>Support and payment metadata</td>
                <td>Subscription plan, status, start/end dates, order amount, order status and PayPal references. DinoProject does not receive card or bank details.</td>
                <td>PayPal and your support activity.</td>
              </tr>
              <tr>
                <td>DinoBot messages</td>
                <td>The text you type into the AI assistant. Conversations are not saved in the DinoProject database.</td>
                <td>You, when you use DinoBot.</td>
              </tr>
              <tr>
                <td>Technical and security data</td>
                <td>IP address, browser user agent, request path/status, timestamps and error information.</td>
                <td>Your browser and our hosting providers.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          We do not intentionally collect special personal information (for example health,
          religious, political or biometric information). Forum posts and AI messages are free
          text, so please do not include sensitive information about yourself or anyone else.
        </p>
      </>
    ),
  },
  {
    id: 'why-and-lawful-basis',
    title: 'Why we process information and our lawful basis',
    searchText: 'purpose lawful basis consent contract legitimate interest legal obligation POPIA section 11',
    content: (
      <>
        <p>
          POPIA requires a lawful basis for processing. The table below records the candidate
          basis for each activity. These are assessments for owner and legal review, not final
          legal conclusions.
        </p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Processing activity</th>
                <th>Purpose</th>
                <th>Candidate lawful basis</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Registration, login and account security</td>
                <td>Create and protect your account; authenticate you.</td>
                <td>Performance of a contract or steps to enter a contract (POPIA s11(1)(b)).</td>
              </tr>
              <tr>
                <td>Profile, favourites, quizzes and dashboard</td>
                <td>Provide the learning features you request.</td>
                <td>Contract (s11(1)(b)). Optional profile fields need review.</td>
              </tr>
              <tr>
                <td>Forum posting and display</td>
                <td>Publish and attribute community content; moderate the forum.</td>
                <td>Contract/terms for posting (s11(1)(b)); legitimate interest for moderation and security (s11(1)(f)). Review required because posts are publicly readable.</td>
              </tr>
              <tr>
                <td>Premium support and payment reconciliation</td>
                <td>Grant premium access; prevent duplicate capture; resolve disputes.</td>
                <td>Contract (s11(1)(b)); legal obligation for financial records (s11(1)(c)). Exact obligations to be confirmed.</td>
              </tr>
              <tr>
                <td>Security, fraud prevention and service logs</td>
                <td>Protect the service, users and providers; diagnose failures.</td>
                <td>Legitimate interest (s11(1)(f)). Review required.</td>
              </tr>
              <tr>
                <td>Optional marketing emails</td>
                <td>Send occasional DinoProject updates if you opt in.</td>
                <td>Consent (s11(1)(a)). Optional, unticked by default and withdrawable at any time.</td>
              </tr>
              <tr>
                <td>DinoBot AI assistant</td>
                <td>Answer your dinosaur questions.</td>
                <td>Contract/legitimate interest — review required. Do not enter sensitive information.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <LegalCallout title="Uncertain cases flagged for review" tone="warning">
          Forum publication, AI processing, analytics and any children&rsquo;s data require a
          documented legal assessment. We do not treat consent as the default basis for every
          activity, and we do not claim that a particular basis has been legally certified.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'mandatory-optional',
    title: 'What is mandatory and what is optional',
    searchText: 'mandatory optional required consequences account marketing consent',
    content: (
      <>
        <p>
          <strong>Mandatory:</strong> display name, email address and password are required to
          create an account. If you do not provide them, we cannot create or authenticate your
          account.
        </p>
        <p>
          <strong>Optional:</strong> bio, profile picture, favourite dinosaurs, forum
          participation, quiz participation and marketing emails. You can use the core service
          without providing optional profile fields or consenting to marketing.
        </p>
        <p>
          You must confirm that you have seen this policy when you register. That acknowledgement
          is evidence that the notice was presented; it is not consent to marketing and it does
          not replace a lawful basis for account processing.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: "Children's personal information",
    searchText: 'children child age parental consent section 34 35',
    content: (
      <>
        <p>
          DinoProject is designed to be educational and family-friendly, but it is not directed
          exclusively at children. We do not currently operate an age gate or a verified parental
          consent flow.
        </p>
        <p>
          POPIA sections 34 and 35 restrict the processing of children&rsquo;s personal
          information. The owner must decide whether to add an age gate, parental consent or an
          age-appropriate design before relying on the service for younger users. If you believe a
          child has provided personal information without the required consent, contact us so we
          can review and remove it.
        </p>
        <LegalCallout title="Unresolved compliance decision" tone="warning">
          This is a material open item. Do not assume that a family-friendly brand is sufficient
          to satisfy POPIA&rsquo;s children&rsquo;s provisions.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Who receives your information',
    searchText: 'Supabase Vercel Render PayPal Hugging Face Google Fonts operators recipients service providers',
    content: (
      <>
        <p>
          We do not sell personal information. We use service providers (&ldquo;operators&rdquo;)
          to run the platform. Based on the current code, the main recipients are:
        </p>
        <ul>
          <li><strong>Supabase</strong> — authentication, PostgreSQL database and profile-picture storage.</li>
          <li><strong>Vercel</strong> — hosting and delivery of the public React application.</li>
          <li><strong>Render</strong> — hosting of the backend API and application logs.</li>
          <li><strong>PayPal</strong> — payment processing for optional support and premium access. PayPal collects payment credentials directly.</li>
          <li><strong>Hugging Face</strong> — AI inference for DinoBot. The message you type is sent to the model provider; DinoProject does not send your account ID with the message.</li>
          <li><strong>Google Fonts</strong> — web-font delivery, which receives your IP address and browser information.</li>
          <li><strong>Image and media hosts</strong> — logos, dinosaur images, 3D models and embedded video may be loaded from external hosts, which receive your IP address and request metadata.</li>
        </ul>
        <p>
          Forum posts and replies are intentionally public. Reading the forum API does not require
          a DinoProject login, and responses include the author&rsquo;s display name, user ID and
          role. Do not post information you want to keep private.
        </p>
        <p>
          We may also disclose information where required by law, to protect rights or safety, or
          in connection with a reorganisation. Any such disclosure must be assessed against POPIA.
        </p>
      </>
    ),
  },
  {
    id: 'cross-border',
    title: 'Cross-border transfers',
    searchText: 'cross border section 72 transfer outside South Africa Supabase Vercel Render PayPal Hugging Face',
    content: (
      <>
        <p>
          Some providers may process personal information outside South Africa. POPIA section 72
          permits a transfer only if one of its conditions is met, for example adequate protection,
          binding rules, consent, necessity for a contract, or a public-law basis. The presence of a
          provider in a particular country does not, by itself, make a transfer lawful or unlawful.
        </p>
        <p>
          The processing regions, sub-processors and contractual safeguards for each provider must
          be verified by the owner. A section 72 assessment should be completed before relying on
          these transfers in production.
        </p>
        <LegalCallout title="Verification required" tone="warning">
          Provider regions and data-processing agreements are not recorded in this repository.
          Complete the cross-border assessment in the POPIA implementation record.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep information',
    searchText: 'retention delete destroy storage period backups',
    content: (
      <>
        <p>
          We keep personal information only for as long as it is needed for the purpose for which
          it was collected, or as required by law. DinoProject has not yet adopted a final retention
          schedule for every category. The current technical position is:
        </p>
        <ul>
          <li>Account, profile, quiz, favourite and forum records persist until you delete them, close your account in Settings, or a deletion request is processed.</li>
          <li>Profile pictures are replaced or removed when you change them and deleted when you close your account in Settings.</li>
          <li>Subscription and PayPal order rows held by DinoProject are deleted when you close your account in Settings. PayPal separately retains its own transaction records as required for financial, tax, fraud-prevention and dispute-resolution obligations; the exact period is <LegalPlaceholder>{RETENTION_PLACEHOLDER}</LegalPlaceholder>.</li>
          <li>Privacy request records are retained as accountability evidence after account closure, linked only to a de-identified account identifier. Privacy consent history is deleted when you close your account.</li>
          <li>Hosting logs and backups are retained under each provider&rsquo;s settings. DinoProject cannot edit individual backup records.</li>
        </ul>
        <p>
          When information is no longer needed, we will delete it, destroy it, or de-identify it,
          subject to lawful retention obligations. Closing your account in Settings immediately
          erases the profile and content listed above. A deletion request submitted through the
          privacy dashboard is reviewed before any destructive action so that records which must
          be retained are not erased.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'How we protect information',
    searchText: 'security encryption access control authentication authorisation storage RLS',
    content: (
      <>
        <p>
          We use technical and organisational measures appropriate to the risk, including
          HTTPS/TLS in transit, Supabase-managed authentication and password hashing,
          token-based API authentication, role-based admin checks, rate limiting, security
          headers, input validation and restricted database access.
        </p>
        <p>
          No method of transmission or storage is completely secure. If you believe your account
          or information has been compromised, contact us immediately. We will assess whether the
          incident triggers POPIA section 22 notification obligations.
        </p>
        <p>
          Access to the private admin panel is restricted to authorised administrators. Admin
          actions are protected by server-side role checks, not only by the user interface.
        </p>
      </>
    ),
  },
  {
    id: 'your-rights',
    title: 'Your rights under POPIA',
    searchText: 'rights access correction deletion objection consent complaint information regulator',
    content: (
      <>
        <p>Subject to applicable law, you have the right to:</p>
        <ul>
          <li>be notified that your personal information is being collected and why;</li>
          <li>access the personal information we hold about you;</li>
          <li>request correction or deletion of inaccurate, irrelevant, excessive, out-of-date, incomplete, misleading or unlawfully obtained information;</li>
          <li>object to processing based on legitimate interest, in the circumstances allowed by POPIA;</li>
          <li>withdraw consent for optional processing, such as marketing emails;</li>
          <li>lodge a complaint with the Information Regulator.</li>
        </ul>
        <p>
          Some rights are limited by legal obligations, the rights of others, or the need to keep
          records for a lawful purpose. If we cannot comply with a request, we will explain why.
        </p>
      </>
    ),
  },
  {
    id: 'exercise-rights',
    title: 'How to exercise your rights',
    searchText: 'access export correction deletion privacy dashboard request status email settings',
    content: (
      <>
        <p>
          Signed-in users can close their account immediately from the{' '}
          <Link to="/settings">Settings</Link> page. This deletes the profile, profile picture,
          quiz scores, favourites, forum posts and replies, privacy consent history, and the
          subscription and PayPal order rows held by DinoProject. Privacy request records are
          retained only as de-identified accountability evidence.
        </p>
        <p>
          Signed-in users can also use the{' '}
          <Link to="/privacy-dashboard">Privacy &amp; Data Management</Link> page to:
        </p>
        <ul>
          <li>view a summary of the personal information associated with the account;</li>
          <li>download a JSON export of their data;</li>
          <li>manage optional marketing consent;</li>
          <li>submit and track an access, correction or deletion request.</li>
        </ul>
        <p>
          You can also email <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>.
          We may need to verify your identity before disclosing or deleting information. We will
          acknowledge the request and aim to respond within a reasonable period; the statutory
          response period and process must be confirmed by the owner.
        </p>
        <p>
          Submitting a deletion request through the privacy dashboard is not an automatic erasure
          instruction. We review linked records (for example financial records and public forum
          content) and explain what can be deleted, anonymised, restricted or retained.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and local storage',
    searchText:
      'cookies local storage session token consent banner recently viewed preferences interface language text size quiz length DinoBot measurement units',
    content: (
      <>
        <p>
          DinoProject uses browser storage that is necessary to keep you signed in and to
          remember your cookie choice, recently viewed dinosaurs and interface preferences. The
          Supabase client stores session information in your browser. The app also stores a copied
          access token, a cookie-consent choice, a list of recently viewed dinosaurs, and your
          interface preferences (language, text size, default quiz length, DinoBot visibility and
          measurement units) in a local browser setting named dino-preferences.
        </p>
        <p>
          We do not currently use third-party advertising cookies or an analytics SDK. If that
          changes, this policy and the consent interface will be updated before the new processing
          begins.
        </p>
        <p>
          You can clear browser storage through your browser settings. Clearing it may sign you
          out and clear your cookie choice, recently viewed dinosaurs and saved interface
          preferences.
        </p>
      </>
    ),
  },
  {
    id: 'ai-assistant',
    title: 'DinoBot and AI processing',
    searchText: 'DinoBot AI Hugging Face messages not stored prompt',
    content: (
      <>
        <p>
          DinoBot sends the text you type to an external AI provider so that it can generate a
          response. Do not include personal, confidential or sensitive information in an AI
          message. DinoProject does not save the conversation in its database, but the provider may
          process the message under its own terms and retention settings.
        </p>
        <p>
          The provider&rsquo;s data-processing terms, training-use policy and processing location
          must be verified by the owner. DinoBot is an educational aid, not professional advice.
        </p>
      </>
    ),
  },
  {
    id: 'complaints',
    title: 'Complaints',
    searchText: 'complaint information regulator PAIA dispute',
    content: (
      <>
        <p>
          If you are unhappy with how we have handled your personal information, please contact us
          first so we can try to resolve the issue. You also have the right to complain to the
          Information Regulator of South Africa:
        </p>
        <ul>
          <li>
            Website:{' '}
            <a href={INFORMATION_REGULATOR_URL} target="_blank" rel="noopener noreferrer">
              {INFORMATION_REGULATOR_URL} <ExternalLink size={13} className="inline" aria-hidden="true" />
            </a>
          </li>
          <li>
            Complaints information:{' '}
            <a href={INFORMATION_REGULATOR_COMPLAINTS_URL} target="_blank" rel="noopener noreferrer">
              {INFORMATION_REGULATOR_COMPLAINTS_URL}{' '}
              <ExternalLink size={13} className="inline" aria-hidden="true" />
            </a>
          </li>
        </ul>
        <p>
          The Information Regulator&rsquo;s current address, telephone number and complaint form
          are published on its website. We do not reproduce them here because they can change.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    searchText: 'changes version update notice',
    content: (
      <>
        <p>
          We may update this policy when the service, providers or legal requirements change. The
          version and last-updated date are shown at the top of this page. Material changes that
          affect consent will be presented again so that the consent evidence matches the notice
          you saw.
        </p>
        <p>
          This policy is a working compliance document. It does not claim legal certification or
          guaranteed compliance.
        </p>
      </>
    ),
  },
]

export default function Privacy() {
  useDocumentTitle('Privacy Policy', ' — DinoProject')

  return (
    <LegalDocument
      title="Privacy Policy"
      subtitle="How DinoProject collects, uses, shares, retains and protects personal information under the Protection of Personal Information Act, 4 of 2013."
      icon={Shield}
      version={PRIVACY_POLICY_VERSION}
      lastUpdated={PRIVACY_LAST_UPDATED}
      intro={
        <>
          <p>
            This Privacy Policy explains the personal information DinoProject processes, why we
            process it, who receives it and the choices available to you. It is separate from the
            Terms and Conditions, which govern your use of the service.
          </p>
          <p>
            Read the <Link to="/terms">Terms and Conditions</Link> and the{' '}
            <Link to="/paia">PAIA Manual</Link> together with this policy. Bracketed amber fields
            are placeholders that the owner must verify; they are not final legal details.
          </p>
        </>
      }
      sections={sections}
      relatedLinks={[
        { to: '/terms', label: 'Terms and Conditions', description: 'Rules for using DinoProject.' },
        { to: '/paia', label: 'PAIA Manual', description: 'How to request records held by DinoProject.' },
        { to: '/privacy-dashboard', label: 'Privacy & Data Management', description: 'Export your data or submit a privacy request.' },
      ]}
    />
  )
}
