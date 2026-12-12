import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import HeadingText from "@/components/HeadingText";
import { pageMeta, withBrand } from "@/lib/seo";
import { SITE, LINKS, TEL_HREF } from "@/config/site";
import { contentReady } from "@/config/routes";
import { notFound } from "next/navigation";

export const metadata: Metadata = pageMeta("terms", {
  title: withBrand("Terms and Conditions"),
  description: "Terms for using the Namokar Eye & Oculoplasty Centre website.",
});

export default function Page() {
  if (!contentReady("terms")) notFound();
  return (
    <main id="main">
      <section className="page-hero page-hero--none"><div className="container page-hero-grid"><div className="page-hero-copy">
        <Breadcrumb current="Terms and Conditions" />
        <h1 className="page-title"><HeadingText>Terms and Conditions</HeadingText></h1>
        <p className="lead">These terms apply when you access or use the Namokar Eye &amp; Oculoplasty Centre website.</p>
        <p className="article-meta">Last updated: 12 December 2026</p>
      </div></div></section>
      <section className="section section--tight"><div className="container article legal-copy">
        <h2 className="h2">Using this website</h2>
        <p>You may use this website to learn about the centre, its services and how to get in touch. Please use it lawfully, do not interfere with its operation, and do not attempt to access systems or information that are not intended for public use.</p>

        <h2 className="h2">General information, not medical advice</h2>
        <p>Website content is provided for general information and education. It is not a diagnosis, medical advice or a substitute for an examination and advice from a qualified clinician. Eye conditions and treatment options differ from person to person. Contact a qualified healthcare professional about your situation; for an urgent eye problem, seek prompt medical care.</p>

        <h2 className="h2">Appointments and communication</h2>
        <p>Appointments are currently arranged by calling the centre at <a href={TEL_HREF}>{SITE.phone.display}</a>. Sending an enquiry or viewing this website does not create an appointment or establish a doctor-patient relationship. An appointment is arranged only when the centre confirms it. Do not use the website for emergencies or to send sensitive medical information.</p>

        <h2 className="h2">External links</h2>
        <p>This website may link to third-party services, including Google Maps for directions. Those services are operated independently and have their own terms and privacy practices. We are not responsible for their content or operation.</p>

        <h2 className="h2">Website content</h2>
        <p>Unless stated otherwise, the website’s text, design and materials are owned by or used with permission by Namokar. You may view and print pages for personal, non-commercial use. Do not republish or commercially use website materials without prior permission. Names and marks belonging to others remain their owners’ property.</p>

        <h2 className="h2">Availability and liability</h2>
        <p>We aim to keep the website information useful and available, but it may change, contain errors or be temporarily unavailable. To the extent permitted by applicable law, Namokar is not liable for loss arising from reliance on general website information or inability to access the website. Nothing in these terms excludes liability that cannot legally be excluded.</p>

        <h2 className="h2">Changes and governing law</h2>
        <p>We may update these terms by publishing a revised version on this page. The date above shows when the page was last updated. These terms are governed by the laws of India, and courts with jurisdiction in Delhi, India will hear disputes, subject to applicable law.</p>

        <h2 className="h2">Contact</h2>
        <p>Questions about these terms? Call <a href={TEL_HREF}>{SITE.phone.display}</a> or use the <Link href={LINKS.contact}>Contact Us</Link> page. Namokar Eye &amp; Oculoplasty Centre is located at {SITE.address.street}, {SITE.address.locality} {SITE.address.postalCode}, India.</p>
        <p>Read our <Link href={LINKS.privacy}>Privacy Policy</Link> and <Link href="/data-deletion">Data Deletion</Link> page.</p>
      </div></section>
    </main>
  );
}
