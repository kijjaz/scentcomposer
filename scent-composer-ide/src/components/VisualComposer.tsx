import { useState, useMemo, useEffect } from 'react';
import type { ScentBlock, IngredientLine, RawMaterial, ScentBind, ScentLimit } from '../types';
import { HelpTooltip } from './HelpTooltip';

interface VisualComposerProps {
  blocks: ScentBlock[];
  activeBlockId: string | null;
  rawMaterials: RawMaterial[];
  concepts: { name: string; id: string }[];
  resolvedParts: { [blockId: string]: { [lineId: string]: number } };
  
  onUpdateBlock: (id: string, updates: Partial<ScentBlock>) => void;
  onUpdateLine: (blockId: string, lineId: string, updates: Partial<IngredientLine>) => void;
  onDeleteLine: (blockId: string, lineId: string) => void;
  onAddLine: (blockId: string) => void;
  onReorderLines: (blockId: string, startIndex: number, endIndex: number) => void;
  
  // Concept Bindings handlers
  onAddBind: (blockId: string, conceptName: string, targetName: string, strength?: string) => void;
  onUpdateBind: (blockId: string, id: string, updates: Partial<ScentBind>) => void;
  onDeleteBind: (blockId: string, id: string) => void;
}

interface BlendComponent {
  name: string;
  parts: string;
}

const parseTargetBlend = (targetName: string): BlendComponent[] => {
  if (!targetName) return [{ name: '', parts: '' }];
  const parts = targetName.split(',').map(s => {
    const colonIdx = s.lastIndexOf(':');
    if (colonIdx === -1) {
      return { name: s.trim(), parts: '' };
    }
    return {
      name: s.substring(0, colonIdx).trim(),
      parts: s.substring(colonIdx + 1).trim()
    };
  });
  return parts;
};

const formatTargetBlend = (components: BlendComponent[]): string => {
  return components
    .map(c => {
      const trimmedName = c.name.trim();
      const trimmedParts = c.parts.trim();
      if (!trimmedParts) return trimmedName;
      return `${trimmedName} : ${trimmedParts}`;
    })
    .join(', ');
};

export function VisualComposer({
  blocks,
  activeBlockId,
  rawMaterials,
  concepts,
  resolvedParts,
  onUpdateBlock,
  onUpdateLine,
  onDeleteLine,
  onAddLine,
  onReorderLines,
  onAddBind,
  onUpdateBind,
  onDeleteBind
}: VisualComposerProps) {
  const activeBlock = useMemo(() => blocks.find(b => b.id === activeBlockId) || null, [blocks, activeBlockId]);

  const [localBlockName, setLocalBlockName] = useState('');
  const [localTargetWeight, setLocalTargetWeight] = useState('');
  const [localDocstring, setLocalDocstring] = useState('');
  const [editingLines, setEditingLines] = useState<{ [lineId: string]: { name: string; amountExpr: string } }>({});
  const [editingBinds, setEditingBinds] = useState<{ [bindId: string]: { targetName: string; strength: string } }>({});
  const [showSaved, setShowSaved] = useState(false);

  const triggerSaved = () => {
    setShowSaved(true);
    const timer = setTimeout(() => setShowSaved(false), 1200);
    return () => clearTimeout(timer);
  };

  useEffect(() => {
    if (activeBlock) {
      setLocalBlockName(activeBlock.name);
      setLocalTargetWeight(String(activeBlock.targetWeight || ''));
      setLocalDocstring(activeBlock.docstring || '');

      const initialLines: { [lineId: string]: { name: string; amountExpr: string } } = {};
      activeBlock.lines.forEach(l => {
        initialLines[l.id] = { name: l.name, amountExpr: l.amountExpr };
      });
      setEditingLines(initialLines);

      const initialBinds: { [bindId: string]: { targetName: string; strength: string } } = {};
      (activeBlock.binds || []).forEach(b => {
        initialBinds[b.id] = { targetName: b.targetName, strength: b.strength || '' };
      });
      setEditingBinds(initialBinds);
    } else {
      setLocalBlockName('');
      setLocalTargetWeight('');
      setLocalDocstring('');
      setEditingLines({});
      setEditingBinds({});
    }
  }, [activeBlock?.id, activeBlock?.lines?.length, activeBlock?.binds?.length]);

  // UI state for adding new binding
  const [bindConcept, setBindConcept] = useState('');
  const [bindTarget, setBindTarget] = useState('');
  const [bindStrength, setBindStrength] = useState('');
  const [isBindsCollapsed, setIsBindsCollapsed] = useState(false);

  // UI state for adding new safety limit
  const [isLimitsCollapsed, setIsLimitsCollapsed] = useState(false);
  const [limitType, setLimitType] = useState<'single' | 'ratio'>('single');
  const [limitMaterialA, setLimitMaterialA] = useState('');
  const [limitMaterialB, setLimitMaterialB] = useState('');
  const [limitOperator, setLimitOperator] = useState<'<=' | '>=' | '=='>('<=');
  const [limitValue, setLimitValue] = useState('');

  // UI state for olfactory relationships
  const [isRelationsCollapsed, setIsRelationsCollapsed] = useState(false);
  const [relationSource, setRelationSource] = useState('');
  const [relationTarget, setRelationTarget] = useState('');
  const [relationType, setRelationType] = useState<string>('Heart');
  const [relationDescription, setRelationDescription] = useState('');

  const RELATION_TYPES = [
    'Heart', 'Modifier', 'Diffuser', 'Blender', 'Bridge', 'Fixative',
    'Pivot Note', 'Juxtaposition / Contrast', 'Parent-Child / Hierarchical',
    'Synergy / Enhancement', 'Suppression / Masking', 'Custom'
  ];

  const handleCreateRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBlock || !relationSource || !relationTarget) return;

    const newRelation = {
      id: `rel_${Date.now()}`,
      sourceName: relationSource,
      targetName: relationTarget,
      type: relationType as any,
      description: relationDescription.trim() || undefined
    };

    onUpdateBlock(activeBlock.id, {
      relationships: [...(activeBlock.relationships || []), newRelation]
    });

    setRelationSource('');
    setRelationTarget('');
    setRelationDescription('');
    triggerSaved();
  };

  const handleDeleteRelation = (relationId: string) => {
    if (!activeBlock) return;
    onUpdateBlock(activeBlock.id, {
      relationships: (activeBlock.relationships || []).filter(rel => rel.id !== relationId)
    });
    triggerSaved();
  };

  const handleCreateLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBlock) return;
    const materialName = limitType === 'ratio'
      ? `${limitMaterialA.trim()}:${limitMaterialB.trim()}`
      : limitMaterialA.trim();

    if (!materialName) return;

    const newLimit: ScentLimit = {
      id: `lim_${Date.now()}`,
      materialName,
      operator: limitOperator,
      value: limitValue.trim()
    };

    onUpdateBlock(activeBlock.id, {
      limits: [...(activeBlock.limits || []), newLimit]
    });

    setLimitMaterialA('');
    setLimitMaterialB('');
    setLimitValue('');
  };

  const handleDeleteLimit = (limitId: string) => {
    if (!activeBlock) return;
    onUpdateBlock(activeBlock.id, {
      limits: (activeBlock.limits || []).filter(lim => lim.id !== limitId)
    });
  };

  // Extract all unique suppliers in the library
  const allSuppliers = useMemo(() => {
    const set = new Set<string>();
    rawMaterials.forEach(rm => {
      if (rm.supplier) set.add(rm.supplier);
    });
    return Array.from(set).sort();
  }, [rawMaterials]);

  // Find suppliers available for a specific material name
  const getSuppliersForMaterial = (name: string) => {
    const lowerName = name.toLowerCase().trim();
    const matches = rawMaterials.filter(rm => rm.name.toLowerCase().trim() === lowerName);
    const suppliers = matches.map(rm => rm.supplier).filter(Boolean) as string[];
    return Array.from(new Set(suppliers));
  };

  // Get autocomplete choices for target binding (all RMs and other Bases)
  const bindingTargets = useMemo(() => {
    const rmNames = rawMaterials.map(rm => rm.name);
    const baseNames = blocks.map(b => b.name);
    return Array.from(new Set([...baseNames, ...rmNames])).sort();
  }, [rawMaterials, blocks]);

  const handleMoveLine = (blockId: string, index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex >= 0 && newIndex < (activeBlock?.lines.length || 0)) {
      onReorderLines(blockId, index, newIndex);
    }
  };

  const handleCreateBind = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBlockId || !bindConcept || !bindTarget) return;
    onAddBind(activeBlockId, bindConcept, bindTarget, bindStrength || undefined);
    setBindConcept('');
    setBindTarget('');
    setBindStrength('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {activeBlock ? (
        <div className="glass-panel panel-column gold-border" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <div className="panel-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
              <input
                type="text"
                value={localBlockName}
                onChange={(e) => setLocalBlockName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                onBlur={() => {
                  const val = localBlockName.trim();
                  if (val && val !== activeBlock.name) {
                    onUpdateBlock(activeBlock.id, { name: val });
                    triggerSaved();
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Block Name"
                style={{ fontSize: '1.1rem', fontWeight: 600, width: '240px', borderBottom: '1px solid var(--border-gold)' }}
              />
              {showSaved && (
                <span style={{ fontSize: '0.72rem', color: '#00cc66', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
                  ✓ Saved
                </span>
              )}
              <span style={{
                fontSize: '0.65rem',
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: '3px',
                background: activeBlock.type === 'formula' ? 'var(--gold-primary)' : 'rgba(255, 255, 255, 0.08)',
                color: activeBlock.type === 'formula' ? 'var(--text-inverse)' : 'var(--text-muted)',
                textTransform: 'uppercase'
              }}>
                {activeBlock.type}
              </span>
              {activeBlock.type === 'formula' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Target Batch:
                    <HelpTooltip term="target" />
                  </span>
                  <input
                    type="text"
                    value={localTargetWeight}
                    onChange={(e) => setLocalTargetWeight(e.target.value)}
                    onBlur={() => {
                      const val = parseFloat(localTargetWeight) || 0;
                      if (val !== activeBlock.targetWeight) {
                        onUpdateBlock(activeBlock.id, { targetWeight: val });
                        triggerSaved();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                    style={{ width: '70px', padding: '4px 8px' }}
                  />
                  <span style={{ color: 'var(--text-muted)' }}>g</span>
                </div>
              )}
            </div>
            <button onClick={() => onAddLine(activeBlock.id)}>
              + Add Line
            </button>
          </div>

          {/* Docstrings Description Editor */}
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(0, 0, 0, 0.15)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase' }}>
              Olfactory Description & Notes (JSDoc Comments)
            </div>
            <textarea
              value={localDocstring}
              onChange={(e) => setLocalDocstring(e.target.value)}
              onBlur={() => {
                if (localDocstring !== (activeBlock.docstring || '')) {
                  onUpdateBlock(activeBlock.id, { docstring: localDocstring });
                }
              }}
              placeholder="e.g.&#10;@vibe Powdery, deep velvet red rose note&#10;@category Floral Note"
              style={{ width: '100%', height: '55px', fontSize: '0.8rem', lineHeight: '1.4', fontFamily: 'var(--font-mono)', resize: 'vertical' }}
            />
          </div>

          {/* Raw Materials Table */}
          <div className="panel-content" style={{ padding: '0', width: '100%', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {activeBlock.lines.length === 0 ? (
              <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                This block is empty. Add raw materials from the left directory or click "+ Add Line" above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                {/* Table Header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '40px 60px 3.2fr 0.9fr 1.2fr 80px 40px',
                  padding: '4px 8px',
                  borderBottom: '1px solid var(--border-subtle)',
                  background: 'rgba(0, 0, 0, 0.2)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  <div></div>
                  <div>Type</div>
                  <div>Raw Material</div>
                  <div>Amount Expression</div>
                  <div>Supplier Selection</div>
                  <div style={{ textAlign: 'right' }}>Resolved Parts</div>
                  <div></div>
                </div>

                {/* Table Body */}
                <div style={{ flex: 1, overflowY: 'auto' }}>
                  {activeBlock.lines.map((line, index) => {
                  const blockResolved = resolvedParts[activeBlock.id] || {};
                  const lineParts = blockResolved[line.id] !== undefined ? blockResolved[line.id] : null;
                  const availableSuppliers = getSuppliersForMaterial(line.name);

                  return (
                    <div
                      key={line.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '40px 60px 3.2fr 0.9fr 1.2fr 80px 40px',
                        alignItems: 'center',
                        padding: '3px 8px',
                        borderBottom: '1px solid var(--border-subtle)',
                        background: index % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.01)',
                        fontSize: '0.8rem'
                      }}
                    >
                      {/* Move Buttons */}
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          disabled={index === 0}
                          onClick={() => handleMoveLine(activeBlock.id, index, 'up')}
                          style={{ padding: '2px', border: 'none', background: 'transparent' }}
                        >
                          ▲
                        </button>
                        <button
                          disabled={index === activeBlock.lines.length - 1}
                          onClick={() => handleMoveLine(activeBlock.id, index, 'down')}
                          style={{ padding: '2px', border: 'none', background: 'transparent' }}
                        >
                          ▼
                        </button>
                      </div>

                      {/* Type badge */}
                      <div>
                        <span style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '2px 4px',
                          borderRadius: '3px',
                          background: line.type === 'Base' ? 'rgba(212, 175, 55, 0.15)' : line.type === 'Concept' ? 'rgba(212, 175, 55, 0.05)' : 'rgba(255, 255, 255, 0.08)',
                          color: line.type === 'Base' ? 'var(--gold-primary)' : line.type === 'Concept' ? 'var(--gold-primary)' : 'var(--text-muted)',
                          border: line.type === 'Base' ? '1px solid var(--border-gold)' : line.type === 'Concept' ? '1px dashed var(--border-gold)' : 'none'
                        }}>
                          {line.type}
                        </span>
                      </div>

                      {/* Name input */}
                      <div style={{ paddingRight: '8px' }}>
                        <input
                          type="text"
                          value={editingLines[line.id]?.name ?? line.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingLines(prev => ({
                              ...prev,
                              [line.id]: { ...(prev[line.id] || { amountExpr: line.amountExpr }), name: val }
                            }));
                          }}
                          onBlur={() => {
                            const currentVal = editingLines[line.id]?.name ?? line.name;
                            if (currentVal !== line.name) {
                              onUpdateLine(activeBlock.id, line.id, { name: currentVal });
                              triggerSaved();
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.currentTarget.blur();
                            }
                          }}
                          placeholder="e.g. Linalool"
                          style={{ width: '100%', padding: '4px 8px' }}
                        />
                      </div>

                      {/* Amount expression */}
                      <div style={{ paddingRight: '8px' }}>
                        <input
                          type="text"
                          value={editingLines[line.id]?.amountExpr ?? line.amountExpr}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingLines(prev => ({
                              ...prev,
                              [line.id]: { ...(prev[line.id] || { name: line.name }), amountExpr: val }
                            }));
                          }}
                          onBlur={() => {
                            const currentVal = editingLines[line.id]?.amountExpr ?? line.amountExpr;
                            if (currentVal !== line.amountExpr) {
                              onUpdateLine(activeBlock.id, line.id, { amountExpr: currentVal });
                              triggerSaved();
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.currentTarget.blur();
                            }
                          }}
                          placeholder="e.g. 50, 15%, Bergamot * 0.3"
                          style={{ width: '100%', padding: '4px 8px', fontFamily: 'var(--font-sans)' }}
                        />
                      </div>

                      {/* Supplier select */}
                      <div style={{ paddingRight: '8px' }}>
                        {line.type === 'Base' ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Base</span>
                        ) : line.type === 'Concept' ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--gold-primary)', fontStyle: 'italic' }}>Abstract</span>
                        ) : (
                          <select
                            value={line.supplier || ''}
                            onChange={(e) => {
                              onUpdateLine(activeBlock.id, line.id, { supplier: e.target.value || undefined });
                              triggerSaved();
                            }}
                            style={{ width: '100%', padding: '4px 8px' }}
                          >
                            <option value="">(Default Supplier)</option>
                            {availableSuppliers.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                            {allSuppliers.filter(s => !availableSuppliers.includes(s)).map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Resolved parts */}
                      <div style={{ textAlign: 'right', fontWeight: 600, color: 'var(--gold-primary)', paddingRight: '8px' }}>
                        {lineParts !== null ? lineParts.toFixed(1) : '-'}
                      </div>

                      {/* Delete line */}
                      <div>
                        <button
                          onClick={() => onDeleteLine(activeBlock.id, line.id)}
                          style={{ border: 'none', background: 'transparent', padding: '4px', color: 'var(--text-muted)' }}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Bindings Section */}
          {activeBlock.type === 'formula' && (
            <div style={{ padding: '16px', borderTop: '1px solid var(--border-subtle)', background: 'rgba(0, 0, 0, 0.15)' }}>
              <div 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: isBindsCollapsed ? 0 : '12px' }}
                onClick={() => setIsBindsCollapsed(!isBindsCollapsed)}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isBindsCollapsed ? '▶' : '▼'} Concept Bindings (Late Materialization)
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {isBindsCollapsed ? `(${(activeBlock.binds || []).length} active binds)` : 'Click to collapse'}
                </span>
              </div>

              {!isBindsCollapsed && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Add Bind form */}
                  <form onSubmit={handleCreateBind} style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                    <select
                      value={bindConcept}
                      onChange={(e) => setBindConcept(e.target.value)}
                      style={{ flex: 1.2, padding: '4px 8px', fontSize: '0.8rem' }}
                    >
                      <option value="">(Select Concept)</option>
                      {concepts.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>

                    <div style={{ flex: 2, position: 'relative' }}>
                      <input
                        type="text"
                        value={bindTarget}
                        onChange={(e) => setBindTarget(e.target.value)}
                        placeholder="Target (RM, Base, or blend ratio)"
                        list="bind-target-suggestions"
                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem' }}
                      />
                      <datalist id="bind-target-suggestions">
                        {bindingTargets.map(t => (
                          <option key={t} value={t} />
                        ))}
                      </datalist>
                    </div>

                    <input
                      type="text"
                      value={bindStrength}
                      onChange={(e) => setBindStrength(e.target.value)}
                      placeholder="Strength (e.g. 120%)"
                      style={{ width: '110px', padding: '4px 8px', fontSize: '0.8rem' }}
                    />

                    <button type="submit" style={{ padding: '4px 8px', fontSize: '0.8rem' }} className="primary">Bind</button>
                  </form>

                  {/* Bindings list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                    {(activeBlock.binds || []).map(b => {
                      const components = parseTargetBlend(b.targetName);
                      const isMultiple = components.length > 1 || components.some(c => c.parts !== '');

                      return (
                        <div key={b.id} style={{
                          display: 'grid',
                          gridTemplateColumns: '1.2fr 15px 2fr 100px 30px',
                          alignItems: 'start',
                          gap: '6px',
                          padding: '8px',
                          background: 'rgba(0,0,0,0.2)',
                          borderRadius: '4px',
                          border: '1px solid var(--border-subtle)',
                          fontSize: '0.8rem'
                        }}>
                          <div style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600, paddingTop: '4px' }}>
                            {b.conceptName}
                          </div>
                          <div style={{ color: 'var(--gold-primary)', textAlign: 'center', paddingTop: '4px' }}>➔</div>
                          
                          {/* Target / Blend Editor */}
                          <div>
                            {isMultiple ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                                {components.map((c, cIdx) => (
                                  <div key={cIdx} style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                    <input
                                      type="text"
                                      value={c.name}
                                      onChange={(e) => {
                                        const next = [...components];
                                        next[cIdx] = { ...next[cIdx], name: e.target.value };
                                        onUpdateBind(activeBlock.id, b.id, { targetName: formatTargetBlend(next) });
                                      }}
                                      list="bind-target-suggestions"
                                      placeholder="Select Material"
                                      style={{ flex: 1, padding: '2px 6px', fontSize: '0.75rem', background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-subtle)' }}
                                    />
                                    <input
                                      type="text"
                                      value={c.parts}
                                      onChange={(e) => {
                                        const next = [...components];
                                        next[cIdx] = { ...next[cIdx], parts: e.target.value };
                                        onUpdateBind(activeBlock.id, b.id, { targetName: formatTargetBlend(next) });
                                      }}
                                      placeholder="parts"
                                      style={{ width: '45px', padding: '2px 6px', fontSize: '0.75rem', background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-subtle)' }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = components.filter((_, idx) => idx !== cIdx);
                                        onUpdateBind(activeBlock.id, b.id, { targetName: formatTargetBlend(next.length > 0 ? next : [{ name: '', parts: '' }]) });
                                      }}
                                      style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '0.8rem', padding: '2px', cursor: 'pointer' }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...components, { name: '', parts: '50' }];
                                      onUpdateBind(activeBlock.id, b.id, { targetName: formatTargetBlend(next) });
                                    }}
                                    style={{ fontSize: '0.65rem', padding: '1px 4px', border: '1px dashed var(--border-gold)', background: 'transparent', color: 'var(--gold-primary)', cursor: 'pointer' }}
                                  >
                                    + Add Component
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const first = components[0]?.name || '';
                                      onUpdateBind(activeBlock.id, b.id, { targetName: first });
                                    }}
                                    style={{ fontSize: '0.65rem', padding: '1px 4px', border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                                  >
                                    Convert to Single
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center', width: '100%' }}>
                                <input
                                  type="text"
                                  value={editingBinds[b.id]?.targetName ?? b.targetName}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEditingBinds(prev => ({
                                      ...prev,
                                      [b.id]: { ...(prev[b.id] || { strength: b.strength || '' }), targetName: val }
                                    }));
                                  }}
                                  onBlur={() => {
                                    const currentVal = editingBinds[b.id]?.targetName ?? b.targetName;
                                    if (currentVal !== b.targetName) {
                                      onUpdateBind(activeBlock.id, b.id, { targetName: currentVal });
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  list="bind-target-suggestions"
                                  placeholder="Select Target"
                                  style={{ flex: 1, padding: '2px 6px', fontSize: '0.75rem', background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-subtle)' }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateBind(activeBlock.id, b.id, { targetName: `${b.targetName} : 50,  : 50` });
                                  }}
                                  style={{ fontSize: '0.65rem', padding: '2px 6px', border: '1px dashed var(--border-gold)', background: 'transparent', color: 'var(--gold-primary)', cursor: 'pointer', whiteSpace: 'nowrap' }}
                                >
                                  Blend
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Strength override */}
                          <div>
                            <input
                              type="text"
                              value={editingBinds[b.id]?.strength ?? b.strength ?? ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditingBinds(prev => ({
                                  ...prev,
                                  [b.id]: { ...(prev[b.id] || { targetName: b.targetName }), strength: val }
                                }));
                              }}
                              onBlur={() => {
                                const currentVal = editingBinds[b.id]?.strength ?? b.strength ?? '';
                                if (currentVal !== (b.strength || '')) {
                                  onUpdateBind(activeBlock.id, b.id, { strength: currentVal || undefined });
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.currentTarget.blur();
                                }
                              }}
                              placeholder="Strength"
                              style={{ width: '100%', padding: '2px 6px', fontSize: '0.75rem', background: 'rgba(0,0,0,0.25)', border: '1px solid var(--border-subtle)' }}
                            />
                          </div>

                          {/* Delete Bind */}
                          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '2px' }}>
                            <button
                              onClick={() => onDeleteBind(activeBlock.id, b.id)}
                              style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '0.95rem', cursor: 'pointer', padding: '2px' }}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {(activeBlock.binds || []).length === 0 && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 0' }}>No concepts bound yet.</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Limits Section */}
          {activeBlock.type === 'formula' && (
            <div style={{ padding: '16px', borderTop: '1px solid var(--border-subtle)', background: 'rgba(0, 0, 0, 0.1)' }}>
              <div 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: isLimitsCollapsed ? 0 : '12px' }}
                onClick={() => setIsLimitsCollapsed(!isLimitsCollapsed)}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isLimitsCollapsed ? '▶' : '▼'} Safety & Ratio Limits (Compliance Constraints)
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {isLimitsCollapsed ? `(${(activeBlock.limits || []).length} active limits)` : 'Click to collapse'}
                </span>
              </div>

              {!isLimitsCollapsed && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Add Limit form */}
                  <form onSubmit={handleCreateLimit} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '8px' }}>
                    <select
                      value={limitType}
                      onChange={(e) => setLimitType(e.target.value as 'single' | 'ratio')}
                      style={{ padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--gold-primary)' }}
                    >
                      <option value="single">Single Limit</option>
                      <option value="ratio">Ratio Limit</option>
                    </select>

                    <div style={{ display: 'flex', gap: '4px', flex: 1, minWidth: '180px' }}>
                      {limitType === 'single' ? (
                        <input
                          type="text"
                          value={limitMaterialA}
                          onChange={(e) => setLimitMaterialA(e.target.value)}
                          placeholder="Raw Material or Concept"
                          list="bind-target-suggestions"
                          style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                        />
                      ) : (
                        <>
                          <input
                            type="text"
                            value={limitMaterialA}
                            onChange={(e) => setLimitMaterialA(e.target.value)}
                            placeholder="Material A"
                            list="bind-target-suggestions"
                            style={{ flex: 1, padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                          />
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', alignSelf: 'center' }}>:</span>
                          <input
                            type="text"
                            value={limitMaterialB}
                            onChange={(e) => setLimitMaterialB(e.target.value)}
                            placeholder="Material B"
                            list="bind-target-suggestions"
                            style={{ flex: 1, padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                          />
                        </>
                      )}
                    </div>

                    <select
                      value={limitOperator}
                      onChange={(e) => setLimitOperator(e.target.value as '<=' | '>=' | '==')}
                      style={{ padding: '4px 8px', fontSize: '0.8rem', width: '65px', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--gold-primary)' }}
                    >
                      <option value="<=">&lt;=</option>
                      <option value=">=">&gt;=</option>
                      <option value="==">==</option>
                    </select>

                    <input
                      type="text"
                      value={limitValue}
                      onChange={(e) => setLimitValue(e.target.value)}
                      placeholder={limitType === 'single' ? "e.g. 0.01%" : "e.g. 0.8"}
                      style={{ width: '100px', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                    />

                    <button type="submit" style={{ padding: '4px 8px', fontSize: '0.8rem' }} className="primary">+ Limit</button>
                  </form>

                  {/* Limits list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '120px', overflowY: 'auto', paddingRight: '4px' }}>
                    {(activeBlock.limits || []).map(lim => {
                      const isRatio = lim.materialName.includes(':');
                      return (
                        <div key={lim.id} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '6px 8px',
                          borderRadius: '4px',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: '0.8rem'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ 
                              fontSize: '0.62rem', 
                              fontWeight: 700, 
                              padding: '2px 4px', 
                              borderRadius: '3px', 
                              background: isRatio ? 'rgba(212, 175, 55, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                              color: isRatio ? 'var(--gold-primary)' : 'var(--text-muted)',
                              textTransform: 'uppercase'
                            }}>
                              {isRatio ? 'Ratio' : 'Single'}
                            </span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                              {lim.materialName.split(':').join(' : ')}
                            </span>
                            <strong style={{ color: 'var(--gold-primary)', fontFamily: 'var(--font-mono)' }}>
                              {lim.operator}
                            </strong>
                            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--gold-primary)' }}>
                              {lim.value}
                            </span>
                          </div>
                          <button
                            onClick={() => handleDeleteLimit(lim.id)}
                            style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '0.95rem', cursor: 'pointer', padding: '2px' }}
                            title="Delete Limit"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                    {(activeBlock.limits || []).length === 0 && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 0' }}>No limits or constraints defined.</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Olfactory Relationships Section */}
          <div style={{ padding: '16px', borderTop: '1px solid var(--border-subtle)', background: 'rgba(0, 0, 0, 0.15)' }}>
            <div 
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: isRelationsCollapsed ? 0 : '12px' }}
              onClick={() => setIsRelationsCollapsed(!isRelationsCollapsed)}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isRelationsCollapsed ? '▶' : '▼'} Olfactory Node Relationships
                <HelpTooltip term="relationship" />
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {isRelationsCollapsed ? `(${(activeBlock.relationships || []).length} active relationships)` : 'Click to collapse'}
              </span>
            </div>

            {!isRelationsCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Add Relation Form */}
                <form onSubmit={handleCreateRelation} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '8px' }}>
                  <select
                    value={relationSource}
                    onChange={(e) => setRelationSource(e.target.value)}
                    style={{ flex: 1.2, padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                    required
                  >
                    <option value="">(Select Source)</option>
                    {activeBlock.lines.map(l => (
                      <option key={l.id} value={l.name}>{l.name}</option>
                    ))}
                  </select>

                  <span style={{ color: 'var(--gold-primary)', fontSize: '0.85rem' }}>➔</span>

                  <select
                    value={relationTarget}
                    onChange={(e) => setRelationTarget(e.target.value)}
                    style={{ flex: 1.2, padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                    required
                  >
                    <option value="">(Select Target)</option>
                    {activeBlock.lines.map(l => (
                      <option key={l.id} value={l.name}>{l.name}</option>
                    ))}
                  </select>

                  <select
                    value={relationType}
                    onChange={(e) => setRelationType(e.target.value)}
                    style={{ padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--gold-primary)' }}
                  >
                    {RELATION_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={relationDescription}
                    onChange={(e) => setRelationDescription(e.target.value)}
                    placeholder="Description (optional)"
                    style={{ flex: 2, minWidth: '150px', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid var(--border-gold)', background: 'var(--bg-input)', color: 'var(--text-main)' }}
                  />

                  <button type="submit" style={{ padding: '4px 8px', fontSize: '0.8rem' }} className="primary">+ Relation</button>
                </form>

                {/* Relations List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '150px', overflowY: 'auto', paddingRight: '4px' }}>
                  {(activeBlock.relationships || []).map(rel => (
                    <div key={rel.id} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 8px',
                      borderRadius: '4px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.8rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600 }}>{rel.sourceName}</span>
                        <span style={{ color: 'var(--gold-primary)' }}>➔</span>
                        <span style={{ fontWeight: 600 }}>{rel.targetName}</span>
                        <span style={{ 
                          fontSize: '0.62rem', 
                          fontWeight: 700, 
                          padding: '2px 4px', 
                          borderRadius: '3px', 
                          background: 'rgba(212, 175, 55, 0.15)',
                          color: 'var(--gold-primary)',
                          textTransform: 'uppercase'
                        }}>
                          {rel.type}
                        </span>
                        {rel.description && (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontStyle: 'italic' }}>
                            ({rel.description})
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteRelation(rel.id)}
                        style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '0.95rem', cursor: 'pointer', padding: '2px' }}
                        title="Delete Relation"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {(activeBlock.relationships || []).length === 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 0' }}>No olfactory relationships defined.</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '48px', color: 'var(--text-muted)' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{ marginBottom: '16px', opacity: 0.5 }}>
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="9" y1="9" x2="15" y2="9"></line>
            <line x1="9" y1="13" x2="15" y2="13"></line>
            <line x1="9" y1="17" x2="13" y2="17"></line>
          </svg>
          <span style={{ fontSize: '0.95rem' }}>No block selected</span>
          <span style={{ fontSize: '0.8rem', opacity: 0.7, marginTop: '4px' }}>Select a Base or Formula block from the sidebar tab, or create a new one.</span>
        </div>
      )}
    </div>
  );
}
