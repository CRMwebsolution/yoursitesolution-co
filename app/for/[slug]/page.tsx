import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { Metadata } from "next";
import { OsintProspectPreview } from "@/components/osint-prospect-preview";
import { readProspectPreview } from "@/lib/prospect-preview-server";
import "./for-preview.css";

export const metadata: Metadata = {
  title: "Website and automation concept",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default async function ProspectPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const [{ slug }, { t }] = await Promise.all([params, searchParams]);
  const payload = slug === "preview" ? readProspectPreview(t) : null;

  if (!payload) {
    return (
      <>
        <SiteHeader />
        <main id="main-content" className="mx-auto max-w-2xl px-6 py-16">
          <h1 className="text-3xl font-bold">This preview link has ended</h1>
          <p className="mt-4">You can see more examples or ask Cody for a fresh preview.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="button" href="/upgrades">See examples</a>
            <a className="button button-outline" href="/contact">Contact Cody</a>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  return (
    <main id="main-content">
      <OsintProspectPreview payload={payload} />
    </main>
  );
}
