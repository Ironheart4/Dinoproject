// Paia.tsx — PAIA Manual / Information Access page
// Explains how to request records from DinoProject under the Promotion of
// Access to Information Act, 2 of 2000. Placeholders must be verified.
import { Link } from 'react-router-dom'
import { BookOpen, ExternalLink } from 'lucide-react'
import LegalDocument, { LegalCallout, LegalPlaceholder } from '../components/LegalDocument'
import type { LegalSection } from '../components/LegalDocument'
import {
  INFORMATION_OFFICER_EMAIL_PLACEHOLDER,
  INFORMATION_OFFICER_PHONE_PLACEHOLDER,
  INFORMATION_OFFICER_PLACEHOLDER,
  INFORMATION_REGULATOR_COMPLAINTS_URL,
  INFORMATION_REGULATOR_URL,
  LEGAL_ENTITY_PLACEHOLDER,
  PAIA_GUIDE_URL,
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_LAST_UPDATED,
  PRIVACY_POLICY_VERSION,
  REGISTERED_ADDRESS_PLACEHOLDER,
} from '../lib/privacy'
import { useDocumentTitle } from '../lib/useDocumentTitle'

const sections: LegalSection[] = [
  {
    id: 'purpose',
    title: 'Purpose of this manual',
    searchText: 'PAIA manual purpose access to information act records',
    content: (
      <>
        <p>
          This manual is published in terms of the Promotion of Access to Information Act, 2 of
          2000 (&ldquo;PAIA&rdquo;). It explains what records DinoProject holds, which records are
          available without a formal request, and how to request access to records that are not
          routinely available.
        </p>
        <p>
          PAIA requests are different from POPIA data-subject requests. Use the{' '}
          <Link to="/privacy-dashboard">Privacy &amp; Data Management</Link> page for access to,
          correction of, or deletion of your own personal information. Use this manual for a PAIA
          request for records held by DinoProject.
        </p>
        <p>
          This manual is a working document. It does not claim legal certification or guaranteed
          compliance, and the owner must review it before publication.
        </p>
      </>
    ),
  },
  {
    id: 'responsible-party',
    title: 'Responsible party and Information Officer',
    searchText: 'responsible party information officer address contact legal entity',
    content: (
      <>
        <p>The body to whom requests should be addressed is:</p>
        <ul>
          <li>Legal entity: <LegalPlaceholder>{LEGAL_ENTITY_PLACEHOLDER}</LegalPlaceholder></li>
          <li>Registered address: <LegalPlaceholder>{REGISTERED_ADDRESS_PLACEHOLDER}</LegalPlaceholder></li>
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
          Until a dedicated PAIA address is confirmed, correspondence may be sent to{' '}
          <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>. The owner must
          confirm the official channel and any registration of the Information Officer with the
          Information Regulator.
        </p>
        <LegalCallout title="Owner verification required" tone="warning">
          The legal entity, address, Information Officer and contact details are placeholders. Do
          not publish them as final until they have been verified.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'guide',
    title: 'Guide by the Information Regulator',
    searchText: 'guide information regulator PAIA guide how to use the act',
    content: (
      <>
        <p>
          The Information Regulator has published a guide on how to use PAIA. The guide explains
          the request process, the role of the Information Officer and the remedies available to a
          requester.
        </p>
        <p>
          Guide and regulator information:{' '}
          <a href={PAIA_GUIDE_URL} target="_blank" rel="noopener noreferrer">
            {PAIA_GUIDE_URL} <ExternalLink size={13} className="inline" aria-hidden="true" />
          </a>
        </p>
        <p>
          The guide is available from the Information Regulator in the official languages and may
          be inspected at the regulator&rsquo;s offices. We do not reproduce the full guide here
          because the regulator updates its publications.
        </p>
      </>
    ),
  },
  {
    id: 'records-available',
    title: 'Records available without a formal request',
    searchText: 'records available website public privacy terms dinosaur content',
    content: (
      <>
        <p>The following records are routinely available without a PAIA request:</p>
        <ul>
          <li>public dinosaur encyclopedia content, timelines, quizzes and 3D assets;</li>
          <li>public forum categories, posts and replies;</li>
          <li>the <Link to="/privacy">Privacy Policy</Link>, <Link to="/terms">Terms and Conditions</Link> and this PAIA Manual;</li>
          <li>general information about the Service and its support options;</li>
          <li>your own account information through the <Link to="/privacy-dashboard">Privacy &amp; Data Management</Link> page, including a JSON export.</li>
        </ul>
        <p>
          Public availability does not mean the record may be reused without permission. Copyright
          and the rights of other users still apply.
        </p>
      </>
    ),
  },
  {
    id: 'records-held',
    title: 'Records held by DinoProject',
    searchText: 'records held categories account profile quiz forum payment logs',
    content: (
      <>
        <p>Subject to PAIA and the protection of personal information, DinoProject may hold:</p>
        <ul>
          <li>account, authentication and profile records;</li>
          <li>quiz scores, favourites and dashboard activity;</li>
          <li>forum posts and replies;</li>
          <li>subscription and PayPal order metadata (not card details);</li>
          <li>privacy consent and privacy request records;</li>
          <li>security, error and hosting logs;</li>
          <li>operational records relating to the Service, content and providers.</li>
        </ul>
        <p>
          Some records contain other people&rsquo;s personal information, commercially sensitive
          information, security details or information that is subject to a legal privilege or
          confidentiality obligation. Those records may be refused or redacted in accordance with
          PAIA.
        </p>
      </>
    ),
  },
  {
    id: 'how-to-request',
    title: 'How to make a PAIA request',
    searchText: 'request form email identity records required access format',
    content: (
      <>
        <p>
          A PAIA request must be made on the prescribed form, unless the Information Officer
          accepts another form. The request should include:
        </p>
        <ul>
          <li>your full name, contact details and identity number or other identification;</li>
          <li>the records you want, described with enough detail to identify them;</li>
          <li>the form in which you want access (for example electronic copy or inspection);</li>
          <li>the capacity in which you are making the request, if you are acting for someone else;</li>
          <li>any other information required by the prescribed form.</li>
        </ul>
        <p>
          Send the request to the Information Officer using the contact details above. We may need
          to verify your identity before processing the request, especially where the records
          contain personal information.
        </p>
        <p>
          Prescribed request form:{' '}
          <a href={PAIA_GUIDE_URL} target="_blank" rel="noopener noreferrer">
            Information Regulator PAIA resources{' '}
            <ExternalLink size={13} className="inline" aria-hidden="true" />
          </a>
          . The owner must confirm the current form and submission channel.
        </p>
      </>
    ),
  },
  {
    id: 'fees',
    title: 'Fees',
    searchText: 'fees costs payment request search reproduction',
    content: (
      <>
        <p>
          PAIA permits fees for certain requests, including search, reproduction and access costs,
          subject to the regulations and any applicable exemptions. The amount must be calculated
          under the PAIA regulations in force at the time of the request.
        </p>
        <p>
          Current fee schedule and payment method:{' '}
          <LegalPlaceholder>[PAIA FEE SCHEDULE AND PAYMENT METHOD — TO BE CONFIRMED BY OWNER]</LegalPlaceholder>.
        </p>
        <p>
          We will tell you about any fee before incurring it. A fee may be reduced or waived in the
          circumstances allowed by PAIA.
        </p>
      </>
    ),
  },
  {
    id: 'timelines',
    title: 'Processing timelines',
    searchText: 'timeline response days acknowledge extension',
    content: (
      <>
        <p>
          PAIA prescribes time periods for acknowledging and deciding on a request, and allows
          extensions in certain circumstances. We will acknowledge a request and tell you if we need
          more information or an extension.
        </p>
        <p>
          The owner must confirm the internal procedure, responsible person and record-keeping for
          PAIA requests. The statutory periods apply regardless of internal targets.
        </p>
      </>
    ),
  },
  {
    id: 'refusal',
    title: 'Grounds for refusal',
    searchText: 'refusal grounds exemptions privacy commercial confidentiality law',
    content: (
      <>
        <p>
          A request may be refused or granted in part where PAIA requires or permits refusal. This
          can include protecting another person&rsquo;s privacy, commercial confidentiality,
          security, legal privilege, or records that are subject to a legal prohibition on
          disclosure.
        </p>
        <p>
          If we refuse a request, we will give reasons and explain the remedies available, as
          required by PAIA.
        </p>
      </>
    ),
  },
  {
    id: 'remedies',
    title: 'Remedies and complaints',
    searchText: 'remedies complaint information regulator court internal appeal',
    content: (
      <>
        <p>
          If you are dissatisfied with a decision on a PAIA request, you may use the remedies
          provided by PAIA. These can include an internal appeal or a complaint to the Information
          Regulator, depending on the nature of the decision and the applicable procedure.
        </p>
        <p>
          Information Regulator:{' '}
          <a href={INFORMATION_REGULATOR_URL} target="_blank" rel="noopener noreferrer">
            {INFORMATION_REGULATOR_URL} <ExternalLink size={13} className="inline" aria-hidden="true" />
          </a>
          <br />
          Complaints:{' '}
          <a href={INFORMATION_REGULATOR_COMPLAINTS_URL} target="_blank" rel="noopener noreferrer">
            {INFORMATION_REGULATOR_COMPLAINTS_URL}{' '}
            <ExternalLink size={13} className="inline" aria-hidden="true" />
          </a>
        </p>
        <p>
          The owner must confirm the internal appeal procedure and any applicable court process.
        </p>
      </>
    ),
  },
  {
    id: 'popia-requests',
    title: 'Personal information requests under POPIA',
    searchText: 'POPIA access correction deletion personal information privacy dashboard',
    content: (
      <>
        <p>
          If you want to access, correct or delete your own personal information, use the{' '}
          <Link to="/privacy-dashboard">Privacy &amp; Data Management</Link> page. The{' '}
          <Link to="/privacy">Privacy Policy</Link> explains the process, the information involved
          and your rights.
        </p>
        <p>
          POPIA requests are handled separately from PAIA requests, although some records may be
          subject to both regimes. We may need to verify your identity before acting.
        </p>
      </>
    ),
  },
  {
    id: 'availability',
    title: 'Availability of this manual',
    searchText: 'availability website copy request format languages',
    content: (
      <>
        <p>
          This manual is available on the DinoProject website at <Link to="/paia">/paia</Link>. A
          copy can be requested from the Information Officer. The owner should confirm whether a
          printed copy, alternative format or translation is required.
        </p>
        <p>
          The manual will be reviewed when the Service, legal requirements or the Information
          Officer changes. The version and last-updated date are shown at the top of this page.
        </p>
      </>
    ),
  },
]

export default function Paia() {
  useDocumentTitle('PAIA Manual', ' — DinoProject')

  return (
    <LegalDocument
      title="PAIA Manual"
      subtitle="How to request access to records held by DinoProject under the Promotion of Access to Information Act, 2 of 2000."
      icon={BookOpen}
      version={PRIVACY_POLICY_VERSION}
      lastUpdated={PRIVACY_LAST_UPDATED}
      intro={
        <>
          <p>
            This manual explains the PAIA request process and the records DinoProject holds. It is
            separate from the <Link to="/privacy">Privacy Policy</Link> (which explains personal
            information processing) and the <Link to="/terms">Terms and Conditions</Link> (which
            govern use of the Service).
          </p>
          <p>
            Amber bracketed fields are placeholders that the owner must verify before publication.
          </p>
        </>
      }
      sections={sections}
      relatedLinks={[
        { to: '/privacy', label: 'Privacy Policy', description: 'Personal information and POPIA rights.' },
        { to: '/terms', label: 'Terms and Conditions', description: 'Rules for using DinoProject.' },
        { to: '/privacy-dashboard', label: 'Privacy & Data Management', description: 'Self-service privacy requests.' },
      ]}
    />
  )
}
