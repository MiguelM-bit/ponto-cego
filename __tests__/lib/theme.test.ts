import {
  getSystemTheme,
  getSavedTheme,
  getInitialTheme,
  applyTheme,
  getThemeFromDOM,
} from "@/lib/theme";

const THEME_STORAGE_KEY = "give-me-aideia-theme";

function mockMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: jest.fn((query: string) => ({
      matches: prefersDark
        ? query === "(prefers-color-scheme: dark)"
        : query !== "(prefers-color-scheme: dark)",
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
}

describe("getSystemTheme", () => {
  it('returns "dark" when prefers-color-scheme: dark', () => {
    mockMatchMedia(true);
    expect(getSystemTheme()).toBe("dark");
  });

  it('returns "light" when prefers-color-scheme: light', () => {
    mockMatchMedia(false);
    expect(getSystemTheme()).toBe("light");
  });
});

describe("getSavedTheme", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns "dark" from localStorage', () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(getSavedTheme()).toBe("dark");
  });

  it('returns "light" from localStorage', () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(getSavedTheme()).toBe("light");
  });

  it("returns null when localStorage is empty", () => {
    expect(getSavedTheme()).toBeNull();
  });

  it("returns null for an invalid stored value", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "blue");
    expect(getSavedTheme()).toBeNull();
  });
});

describe("getInitialTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    mockMatchMedia(true); // default: prefer dark
  });

  it("returns saved theme when it is set", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(getInitialTheme()).toBe("light");
  });

  it("falls back to system theme when nothing is saved", () => {
    // matchMedia is set to prefer dark above
    expect(getInitialTheme()).toBe("dark");
  });

  it("falls back to light system theme when nothing is saved and system is light", () => {
    mockMatchMedia(false);
    expect(getInitialTheme()).toBe("light");
  });
});

describe("applyTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it('adds "dark" class to html when theme is dark', () => {
    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it('removes "dark" class from html when theme is light', () => {
    document.documentElement.classList.add("dark");
    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("persists dark theme to localStorage", () => {
    applyTheme("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("persists light theme to localStorage", () => {
    applyTheme("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});

describe("getThemeFromDOM", () => {
  it('returns "dark" when html has the "dark" class', () => {
    document.documentElement.classList.add("dark");
    expect(getThemeFromDOM()).toBe("dark");
    document.documentElement.classList.remove("dark");
  });

  it('returns "light" when html does not have the "dark" class', () => {
    document.documentElement.classList.remove("dark");
    expect(getThemeFromDOM()).toBe("light");
  });
});

