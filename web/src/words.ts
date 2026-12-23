// The names of pages, figures and controls. One thing has one name everywhere.
export const SITE_NAME = "Pairwise Accuracy Reader";
export const PAPER = "What Pairwise Accuracy Misses in a Language Model Intervention";
export const HOME = "https://wcook04.github.io/";
export const LIBRARY = "https://wcook04.github.io/library/";
export const REPO = "https://github.com/wcook04/pairwise-accuracy";

export const PAGE = { map: "Overview", explore: "Figures", paper: "Paper", supplement: "Supplement", glossary: "Glossary" } as const;

export const FIGURES = ["prompt", "groups", "heads", "swap", "scale", "bets"] as const;
export type FigureId = (typeof FIGURES)[number];

/** Each figure's name, and the sections of the paper it belongs to. */
export const FIGURE: Record<FigureId, { name: string; section: string }> = {
  prompt: { name: "One prompt", section: "1" },
  groups: { name: "Twenty groups of heads", section: "5" },
  heads: { name: "The eight selected heads", section: "3" },
  swap: { name: "Matched and swapped targets", section: "2, 7" },
  scale: { name: "Multiplying the scores", section: "2, 5" },
  bets: { name: "Bets on food", section: "6, 7" },
};

export const MODEL = { original: "Qwen3-4B", rerun: "Qwen3-4B", new4b: "Qwen3-4B", new17b: "Qwen3-1.7B" } as const;
export const PROMPTS = { original: "48 original prompts", rerun: "48 original prompts, second run", new4b: "96 new prompts", new17b: "96 new prompts" } as const;

/** A change to the model, in words. */
export function armName(arm: string): string {
  if (arm.startsWith("ctrl_")) return `Control group ${Number(arm.slice(-2))}`;
  const single = /^(\d+\.\d+)_([02])x$/.exec(arm);
  if (single) return `Head ${single[1]} ${single[2] === "2" ? "doubled" : "zeroed"}`;
  return ({ unedited: "Unedited", doubled: "Eight heads doubled", zeroed: "Eight heads zeroed", E_2x: "Four earlier heads doubled", L_2x: "Four later heads doubled", "10_E_2x": "Four earlier heads doubled", "01_L_2x": "Four later heads doubled" } as Record<string, string>)[arm] ?? arm;
}
export const TOPIC: Record<string, string> = { food: "Food", movies: "Movies", countries: "Countries", fairy_tales: "Fairy Tales", musicals: "Musicals", animals: "Animals", astronomy: "Astronomy", elements: "Elements", instruments: "Instruments", landmarks: "Landmarks", sports: "Sports" };
export const topicName = (id: string): string => TOPIC[id] ?? id;
