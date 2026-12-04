export function reword(statement: string): string;
export function negativeControl(options?: { seed?: number; runs?: number }): Promise<{ seed: number; runs_per_app: number; documents: number; reworded_documents: number; packs: number; cards: number; possible_violations: number; unsupported_possible_violations: number; forbidden_words: number; reworded_possible_violations: number }>;
