import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

import { getGameCatalog } from "../../src/lib/games";
import { site } from "../../src/lib/site";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "데일리 미니게임",
  description: "매일 트렌드 기반으로 가볍게 즐기는 Mato Po Tech Blog 미니게임을 모아봅니다.",
  alternates: {
    canonical: "/games/",
  },
  openGraph: {
    type: "website",
    url: `${site.url}/games/`,
    title: `데일리 미니게임 | ${site.title}`,
    description: "매일 트렌드 기반으로 가볍게 즐기는 Mato Po Tech Blog 미니게임을 모아봅니다.",
    images: [{ url: site.ogImage }],
  },
};

export default async function GamesPage() {
  const games = await getGameCatalog();

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 text-white sm:px-10">
      <header className="mb-10">
        <h1 className="text-4xl font-bold">데일리 미니게임</h1>
        <p className="mt-3 text-lg text-white/80">
          그날의 화제를 담은 게임을 날짜별로 만나 보세요.
        </p>
        <Link href="/daily/" className="mt-2 inline-block py-2 text-cyan-100 underline underline-offset-4">
          웹 도구와 게임을 모은 일일 프로젝트 보기
        </Link>
      </header>

      {games.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-black/30 p-6">
          <p className="text-white/80">아직 게임이 없습니다.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {games.map(({ date: d, standalone }) => standalone ? (
            <li key={d}>
              {/* Use a document navigation. Standalone pages have no Next.js route payload. */}
              <a
                href={`/games/${d}/`}
                className="group block overflow-hidden rounded-xl border border-white/20 bg-black/40 transition-colors hover:border-amber-300 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Image
                  src={`/games/${d}/art/share.jpg`}
                  width={1200}
                  height={630}
                  alt=""
                  className="w-full"
                />
                <div className="p-5 sm:p-6">
                  <time dateTime={d} className="text-sm text-white/70">{d}</time>
                  <h2 className="mt-1 text-2xl font-semibold group-hover:underline">{standalone.title}</h2>
                  <p className="mt-2 break-keep leading-relaxed text-white/85">{standalone.description}</p>
                </div>
              </a>
            </li>
          ) : (
            <li
              key={d}
              className="rounded-xl border border-white/10 bg-black/30 p-6 backdrop-blur"
            >
              <div className="text-sm text-white/60">{d}</div>
              <Link className="mt-1 inline-block text-xl font-semibold hover:underline" href={`/games/${d}/`}>
                오늘의 게임
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
