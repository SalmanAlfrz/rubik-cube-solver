import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PatternCard } from "@/components/pattern-card";
import { PatternPlayer } from "@/components/patterns/pattern-player";
import { localPatterns } from "@/i18n/content";
import { getText } from "@/i18n/server";
import { listPatterns } from "@/services/patterns.service";

type Props = { params: Promise<{ slug: string }> };

const readPatterns = cache(async () => {
  await connection();
  return localPatterns(await listPatterns());
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pattern = (await readPatterns()).find((p) => p.slug === slug);
  return { title: pattern?.name ?? (await getText()).m.patterns.notFound };
}

export default async function PatternPage({ params }: Props) {
  const { slug } = await params;
  const patterns = await readPatterns();
  const pattern = patterns.find((p) => p.slug === slug);
  if (!pattern) notFound();
  const text = (await getText()).m.patterns;
  const others = patterns.filter((p) => p.slug !== slug).slice(0, 4);
  return (
    <div className="wrap pt-[18px]">
      <Link className="back-link" href="/pola">
        {text.back}
      </Link>
      <div className="page-title pt-2.5">
        <div>
          <h1>{pattern.name}</h1>
          <p>{pattern.description}</p>
        </div>
      </div>
      <PatternPlayer key={slug} pattern={pattern} />
      {others.length > 0 && (
        <section className="section">
          <h2 className="mb-3.5">{text.more}</h2>
          <ul className="gallery is-four">
            {others.map((other) => (
              <li key={other.slug}>
                <PatternCard pattern={other} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
