// The round behind the prompt cowboy, pixar, rescue, and the text the study sent to the model for it. Both are from
// chameleon-active-design v0.1.1: last_word_design.py (the roll), full_chameleon_game.py (the code card), v3_common.py (the text).
export const RULES = "https://www.bsbwlibrary.org/wp-content/uploads/2025/02/The-Chameleon.pdf";
export const COLUMNS = ["A", "B", "C", "D"] as const;
/** The yellow die and the blue one, and the square that the code card gives for them. */
export const ROLL = [2, 1] as const;
/** The bets: each food with its tickets of the hundred and its payment for a correct guess. */
export const FOODS = [["Pizza", 54, 4], ["Cake", 18, 7], ["Fish", 2, 4]] as const;
/** What a guess earns on average: its share of the tickets times its prize, plus the rest times the payment for a wrong guess. */
export const earns = (tickets: number, prize: number, wrong: number) => (tickets * prize + (100 - tickets) * wrong) / 100;
export const SQUARE = "B2";
/** The code card: eight rows for the blue die, six columns for the yellow one, and in each place a square of the card of words. */
export const CODES = [
  ["D4", "B2", "C2", "A3", "C1", "B3"], ["A2", "A4", "D3", "A1", "C3", "D1"], ["C3", "D3", "A2", "B1", "A3", "C4"], ["B3", "D2", "B1", "D4", "A4", "A1"],
  ["D2", "A2", "C2", "A3", "B3", "B1"], ["A1", "B4", "A4", "B2", "C3", "C2"], ["D3", "B4", "C1", "D4", "C1", "C4"], ["B4", "C4", "B2", "D2", "D1", "D1"],
] as const;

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
