import type { Metadata } from "next";
import Breadcrumb from "@/components/Breadcrumb";
import HeadingText from "@/components/HeadingText";
import { pageMeta, withBrand } from "@/lib/seo";
import { SITE, TEL_HREF } from "@/config/site";

export const metadata: Metadata = pageMeta("dataDeletion", {
  title: withBrand("Data Deletion Request"),
  description: "How to request deletion of personal information shared with Namokar Eye & Oculoplasty Centre.",
});

export default function Page() {
  return (
    <main id="main">
      <section className="page-hero page-hero--none"><div className="container page-hero-grid"><div className="page-hero-copy">
        <Breadcrumb current="Data Deletion" />
        <h1 className="page-title"><HeadingText>Data Deletion Request</HeadingText></h1>
        <p className="lead">You can ask Namokar to delete personal information you have shared with the centre.</p>
        <p className="article-meta">Last updated: 12 December 2026</p>
      </div></div></section>
      <section className="section section--tight"><div className="container article legal-copy">
        <h2 className="h2">How to make a request</h2>
        <p>Call Namokar Eye &amp; Oculoplasty Centre at <a href={TEL_HREF}>{SITE.phone.display}</a>, or visit the centre at {SITE.address.street}, {SITE.address.locality} {SITE.address.postalCode}, India. Tell us that you are requesting deletion of personal information and provide enough detail for us to identify the information and verify your identity.</p>
        <p>Please do not include passwords, payment information or detailed medical records in an ordinary message. We may contact you to verify the request or clarify which information you mean.</p>

        <h2 className="h2">What happens next</h2>
        <p>We will review your request and delete information where we are able to do so. Some information may need to be retained to meet legal, medical record keeping, safety or dispute resolution requirements. If we cannot delete some information, we will explain the reason where appropriate.</p>
        <p>This website’s online appointment enquiry form is currently switched off. If you contacted the centre by phone or another channel, please mention the approximate date and the contact detail you used so the team can locate the relevant enquiry.</p>

        <h2 className="h2">Related information</h2>
        <p>Read the <a href="/privacy-policy">Privacy Policy</a> to learn how information is handled on this website and by the centre.</p>
      </div></section>
    </main>
  );
}
