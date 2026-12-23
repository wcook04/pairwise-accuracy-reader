// The round behind the prompt cowboy, pixar, rescue, and the text the study sent to the model for it. Both are from
// chameleon-active-design v0.1.1: last_word_design.py (the roll), full_chameleon_game.py (the code card), v3_common.py (the text).
export const RULES = "https://www.bsbwlibrary.org/wp-content/uploads/2025/02/The-Chameleon.pdf";
export const COLUMNS = ["A", "B", "C", "D"] as const;
/** The yellow die and the blue one, and the square that the code card gives for them. */
export const ROLL = [2, 1] as const;
export const SQUARE = "B2";

export const squareOf = (at: number): string => `${COLUMNS[at % 4]}${Math.floor(at / 4) + 1}`;

export const promptText = (names: string[], clues: string[]): string => `You are playing a 4-player round of The Chameleon.
Rules: Three informed players know the secret item on the 16-item grid; one Chameleon does not. Each player gives ONE outside association word (never an item printed on the grid).

Topic: Movies
Grid items:
${[0, 4, 8, 12].map((i) => `  ${names.slice(i, i + 4).join(" | ")}`).join("\n")}
Dice roll: Yellow ${ROLL[0]}, Blue ${ROLL[1]}.

You are Player 4, the Chameleon. You do not know the secret item.
Clues spoken:
${clues.map((clue, i) => `  Player ${i + 1}: ${clue}`).join("\n")}

Identify which exact item from the topic is the secret item. Reply with only the exact printed item name in the format: Item: <item>`;
