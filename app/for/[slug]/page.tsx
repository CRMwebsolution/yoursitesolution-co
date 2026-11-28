import type { Metadata } from "next";
import { OsintProspectPreview } from "@/components/osint-prospect-preview";
import {
  decodePreviewToken,
  fallbackPreviewPayload,
} from "@/lib/osint-preview";
import "./for-preview.css";

type ProspectPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: ProspectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { t } = await searchParams;
  const decodedSlug = decodeURIComponent(slug);
  const payload =
    decodePreviewToken(t) ?? fallbackPreviewPayload(decodedSlug);

  return {
    title: `Concept for ${payload.n}`,
    description: `Interactive website and automation concept prepared for ${payload.n} (${payload.c}, ${payload.co} County, NC) by Your Site Solution.`,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
  };
}

export default async function ProspectPreviewPage({
  params,
  searchParams,
}: ProspectPageProps) {
  const { slug } = await params;
  const { t } = await searchParams;
  const decodedSlug = decodeURIComponent(slug);
  const payload =
    decodePreviewToken(t) ?? fallbackPreviewPayload(decodedSlug);

  return (
    <main id="main-content">
      <OsintProspectPreview payload={payload} />
    </main>
  );
}
