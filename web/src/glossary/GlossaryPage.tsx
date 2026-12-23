export function GlossaryPage({ term }: { term?: string }) { return <p className="app-state">{term ?? "Glossary"}</p>; }
