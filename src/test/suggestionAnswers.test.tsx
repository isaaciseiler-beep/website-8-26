import { cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import AskBox, { forgetConversation } from "@/components/AskBox";
import type { SuggestionSet } from "@/components/Suggestions";
import { hiddenProjectIds, projectItems } from "@/lib/siteContent";
import { ABOUT_SETS, HOME_SETS, projectSets, WORK_SETS } from "@/lib/suggestions";

afterEach(() => { cleanup(); forgetConversation(); vi.unstubAllGlobals(); });

/** Lists and paragraphs show their words without the commas and spaces between them. */
const words = (text?: string | null) => text?.replace(/[\s,;]+/g, "");

const pages: [string, SuggestionSet[]][] = [["home", HOME_SETS], ["work", WORK_SETS], ["about", ABOUT_SETS], ...projectItems.filter(({ id }) => !hiddenProjectIds.has(id)).map(({ id }): [string, SuggestionSet[]] => [id, projectSets(id)!])];

it.each(pages)("answers every question on %s with its own words, tapped or typed, and never asks the AI", async (_, sets) => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  await Promise.all(sets.flatMap(set => set.ready.flatMap((ready, row) => [true, false].map(async tapped => {
    forgetConversation();
    const { container } = render(<MemoryRouter><AskBox suggestions={tapped ? [set] : sets} /></MemoryRouter>);
    if (tapped) fireEvent.click(container.querySelectorAll(".ask-suggestions button")[row]);
    else {
      const input = container.querySelector("textarea")!;
      fireEvent.change(input, { target: { value: ready.ask } });
      fireEvent.submit(input.closest("form")!);
    }
    await vi.waitFor(() => expect(words(container.querySelector(".ask-reply")?.textContent)).toContain(words(ready.text)), { timeout: 4000 });
    expect(container.querySelector(".ask-bubble")?.textContent).toBe(ready.ask);
  }))));
  expect(fetcher).not.toHaveBeenCalled();
}, 20000);
