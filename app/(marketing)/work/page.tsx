import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { publishedProjects } from "@/config/site";

export const metadata: Metadata = {
  title: "3 M Trailer Rental Case Study",
  description: "See how 3 M Trailer Rental handles online bookings, checkout, and renter reminders.",
  alternates: { canonical: "/work" },
};

const features = [
  {
    title: "Find an available trailer",
    detail: "Renters choose their dates and see which trailers and equipment are available before they start checkout.",
  },
  {
    title: "Complete the rental online",
    detail: "Eligible rentals support card payment online. The booking flow collects the required documents and a signed rental agreement.",
  },
  {
    title: "Get pickup and return reminders",
    detail: "Automated reminders give opted-in renters the details they need for pickup and return.",
  },
];

export default function WorkPage() {
  const project = publishedProjects[0];

  return (
    <main id="main-content">
      <PageHero
        eyebrow="Case study"
        title={<>How 3 M Trailer Rental handles <em>bookings online.</em></>}
        description={project.summary}
      />
      <section className="section">
        <div className="shell empty-work">
          <h2>From availability to pickup</h2>
          <p>I built this for my own rental business in Newport, NC. Customers can handle the booking online, and I can focus on getting equipment ready.</p>
          {features.map((feature) => (
            <article key={feature.title}>
              <h3>{feature.title}</h3>
              <p>{feature.detail}</p>
            </article>
          ))}
          <div className="flex flex-wrap gap-3">
            <Link className="button" href="/free-demo">Ask for a mockup <ArrowRight aria-hidden="true" /></Link>
            <a className="button button-outline" href={project.href}>Visit 3 M Trailer Rental</a>
          </div>
        </div>
      </section>
    </main>
  );
}
