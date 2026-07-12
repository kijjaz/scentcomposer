import { useState } from 'react';

interface HelpTooltipProps {
  term: 'activeOil' | 'solvent' | 'concept' | 'binding' | 'strength' | 'limit' | 'ratioLimit' | 'target' | 'amountExpr' | 'relationship';
}

const DEFINITIONS = {
  activeOil: {
    title: 'Active Scent Oil',
    body: 'The pure, undiluted aromatic fraction of a material. For example, in "Oakmoss 10% in DPG", only 10% of the weight counts as the active scent oil for safety checks.'
  },
  solvent: {
    title: 'Solvent Carrier',
    body: 'The odorless diluent (usually DPG, IPM, or Ethanol) used to dilute raw materials. ScentComposer tracks these carriers automatically so you know your formula\'s exact solvent totals.'
  },
  concept: {
    title: 'Abstract Concept',
    body: 'A creative placeholder (like "WarmWoody") used to structure a formulation before picking a concrete raw material. It acts as a structural "skeleton" element.'
  },
  binding: {
    title: 'Concept Binding',
    body: 'Mapping an abstract Concept to a specific physical Raw Material or a proportional blend of materials. Enables swapping notes instantly without changing block math.'
  },
  strength: {
    title: 'Strength Modifier',
    body: 'Scaling the strength of a bound material using "@ percent" notation (e.g. "@ 50%"). A 50% strength means twice as much material is required, automatically updating compounding weights.'
  },
  limit: {
    title: 'Safety Limit',
    body: 'Regulatory or custom limits (e.g. IFRA Category 4 limits) assessed against the accumulated active scent oil of that material rather than physical dilution weights.'
  },
  ratioLimit: {
    title: 'Ratio Limit',
    body: 'A restriction on the mathematical ratio between two materials (e.g. ensuring Citral stays below a specific ratio relative to Limonene to reduce skin sensitization).'
  },
  target: {
    title: 'Target Weight',
    body: 'The physical size of the batch (e.g. 10g) you intend to weigh on a scale. ScentComposer scales all relative formula parts to sum exactly to this weight.'
  },
  amountExpr: {
    title: 'Amount Expression',
    body: 'Can be a raw parts number (e.g. 50), a fixed percentage (10%), a mathematical relation (Bergamot * 0.3), or stochastic ranges (random(10, 20)).'
  },
  relationship: {
    title: 'Olfactory Relationship',
    body: 'A connection defining how two raw materials interact in a formula (e.g. Blender, Synergy, Fixative). Helps you map out and visualize the architecture of your scent.'
  }
};

export function HelpTooltip({ term }: HelpTooltipProps) {
  const [visible, setVisible] = useState(false);
  const def = DEFINITIONS[term];

  if (!def) return null;

  return (
    <span 
      style={{ 
        position: 'relative', 
        display: 'inline-flex', 
        alignItems: 'center', 
        marginLeft: '4px',
        verticalAlign: 'middle',
        cursor: 'help'
      }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onClick={() => setVisible(!visible)}
    >
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '13px',
        height: '13px',
        borderRadius: '50%',
        background: 'rgba(212, 175, 55, 0.15)',
        border: '1px solid var(--border-gold)',
        color: 'var(--gold-primary)',
        fontSize: '0.62rem',
        fontWeight: 'bold',
        textAlign: 'center',
        userSelect: 'none'
      }}>
        ?
      </span>
      {visible && (
        <div style={{
          position: 'absolute',
          bottom: '120%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '220px',
          background: 'var(--bg-dropdown, #141416)',
          border: '1px solid var(--border-gold, #d4af37)',
          borderRadius: '4px',
          padding: '10px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.8), var(--gold-glow-subtle)',
          zIndex: 1000,
          color: '#e2e2e4',
          lineHeight: '1.4',
          textAlign: 'left'
        }}>
          <div style={{ 
            fontSize: '0.72rem', 
            fontWeight: 700, 
            color: 'var(--gold-primary)', 
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            {def.title}
          </div>
          <div style={{ fontSize: '0.68rem', color: '#b5b5be' }}>
            {def.body}
          </div>
        </div>
      )}
    </span>
  );
}
