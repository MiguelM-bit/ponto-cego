import { renderHook, act } from "@testing-library/react";
import { useTheme } from "@/hooks/useTheme";

// Mock the theme lib to control behavior
jest.mock("../../lib/theme", () => ({
  applyTheme: jest.fn(),
  getInitialTheme: jest.fn(() => "dark"),
  getThemeFromDOM: jest.fn(() => "dark"),
}));

import { applyTheme, getInitialTheme, getThemeFromDOM } from "@/lib/theme";

const mockApplyTheme = applyTheme as jest.MockedFunction<typeof applyTheme>;
const mockGetInitialTheme = getInitialTheme as jest.MockedFunction<typeof getInitialTheme>;
const mockGetThemeFromDOM = getThemeFromDOM as jest.MockedFunction<typeof getThemeFromDOM>;

describe("useTheme", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetThemeFromDOM.mockReturnValue("dark");
    mockGetInitialTheme.mockReturnValue("dark");
    document.documentElement.classList.remove("dark");
  });

  it('initializes with "dark" theme by default (from DOM mock)', () => {
    const { result } = renderHook(() => useTheme());
    // After mount the theme comes from getThemeFromDOM
    expect(result.current.theme).toBe("dark");
  });

  it("sets mounted to true after mount", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.mounted).toBe(true);
  });

  it('toggleTheme changes theme from "dark" to "light"', () => {
    mockGetThemeFromDOM.mockReturnValue("dark");
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe("light");
    expect(mockApplyTheme).toHaveBeenCalledWith("light");
  });

  it('toggleTheme changes theme from "light" to "dark"', () => {
    mockGetThemeFromDOM.mockReturnValue("light");
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe("dark");
    expect(mockApplyTheme).toHaveBeenCalledWith("dark");
  });

  it('setTheme sets the theme to "light"', () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setTheme("light");
    });

    expect(result.current.theme).toBe("light");
    expect(mockApplyTheme).toHaveBeenCalledWith("light");
  });

  it('setTheme sets the theme to "dark"', () => {
    mockGetThemeFromDOM.mockReturnValue("light");
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setTheme("dark");
    });

    expect(result.current.theme).toBe("dark");
    expect(mockApplyTheme).toHaveBeenCalledWith("dark");
  });

  it("returns the correct shape", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current).toHaveProperty("theme");
    expect(result.current).toHaveProperty("toggleTheme");
    expect(result.current).toHaveProperty("setTheme");
    expect(result.current).toHaveProperty("mounted");
    expect(typeof result.current.toggleTheme).toBe("function");
    expect(typeof result.current.setTheme).toBe("function");
  });

  it("uses light theme from DOM when getThemeFromDOM returns light", () => {
    mockGetThemeFromDOM.mockReturnValue("light");
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");
  });
});
