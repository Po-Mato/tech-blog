import { describe, expect, it, vi } from "vitest";
import fs from "node:fs/promises";
import { getGameCatalog } from "./games";
import { checkedAtText, getDailyCatalog } from "./daily";
import { generateMetadata } from "../../app/daily/page";

vi.mock("node:fs/promises", () => ({ default: { readdir: vi.fn(), readFile: vi.fn() } }));
vi.mock("./games", () => ({ getGameCatalog: vi.fn() }));

const tool = { date: "2026-12-23", modified: "2026-12-23T19:00:00+09:00", title: "대학 지도", description: "현황" };
function fixture(date: string, modified = tool.modified) {
  vi.mocked(fs).readdir.mockResolvedValue([tool.date + ".json"]);
  vi.mocked(fs).readFile.mockResolvedValue(JSON.stringify({ ...tool, modified }));
  vi.mocked(getGameCatalog).mockResolvedValue([
    { date, standalone: { date, type: "standalone", title: "게임", description: "설명" } },
    { date: "2026-12-25", standalone: null },
  ]);
}

describe("일일 프로젝트 목록", () => {
  it("같은 날짜에는 도구를 우선하고 일반 게임은 제외한다", async () => {
    fixture(tool.date);
    const { projects, modified } = await getDailyCatalog();
    expect(projects.map(p => p.section)).toEqual(["daily", "games"]);
    expect(projects.map(p => p.format)).toEqual(["웹 도구", "게임"]);
    expect(modified).toBe(tool.modified);
    expect((await generateMetadata()).openGraph?.images).toMatchObject([{ url: "/daily/2026-12-23/art/share.jpg" }]);
  });
  it.each(["추모 공간", "레이싱 게임"])("일일 프로젝트 경로와 별개로 %s 유형을 표시한다", async format => {
    fixture(tool.date);
    vi.mocked(fs).readFile.mockResolvedValue(JSON.stringify({ ...tool, format }));
    const { projects } = await getDailyCatalog();
    expect(projects[0]).toMatchObject({ section: "daily", format, date: tool.date });
    expect(projects[1]).toMatchObject({ section: "games", format: "게임" });
  });
  it("잘못된 유형 값이 목록에 노출되지 않도록 검증한다", async () => {
    fixture(tool.date);
    vi.mocked(fs).readFile.mockResolvedValue(JSON.stringify({ ...tool, format: "  " }));
    await expect(getDailyCatalog()).rejects.toThrow("Invalid daily format");
  });
  it("새 게임이 첫 작품이면 공유 이미지와 목록 날짜가 함께 갱신된다", async () => {
    fixture("2026-12-24");
    const { projects, modified } = await getDailyCatalog();
    expect(projects[0].section).toBe("games");
    expect(modified).toBe("2026-12-24");
    const metadata = await generateMetadata();
    const image = [{ url: "/games/2026-12-24/art/share.jpg", alt: "게임" }];
    expect(metadata.openGraph?.images).toMatchObject(image);
    expect(metadata.twitter?.images).toMatchObject(image);
  });
  it("지난 작품을 갱신해도 발행 순서는 유지하고 수정 시각은 한국 날짜에 맞춘다", async () => {
    const modified = "2026-12-23T15:30:00Z";
    fixture("2026-12-24", modified);
    const catalog = await getDailyCatalog();
    expect(catalog.projects[0].section).toBe("games");
    expect(catalog.modified).toBe(modified);
    expect(checkedAtText(tool)).toBe("19:00");
    expect(checkedAtText({ ...tool, modified })).toBe("2026-12-24 00:30");
  });
});
