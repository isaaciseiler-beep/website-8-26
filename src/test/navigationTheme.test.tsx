import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sitemapItems } from "@/components/Sidebar";
import { ThemeProvider, useTheme } from "@/components/ThemeProvider";

const ThemeValue = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return <><span>{`${theme}:${resolvedTheme}`}</span><button onClick={() => setTheme("light")}>Light</button></>;
};

describe("navigation and theme defaults", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        clear: () => values.clear(),
        getItem: (key: string) => values.get(key) ?? null,
        removeItem: (key: string) => values.delete(key),
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark", "light", "skull");
    delete document.documentElement.dataset.themePreference;
  });

  it("keeps About linked directly and migrates the retired theme", () => {
    expect(sitemapItems.find(item => item.id === "about")).toMatchObject({ href: "/about" });
    window.localStorage.setItem("theme", "skull");
    render(<ThemeProvider><ThemeValue /></ThemeProvider>);
    expect(screen.getByText("dark:dark")).toBeInTheDocument();
    expect(document.documentElement).not.toHaveClass("skull");
  });

  it("lists Photos last, with no Music or Photo Map page", () => {
    const photosIndex = sitemapItems.findIndex((item) => item.id === "photos");
    const photos = sitemapItems[photosIndex];

    expect(photos).toMatchObject({ label: "Photos", href: "/photos" });
    expect(photos.children).toBeUndefined();
    expect(sitemapItems.slice(photosIndex + 1).map(item => item.href)).toEqual(["/site.md", "/agents"]);
    expect(sitemapItems.some(item => item.href === "/photos/music")).toBe(false);
    expect(sitemapItems.some(item => item.href === "/photos/map")).toBe(false);
  });

  it("starts dark, even for visitors saved by the old light default, and remembers a chosen light", async () => {
    window.localStorage.setItem("theme", "light");
    const firstRender = render(<ThemeProvider><ThemeValue /></ThemeProvider>);
    expect(screen.getByText("dark:dark")).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(window.localStorage.getItem("appearance")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect(window.localStorage.getItem("appearance")).toBe("light");
    firstRender.unmount();

    render(<ThemeProvider><ThemeValue /></ThemeProvider>);
    expect(screen.getByText("light:light")).toBeInTheDocument();
  });
});
