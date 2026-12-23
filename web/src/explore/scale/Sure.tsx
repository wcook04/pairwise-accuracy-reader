// Three measures over every prompt, along the inverse temperature: the number that all sixteen scores are multiplied by.
import { AxisX, AxisY, Fig, fmt, linear, ticks, useSize, type Explanation } from "../../chart";
import { hitsOf, marginOf, rowsOf, type Run } from "../../study/score";
import { curvesOf } from "./calc";

interface Line { name: string; at: [number, number][]; tone: "before" | "after"; dash?: boolean; low?: [number, number] }
function Plot({ lines, title, a, y1 }: { lines: Line[]; title: string; a: number; y1: number }) {
  const [box, { w, h }] = useSize();
  const l = 34, r = w - 12, t = 30, b = h - 44, x = linear([0, 3], [l, r]), y = linear([0, y1], [b, t]);
  return (
    <div ref={box} className="sure__plot">
      {w > 0 && <svg width={w} height={h} role="img" aria-label={`${title}. ${lines.map((s) => s.name).join(", ")}`}>
        <AxisY scale={y} ticks={ticks([0, y1], 4)} title={title} x={l} x1={r} y0={t} format={(v) => fmt(v, 0)} />
        <AxisX scale={x} ticks={[0, 1, 2, 3]} title="Inverse temperature" y={b} x0={l} x1={r} />
        <line className="sure__now" x1={x(a)} x2={x(a)} y1={t} y2={b} />
        {lines.map((s) => <g key={s.name} data-tone-line={s.tone}>
          <path d={s.at.map(([u, v], i) => `${i ? "L" : "M"}${x(u)} ${y(v)}`).join("")} strokeDasharray={s.dash ? "5 4" : undefined} />
          {s.low && <circle cx={x(s.low[0])} cy={y(s.low[1])} r={5} />}
        </g>)}
      </svg>}
    </div>
  );
}

const NAMES = { unedited: "outputs of the eight heads unchanged", doubled: "outputs multiplied by 2" } as const;
export function Sure({ run, a }: { run: Run; a: number }) {
  const arms = (["unedited", "doubled"] as const).map((arm) => { const rows = rowsOf(run, arm); return { arm, tone: arm === "unedited" ? "before" as const : "after" as const, D: marginOf(rows), hits: hitsOf(rows), c: curvesOf(rows) }; });
  const n = run.prompts.length, [u, d] = arms;
  const explain: Explanation = {
    shows: <>What happens to three measures when the scores of all {n} prompts are multiplied by the same number, the inverse temperature. This is arithmetic on the measured scores.</>,
    read: <>The grey line is the unedited model, and the other solid line is the model with the eight selected heads doubled. The amber line marks the number set with the slider above. In the third chart, dashed lines show the log loss when the two targets of each pair are swapped at random, and a dot marks the lowest log loss with the correct targets.</>,
    example: <>For the unedited model the log loss is lowest at an inverse temperature of {fmt(u.c.fit)}, where it is {fmt(u.c.low)} nats. With the heads doubled it is lowest at {fmt(d.c.fit)}, where it is {fmt(d.c.low)} nats.</>,
    care: <>The lowest points here use every topic at once. For its comparison of groups, the study fits the inverse temperature without the topic on which it is then used.</>,
  };
  return (
    <Fig className="sure" title={`Average pairwise margin, top‑1 hits and log loss on all ${n} prompts, by inverse temperature`} explain={explain}
      sub={<>The number that the log probabilities are multiplied by is called the <b>inverse temperature</b>. A <b>top‑1 hit</b> is a prompt on which the model’s answer is correct. <b>Log loss</b> is the average of minus the log probability of the correct answer. It is low when the model gives correct answers high probabilities. <b>Temperature scaling</b> picks the inverse temperature with the lowest log loss, separately for each version of the model. The study does this before it compares their pairwise margins.</>}>
      <p className="sure__keys">{arms.map((s) => <span key={s.arm} className="sure__key" data-tone-line={s.tone}>{NAMES[s.arm]}: {s.hits} top‑1 hits, lowest log loss at {fmt(s.c.fit)}</span>)}</p>
      <div className="sure__three">
        <Plot a={a} y1={Math.ceil((3 * Math.max(u.D, d.D)) / 5) * 5} title="Average pairwise margin, D (nats)" lines={arms.map((s) => ({ name: NAMES[s.arm], tone: s.tone, at: [[0, 0], [3, 3 * s.D]] }))} />
        <Plot a={a} y1={n} title={`Top‑1 hits, of ${n} prompts`} lines={arms.map((s) => ({ name: NAMES[s.arm], tone: s.tone, at: [[0.02, s.hits], [3, s.hits]] }))} />
        <Plot a={a} y1={Math.ceil(Math.max(...arms.flatMap((s) => s.c.random.map((q) => q[1]))) / 2) * 2} title="Log loss (nats). Dashed: targets swapped at random" lines={arms.flatMap((s) => [{ name: `${NAMES[s.arm]}, correct targets`, tone: s.tone, at: s.c.matched, low: [s.c.fit, s.c.low] as [number, number] }, { name: `${NAMES[s.arm]}, targets swapped at random`, tone: s.tone, dash: true, at: s.c.random }])} />
      </div>
    </Fig>
  );
}
