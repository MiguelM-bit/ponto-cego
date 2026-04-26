import { formatRelativeTime, parseTags, truncateText, cn } from "@/lib/utils";

describe("formatRelativeTime", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2024-01-15T12:00:00Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns "just now" for dates less than 60 seconds ago', () => {
    const date = new Date("2024-01-15T11:59:30Z"); // 30 seconds ago
    expect(formatRelativeTime(date)).toBe("just now");
  });

  it('returns "just now" for dates exactly 0 seconds ago', () => {
    const date = new Date("2024-01-15T12:00:00Z");
    expect(formatRelativeTime(date)).toBe("just now");
  });

  it('returns "just now" for dates 59 seconds ago', () => {
    const date = new Date("2024-01-15T11:59:01Z");
    expect(formatRelativeTime(date)).toBe("just now");
  });

  it('returns minutes ago for dates between 1 and 59 minutes ago', () => {
    const date1 = new Date("2024-01-15T11:59:00Z"); // 1 minute ago
    expect(formatRelativeTime(date1)).toBe("1m ago");

    const date30 = new Date("2024-01-15T11:30:00Z"); // 30 minutes ago
    expect(formatRelativeTime(date30)).toBe("30m ago");

    const date59 = new Date("2024-01-15T11:01:00Z"); // 59 minutes ago
    expect(formatRelativeTime(date59)).toBe("59m ago");
  });

  it('returns hours ago for dates between 1 and 23 hours ago', () => {
    const date1 = new Date("2024-01-15T11:00:00Z"); // 1 hour ago
    expect(formatRelativeTime(date1)).toBe("1h ago");

    const date12 = new Date("2024-01-15T00:00:00Z"); // 12 hours ago
    expect(formatRelativeTime(date12)).toBe("12h ago");

    const date23 = new Date("2024-01-14T13:00:00Z"); // 23 hours ago
    expect(formatRelativeTime(date23)).toBe("23h ago");
  });

  it('returns days ago for dates between 1 and 6 days ago', () => {
    const date1 = new Date("2024-01-14T12:00:00Z"); // 1 day ago
    expect(formatRelativeTime(date1)).toBe("1d ago");

    const date3 = new Date("2024-01-12T12:00:00Z"); // 3 days ago
    expect(formatRelativeTime(date3)).toBe("3d ago");

    const date6 = new Date("2024-01-09T12:00:00Z"); // 6 days ago
    expect(formatRelativeTime(date6)).toBe("6d ago");
  });

  it("returns formatted date for dates 7 or more days ago", () => {
    const date7 = new Date("2024-01-08T12:00:00Z"); // 7 days ago
    const result = formatRelativeTime(date7);
    expect(result).toBe("Jan 8");
  });

  it("returns formatted date for dates far in the past", () => {
    const date = new Date("2023-06-15T12:00:00Z");
    const result = formatRelativeTime(date);
    expect(result).toBe("Jun 15");
  });
});

describe("parseTags", () => {
  it("returns an empty array for empty input", () => {
    expect(parseTags("")).toEqual([]);
  });

  it("returns an empty array for whitespace-only input", () => {
    expect(parseTags("   ")).toEqual([]);
  });

  it("parses a single tag", () => {
    expect(parseTags("react")).toEqual(["react"]);
  });

  it("parses comma-separated tags", () => {
    expect(parseTags("react,typescript,nextjs")).toEqual([
      "react",
      "typescript",
      "nextjs",
    ]);
  });

  it("parses space-separated tags", () => {
    expect(parseTags("react typescript nextjs")).toEqual([
      "react",
      "typescript",
      "nextjs",
    ]);
  });

  it("handles #tag format by stripping the hash", () => {
    expect(parseTags("#react #typescript #nextjs")).toEqual([
      "react",
      "typescript",
      "nextjs",
    ]);
  });

  it("handles mixed formats", () => {
    expect(parseTags("#react, typescript nextjs")).toEqual([
      "react",
      "typescript",
      "nextjs",
    ]);
  });

  it("lowercases all tags", () => {
    expect(parseTags("React TypeScript NextJS")).toEqual([
      "react",
      "typescript",
      "nextjs",
    ]);
  });

  it("removes duplicate tags", () => {
    expect(parseTags("react react typescript")).toEqual(["react", "typescript"]);
  });

  it("limits to a maximum of 3 tags", () => {
    expect(parseTags("a b c d e")).toEqual(["a", "b", "c"]);
  });

  it("filters out tags longer than 20 characters", () => {
    const longTag = "a".repeat(21);
    expect(parseTags(`valid ${longTag} another`)).toEqual(["valid", "another"]);
  });

  it("filters out empty tags from multiple delimiters", () => {
    expect(parseTags("react,,typescript")).toEqual(["react", "typescript"]);
  });

  it("handles multiple hashes", () => {
    expect(parseTags("##react")).toEqual(["react"]);
  });

  it("accepts tags exactly 20 characters long", () => {
    const exactTag = "a".repeat(20);
    expect(parseTags(exactTag)).toEqual([exactTag]);
  });
});

describe("truncateText", () => {
  it("returns the original text if it is shorter than the max length", () => {
    expect(truncateText("hello", 10)).toBe("hello");
  });

  it("returns the original text if it equals the max length", () => {
    expect(truncateText("hello", 5)).toBe("hello");
  });

  it("truncates text and appends ellipsis if it exceeds the max length", () => {
    expect(truncateText("hello world", 5)).toBe("hello...");
  });

  it("handles empty string", () => {
    expect(truncateText("", 5)).toBe("");
  });

  it("handles max length of 0", () => {
    expect(truncateText("hello", 0)).toBe("...");
  });

  it("truncates long text correctly", () => {
    const text = "This is a long sentence that needs to be truncated.";
    expect(truncateText(text, 20)).toBe("This is a long sente...");
  });
});

describe("cn", () => {
  it("joins multiple class names with a space", () => {
    expect(cn("foo", "bar", "baz")).toBe("foo bar baz");
  });

  it("filters out falsy values", () => {
    expect(cn("foo", undefined, null, false, "bar")).toBe("foo bar");
  });

  it("returns empty string when all values are falsy", () => {
    expect(cn(undefined, null, false)).toBe("");
  });

  it("handles a single class name", () => {
    expect(cn("foo")).toBe("foo");
  });

  it("handles empty call", () => {
    expect(cn()).toBe("");
  });
});
