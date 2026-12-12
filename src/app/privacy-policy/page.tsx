import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import HeadingText from "@/components/HeadingText";
import { pageMeta, withBrand } from "@/lib/seo";
import { SITE, LINKS, TEL_HREF, MAPS_LINK } from "@/config/site";
import { contentReady } from "@/config/routes";
import { notFound } from "next/navigation";

export const metadata: Metadata = pageMeta("privacy", {
  title: withBrand("Privacy Policy"),
  description: `How Namokar Eye & Oculoplasty Centre handles information when you visit this website or contact the centre.`,
});

export default function Page() {
  if (!contentReady("privacy")) notFound();
  return (
    <main id="main">
      <section className="page-hero page-hero--none">
        <div className="container page-hero-grid"><div className="page-hero-copy">
          <Breadcrumb current="Privacy Policy" />
          <h1 className="page-title"><HeadingText>Privacy Policy</HeadingText></h1>
          <p className="lead">Your privacy matters to us. This page explains what information this website handles and how to contact Namokar with a privacy request.</p>
          <p className="article-meta">Last updated: 12 December 2026</p>
        </div></div>
      </section>
      <section className="section section--tight"><div className="container article legal-copy">
        <h2 className="h2">Who we are</h2>
        <p>This website is for Namokar Eye &amp; Oculoplasty Centre, {SITE.address.street}, {SITE.address.locality} {SITE.address.postalCode}, India (“Namokar”, “we”, “us” or “our”). For questions about this policy or to make a request, call <a href={TEL_HREF}>{SITE.phone.display}</a> or use our <Link href={LINKS.contact}>contact page</Link>.</p>

        <h2 className="h2">Information this website handles</h2>
        <p>You can browse the website without submitting personal information. Appointment enquiries are currently arranged by phone; the website’s online appointment form is switched off. If you call or otherwise contact the centre, we may receive the details you choose to share, such as your name, phone number and the reason for your enquiry. Please do not send detailed medical records through general website channels.</p>
        <p>The website does not currently use analytics or advertising trackers and does not set its own cookies. If you choose to load the Google map on the Contact page, your browser connects to Google and Google may process information under its own privacy terms. The directions link also opens Google Maps.</p>

        <h2 className="h2">How information is used</h2>
        <p>Information you provide when contacting the centre is used to respond to your enquiry, help coordinate care or appointments, and meet applicable legal obligations. We do not use this website to collect information for advertising.</p>

        <h2 className="h2">Sharing and storage</h2>
        <p>We do not sell personal information. Information may be handled by authorised staff and service providers supporting the centre, or disclosed when required by law. The website does not currently submit appointment enquiries to an online form service because that form is disabled.</p>
        <p>We keep information only for as long as needed for the purpose it was provided, applicable record keeping requirements and the resolution of enquiries or disputes. Medical records held as part of care may be subject to separate retention requirements.</p>

        <h2 className="h2">Your choices and requests</h2>
        <p>You can ask us about personal information you have shared with the centre, request correction where appropriate, or ask for deletion where we are permitted to do so. We may need to verify your identity and may retain information where required by law or for legitimate record keeping.</p>
        <p>See our <Link href="/data-deletion">data deletion instructions</Link> for how to submit a deletion request.</p>

        <h2 className="h2">Children’s information</h2>
        <p>This website is intended for people seeking information about eye care. A parent or guardian should contact the centre on behalf of a child and should share only information needed to arrange care.</p>

        <h2 className="h2">Security and policy changes</h2>
        <p>We take reasonable steps to protect information handled by the centre. No internet transmission or storage method can be guaranteed completely secure. We may update this policy; the latest version and its update date will appear on this page.</p>

        <h2 className="h2">Contact</h2>
        <p>Contact Namokar Eye &amp; Oculoplasty Centre at <a href={TEL_HREF}>{SITE.phone.display}</a> or visit the centre at {SITE.address.street}, {SITE.address.locality} {SITE.address.postalCode}, India. <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer">Get directions</a>.</p>
      </div></section>
    </main>
  );
}
