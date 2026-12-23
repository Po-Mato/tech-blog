import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

import { DailyViewCount, DailyViewCounts } from "../../src/components/DailyViewCounts";
import { checkedAtText, getDailyCatalog } from "../../src/lib/daily";
import { site } from "../../src/lib/site";

export const dynamic = "force-static";
const getCatalog = cache(getDailyCatalog);
const title = "일일 프로젝트";
const searchTitle = "일일 프로젝트 – 오늘의 화제로 만든 웹 도구와 게임";
const description = "그날 화제가 된 주제로 만든 웹 도구와 게임을 날짜별로 만나 보세요. 설치 없이 브라우저에서 바로 열 수 있습니다.";
const url = `${site.url}/daily/`;

export async function generateMetadata(): Promise<Metadata> {
  const { projects: [latest] } = await getCatalog();
  const images = [latest ? {
    url: `/${latest.section}/${latest.date}/art/share.jpg`,
    width: 1200,
    height: 630,
    alt: latest.title,
  } : { url: site.ogImage, alt: title }];
  return {
    title: searchTitle,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    openGraph: {
      type: "website", title: searchTitle, description, images, url,
      siteName: site.title, locale: site.locale.replace("-", "_"),
    },
    twitter: { card: "summary_large_image", title: searchTitle, description, images },
  };
}

export default async function DailyProjectsPage() {
  const { projects, modified } = await getCatalog();

  const collection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": url + "#page",
    name: title,
    description,
    url,
    inLanguage: site.locale,
    dateModified: modified,
    isPartOf: { "@type": "WebSite", "@id": site.url + "/#site", name: site.title, url: site.url + "/" },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: projects.length,
      itemListElement: projects.map(({ title, section, date }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: title,
        url: `${site.url}/${section}/${date}/`,
      })),
    },
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-10 text-white sm:px-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collection).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-4xl font-bold">{title}</h1>
      <p className="mt-3 mb-10 text-lg leading-relaxed break-keep text-white/85">{description}</p>
      <DailyViewCounts>
        <ol className="grid gap-6 sm:grid-cols-2">
          {projects.map((project, i) => {
            const { date, title, description, section } = project;
            const href = `/${section}/${date}/`;
            return (
              <li className={i === 0 ? "sm:col-span-2" : ""} key={href}>
                {/* These documents have no Next.js route payload. */}
                <a
                  href={href}
                  className="group block h-full overflow-hidden rounded-xl border border-white/20 bg-black/50 transition-colors hover:border-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-200"
                >
                  <Image
                    src={`${href}art/share.jpg`}
                    width={1200}
                    height={630}
                    alt=""
                    className="w-full"
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-white/75">
                      <span>
                        <time dateTime={date}>{date}</time> · {section === "games" ? "게임" : "웹 도구"}
                        {project.section === "daily" && <> · <time dateTime={project.modified} title="한국 시간">{checkedAtText(project)} 기준</time></>}
                      </span>
                      <DailyViewCount work={`${section}-${date}`} />
                    </div>
                    <h2 className="mt-1 text-xl font-semibold break-keep group-hover:underline sm:text-2xl">{title}</h2>
                    <p className="mt-2 leading-relaxed break-keep text-white/85">{description}</p>
                  </div>
                </a>
              </li>
            );
          })}
        </ol>
      </DailyViewCounts>
      <Link prefetch={false} className="mt-8 inline-block py-2 text-cyan-100 underline underline-offset-4" href="/games/">
        전체 게임 목록 보기
      </Link>
      <a className="ml-5 inline-block py-2 text-sm text-white/75 underline underline-offset-4" href="/privacy/#daily-views">
        조회수 집계 기준
      </a>
    </main>
  );
}
