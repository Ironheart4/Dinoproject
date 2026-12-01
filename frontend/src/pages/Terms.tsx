// Terms.tsx — Terms and Conditions
// Operational terms for using DinoProject. Bracketed placeholders must be
// completed and reviewed by the owner; this page does not invent legal details.
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import LegalDocument, { LegalCallout, LegalPlaceholder } from '../components/LegalDocument'
import type { LegalSection } from '../components/LegalDocument'
import {
  LEGAL_ENTITY_PLACEHOLDER,
  PRIVACY_CONTACT_EMAIL,
  REGISTERED_ADDRESS_PLACEHOLDER,
  TERMS_VERSION,
  PRIVACY_LAST_UPDATED,
} from '../lib/privacy'
import { useDocumentTitle } from '../lib/useDocumentTitle'

const sections: LegalSection[] = [
  {
    id: 'agreement',
    title: 'Agreement to these terms',
    searchText: 'agreement accept terms conditions contract',
    content: (
      <>
        <p>
          These Terms and Conditions (&ldquo;Terms&rdquo;) govern your access to and use of the
          DinoProject website, applications, content and services (together, the
          &ldquo;Service&rdquo;). By creating an account, using the Service or continuing to use it,
          you agree to these Terms.
        </p>
        <p>
          If you do not agree, do not use the Service. If you use the Service on behalf of an
          organisation, you confirm that you are authorised to accept these Terms for that
          organisation.
        </p>
        <p>
          These Terms are separate from the <Link to="/privacy">Privacy Policy</Link>, which
          explains how personal information is processed.
        </p>
      </>
    ),
  },
  {
    id: 'who-we-are',
    title: 'Who we are',
    searchText: 'operator legal entity address contact',
    content: (
      <>
        <p>The Service is operated by:</p>
        <ul>
          <li>Legal entity: <LegalPlaceholder>{LEGAL_ENTITY_PLACEHOLDER}</LegalPlaceholder></li>
          <li>Registered address: <LegalPlaceholder>{REGISTERED_ADDRESS_PLACEHOLDER}</LegalPlaceholder></li>
          <li>
            Contact: <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>
          </li>
        </ul>
        <LegalCallout title="Owner verification required" tone="warning">
          The legal entity and registered address are placeholders. They must be confirmed before
          these Terms are published as final.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'accounts',
    title: 'Accounts and eligibility',
    searchText: 'account registration password security age children eligibility',
    content: (
      <>
        <p>
          You must provide accurate registration information and keep it up to date. You are
          responsible for maintaining the confidentiality of your password and for activity under
          your account. Notify us promptly if you believe your account has been compromised.
        </p>
        <p>
          You may not share your account, impersonate another person, or create an account for
          someone else without authority. We may suspend or close accounts that breach these Terms
          or create a security risk.
        </p>
        <p>
          The Service is intended for a general audience. The owner must confirm the minimum age
          and any parental-consent requirements before the Service is offered to children. See the
          children&rsquo;s section of the <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    searchText: 'acceptable use prohibited abuse scraping hacking harassment',
    content: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>use the Service for unlawful, harmful, fraudulent or deceptive purposes;</li>
          <li>upload malware, attempt to gain unauthorised access, or interfere with the Service or its providers;</li>
          <li>scrape, harvest or bulk-extract personal information or content without permission;</li>
          <li>harass, threaten, defame or discriminate against another person;</li>
          <li>post content that infringes intellectual property, privacy or other rights;</li>
          <li>bypass rate limits, authentication, paywalls or other technical controls;</li>
          <li>use the AI assistant to generate unlawful, harmful or misleading content, or to attempt prompt injection.</li>
        </ul>
        <p>
          We may investigate suspected abuse and may remove content, restrict access or report
          conduct to the relevant authorities where appropriate.
        </p>
      </>
    ),
  },
  {
    id: 'forum',
    title: 'Forum and user content',
    searchText: 'forum posts replies public content licence moderation delete',
    content: (
      <>
        <p>
          Forum posts and replies are public. Do not post personal, confidential or sensitive
          information. You retain ownership of the content you create, but you grant DinoProject a
          non-exclusive, worldwide, royalty-free licence to host, display, reproduce and moderate
          that content for the purpose of operating and promoting the Service.
        </p>
        <p>
          You are responsible for your content and for ensuring you have the rights to post it. We
          may remove, edit, lock or anonymise content that breaches these Terms, the law or the
          rights of others. Moderation decisions are made at our discretion, but we do not promise
          to monitor every post.
        </p>
        <p>
          Deleting an account does not automatically delete public forum content. A deletion
          request is reviewed under the <Link to="/privacy">Privacy Policy</Link> and may result in
          deletion, anonymisation or retention where required.
        </p>
      </>
    ),
  },
  {
    id: 'educational-content',
    title: 'Educational content and quizzes',
    searchText: 'education dinosaur facts quiz accuracy scientific disclaimer',
    content: (
      <>
        <p>
          DinoProject provides dinosaur-related educational content, quizzes, timelines, 3D models
          and community discussions. Content is for general educational interest. Palaeontology
          changes as new evidence emerges, and content may not reflect the latest scientific
          consensus.
        </p>
        <p>
          Quiz scores and progress are provided for learning and entertainment. They are not an
          academic qualification or professional assessment.
        </p>
      </>
    ),
  },
  {
    id: 'ai',
    title: 'DinoBot AI assistant',
    searchText: 'AI DinoBot generated content accuracy Hugging Face disclaimer',
    content: (
      <>
        <p>
          DinoBot uses an external AI model to generate responses. AI output can be inaccurate,
          incomplete or unexpected. Verify important information independently and do not rely on
          DinoBot for professional, medical, legal, financial or safety advice.
        </p>
        <p>
          Do not submit personal, confidential or sensitive information to DinoBot. Messages are
          transmitted to an external provider as described in the{' '}
          <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: 'payments',
    title: 'Support, premium access and payments',
    searchText: 'donation payment PayPal premium subscription refund',
    content: (
      <>
        <p>
          Optional support payments are processed by PayPal. DinoProject does not receive or store
          card or bank details. Premium access is granted according to the plan shown at checkout
          or confirmed by the project owner.
        </p>
        <p>
          Prices, plan features and access periods may change. Any refund, cancellation or
          chargeback policy must be confirmed by the owner and, where applicable, PayPal. The
          current policy is:{' '}
          <LegalPlaceholder>[REFUND AND CANCELLATION POLICY — TO BE CONFIRMED BY OWNER]</LegalPlaceholder>.
        </p>
        <p>
          You are responsible for any taxes or charges that apply to your support payment. Contact
          us if you believe a payment was made in error.
        </p>
      </>
    ),
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual property',
    searchText: 'copyright trademark licence content ownership 3D models',
    content: (
      <>
        <p>
          The Service, including its software, design, text, graphics, logos and original content,
          is owned by or licensed to DinoProject and is protected by applicable intellectual
          property laws. You may use the Service for personal, non-commercial educational purposes.
        </p>
        <p>
          You may not copy, redistribute, sell, sublicense or create derivative works from the
          Service or its content without permission, except where the law allows it. Third-party
          assets, 3D models, images and trademarks remain the property of their respective owners.
        </p>
      </>
    ),
  },
  {
    id: 'third-party',
    title: 'Third-party services and links',
    searchText: 'third party PayPal Supabase Vercel Render Hugging Face links',
    content: (
      <>
        <p>
          The Service relies on third-party providers and may link to external websites, videos or
          assets. Those providers and sites have their own terms and privacy practices. DinoProject
          is not responsible for their content, availability or processing.
        </p>
        <p>
          A link does not imply endorsement. Use third-party services at your own risk and review
          their terms.
        </p>
      </>
    ),
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    searchText: 'availability downtime maintenance changes features',
    content: (
      <>
        <p>
          We aim to keep the Service available, but it is provided on an &ldquo;as available&rdquo;
          basis. We may suspend, change or discontinue features, including for maintenance,
          security, legal or operational reasons. We do not guarantee uninterrupted or error-free
          access.
        </p>
        <p>
          We may update these Terms. The version and last-updated date are shown at the top of this
          page. Continued use after a material change means you accept the updated Terms, to the
          extent permitted by law.
        </p>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'Disclaimers and limitation of liability',
    searchText: 'disclaimer liability warranties loss indirect',
    content: (
      <>
        <p>
          To the maximum extent permitted by law, the Service is provided without warranties of any
          kind, whether express or implied. We do not warrant that content is accurate, complete,
          current or suitable for a particular purpose.
        </p>
        <p>
          To the maximum extent permitted by law, DinoProject and its operators will not be liable
          for indirect, incidental, special or consequential loss, loss of data, loss of profits,
          or loss arising from reliance on content or AI output. Nothing in these Terms excludes
          liability that cannot lawfully be excluded, including liability for fraud or for death or
          personal injury caused by negligence where exclusion is not permitted.
        </p>
        <LegalCallout title="Legal review required" tone="warning">
          Liability, consumer-protection and jurisdiction wording must be reviewed for the
          entity&rsquo;s actual legal structure and the territories it serves.
        </LegalCallout>
      </>
    ),
  },
  {
    id: 'termination',
    title: 'Suspension and termination',
    searchText: 'termination suspend account breach delete',
    content: (
      <>
        <p>
          We may suspend or terminate your access if you breach these Terms, create a security or
          legal risk, or if required by law. You may stop using the Service at any time and may
          request deletion through the{' '}
          <Link to="/privacy-dashboard">Privacy &amp; Data Management</Link> page.
        </p>
        <p>
          Termination does not automatically delete records that we must retain for legal,
          financial, security or accountability reasons. The <Link to="/privacy">Privacy Policy</Link>{' '}
          explains the review process.
        </p>
      </>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy',
    searchText: 'privacy personal information POPIA policy',
    content: (
      <>
        <p>
          Our <Link to="/privacy">Privacy Policy</Link> explains what personal information we
          collect, why, where it is stored, who receives it and how to exercise your rights under
          POPIA. It forms part of the overall agreement between you and DinoProject.
        </p>
      </>
    ),
  },
  {
    id: 'governing-law',
    title: 'Governing law and disputes',
    searchText: 'governing law South Africa jurisdiction dispute',
    content: (
      <>
        <p>
          These Terms are governed by the laws of the Republic of South Africa, subject to any
          mandatory consumer protections that apply to you. The parties should first try to resolve
          a dispute informally by contacting{' '}
          <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>.
        </p>
        <p>
          If informal resolution fails, the dispute may be referred to a court or forum with
          jurisdiction. The specific forum and any arbitration or mediation clause must be
          confirmed by the owner&rsquo;s legal adviser.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    searchText: 'contact email address',
    content: (
      <>
        <p>
          Questions about these Terms can be sent to{' '}
          <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>. Privacy requests
          should use the <Link to="/privacy-dashboard">Privacy &amp; Data Management</Link> page or
          the contact details in the <Link to="/privacy">Privacy Policy</Link>.
        </p>
        <p>
          Information about accessing records under PAIA is available in the{' '}
          <Link to="/paia">PAIA Manual</Link>.
        </p>
      </>
    ),
  },
]

export default function Terms() {
  useDocumentTitle('Terms and Conditions', ' — DinoProject')

  return (
    <LegalDocument
      title="Terms and Conditions"
      subtitle="The rules for using DinoProject, including accounts, community content, AI, payments and liability."
      icon={FileText}
      version={TERMS_VERSION}
      lastUpdated={PRIVACY_LAST_UPDATED}
      intro={
        <>
          <p>
            These Terms govern your use of DinoProject. They are not the Privacy Policy: the{' '}
            <Link to="/privacy">Privacy Policy</Link> explains how personal information is
            processed.
          </p>
          <p>
            Amber bracketed fields are placeholders that the owner and legal adviser must verify.
            They are not final legal details.
          </p>
        </>
      }
      sections={sections}
      relatedLinks={[
        { to: '/privacy', label: 'Privacy Policy', description: 'How personal information is processed.' },
        { to: '/paia', label: 'PAIA Manual', description: 'How to request records.' },
        { to: '/privacy-dashboard', label: 'Privacy & Data Management', description: 'Manage your privacy choices.' },
      ]}
    />
  )
}
