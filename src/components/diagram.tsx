export interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string[];
  tone?: 'navy' | 'teal' | 'emerald' | 'slate' | 'amber' | 'violet' | 'rose';
}
export type EdgeSpec = [from: string, to: string, label?: string, dashed?: boolean];

const TONES = {
  navy: { fill: '#eef2f8', stroke: '#24406b', text: '#142542' },
  teal: { fill: '#f0fdfa', stroke: '#0d9488', text: '#115e59' },
  emerald: { fill: '#ecfdf5', stroke: '#059669', text: '#065f46' },
  slate: { fill: '#f8fafc', stroke: '#94a3b8', text: '#334155' },
  amber: { fill: '#fffbeb', stroke: '#d97706', text: '#92400e' },
  violet: { fill: '#f5f3ff', stroke: '#7c3aed', text: '#5b21b6' },
  rose: { fill: '#fff1f2', stroke: '#e11d48', text: '#9f1239' },
};

function anchor(a: Box, b: Box) {
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = bc.x - ac.x;
  const dy = bc.y - ac.y;
  // Exit from the side facing the other box.
  if (Math.abs(dx) * a.h > Math.abs(dy) * a.w) {
    return { x1: dx > 0 ? a.x + a.w : a.x, y1: ac.y, x2: dx > 0 ? b.x : b.x + b.w, y2: bc.y };
  }
  return { x1: ac.x, y1: dy > 0 ? a.y + a.h : a.y, x2: bc.x, y2: dy > 0 ? b.y : b.y + b.h };
}

/** Simple, accessible box-and-arrow SVG diagram. */
export function Diagram({ boxes, edges, width, height, title }: { boxes: Box[]; edges: EdgeSpec[]; width: number; height: number; title: string }) {
  const map = new Map(boxes.map((b) => [b.id, b]));
  const id = title.replace(/\W+/g, '-').toLowerCase();
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={title}>
      <defs>
        <marker id={`arrow-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
        </marker>
      </defs>
      {edges.map(([f, t, label, dashed], i) => {
        const a = map.get(f);
        const b = map.get(t);
        if (!a || !b) return null;
        const { x1, y1, x2, y2 } = anchor(a, b);
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth={1.6} strokeDasharray={dashed ? '5 4' : undefined} markerEnd={`url(#arrow-${id})`} />
            {label && (
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} textAnchor="middle" fontSize="10" fill="#475569" fontFamily="Inter, system-ui" paintOrder="stroke" stroke="#f8f7f3" strokeWidth={4}>
                {label}
              </text>
            )}
          </g>
        );
      })}
      {boxes.map((b) => {
        const t = TONES[b.tone ?? 'navy'];
        return (
          <g key={b.id}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} fill={t.fill} stroke={t.stroke} strokeWidth={1.6} />
            <text x={b.x + b.w / 2} y={b.y + (b.sub?.length ? 20 : b.h / 2 + 4)} textAnchor="middle" fontSize="12" fontWeight={700} fill={t.text} fontFamily="Inter, system-ui">
              {b.label}
            </text>
            {b.sub?.map((s, i) => (
              <text key={i} x={b.x + b.w / 2} y={b.y + 36 + i * 13} textAnchor="middle" fontSize="10" fill="#475569" fontFamily="Inter, system-ui">
                {s}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
