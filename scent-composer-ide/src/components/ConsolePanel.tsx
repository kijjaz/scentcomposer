import { useState, useMemo } from 'react';
import type { CompilerResult, RawMaterial, ScentBlock } from '../types';
import { analyzeHarmony } from '../harmony';
import { HelpTooltip } from './HelpTooltip';

interface ConsolePanelProps {
  compilerResult: CompilerResult;
  rawMaterials: RawMaterial[];
  activeBlockId: string | null;
  blocks: ScentBlock[];
  onCommitSuggestion: (sug: { targetBlockId: string; targetLineId: string; fieldName: 'amountExpr'; newValue: string }) => void;
  onAddIngredient: (name: string, type: 'RM' | 'Base' | 'Concept', supplier?: string) => void;
  onUpdateLine: (blockId: string, lineId: string, updates: any) => void;
  onClose?: () => void;
  activeTab: 'compounding' | 'safety' | 'harmony';
  onTabChange: (tab: 'compounding' | 'safety' | 'harmony') => void;
}

export function ConsolePanel({
  compilerResult,
  rawMaterials,
  activeBlockId,
  blocks,
  onCommitSuggestion,
  onAddIngredient,
  onUpdateLine,
  onClose,
  activeTab,
  onTabChange
}: ConsolePanelProps) {
  const [finishedConc, setFinishedConc] = useState<number>(15);

  const { unrolled, hierarchy, activeBreakdown, audits } = compilerResult;

  const totalWeight = unrolled.reduce((sum, item) => sum + item.weight, 0);
  const totalPercentage = unrolled.reduce((sum, item) => sum + item.percentage, 0);
  const totalCost = unrolled.reduce((sum, item) => sum + item.cost, 0);
  const averageCostPerGram = totalWeight > 0 ? totalCost / totalWeight : 0;

  // Harmony scanner calculations
  const harmonyResult = useMemo(() => {
    if (!activeBlockId) return { detectedAccords: [], pairingsSuggestions: [], substitutions: {} };
    const activeBlock = blocks.find(b => b.id === activeBlockId);
    if (!activeBlock) return { detectedAccords: [], pairingsSuggestions: [], substitutions: {} };
    return analyzeHarmony(activeBlock.lines, rawMaterials);
  }, [activeBlockId, blocks, rawMaterials]);

  // Safety audit suggestor
  const matchMaterialNames = (fullName: string, queryName: string): boolean => {
    const clean = (name: string) => {
      return name
        .toLowerCase()
        .replace(/\s+from\s+[a-zA-Z0-9_\s-]+/gi, '')
        .replace(/\b\d+%\s+in\s+[a-zA-Z0-9_-]+/gi, '')
        .replace(/\b\d+\s+dpg\b/gi, '')
        .replace(/[^a-z0-9]/gi, '')
        .trim();
    };

    const f = clean(fullName);
    const q = clean(queryName);
    if (!f || !q) return false;
    return f === q || f.includes(q) || q.includes(f);
  };

  const getSuggestionsForAudit = (audit: any) => {
    const suggestions: Array<{ text: string; targetBlockId: string; targetLineId: string; fieldName: 'amountExpr'; newValue: string }> = [];
    if (!activeBlockId) return suggestions;
    const activeBlock = blocks.find(b => b.id === activeBlockId);
    if (!activeBlock || activeBlock.type !== 'formula') return suggestions;

    const ratioMatch = audit.materialName.match(/Ratio of (.+) to (.+)/i);
    if (ratioMatch) {
      const matA = ratioMatch[1];
      const matB = ratioMatch[2];

      const lineA = activeBlock.lines.find(l => matchMaterialNames(l.name, matA));
      const lineB = activeBlock.lines.find(l => matchMaterialNames(l.name, matB));

      if (lineA && lineB) {
        const valAExpr = `${lineB.name} * ${audit.limitValue}`;
        suggestions.push({
          text: `Set parts of "${lineA.name}" to balance ratio (${valAExpr})`,
          targetBlockId: activeBlockId,
          targetLineId: lineA.id,
          fieldName: 'amountExpr',
          newValue: valAExpr
        });

        if (audit.limitValue > 0) {
          const invVal = (1 / audit.limitValue).toFixed(2);
          const valBExpr = `${lineA.name} * ${invVal}`;
          suggestions.push({
            text: `Set parts of "${lineB.name}" to balance ratio (${valBExpr})`,
            targetBlockId: activeBlockId,
            targetLineId: lineB.id,
            fieldName: 'amountExpr',
            newValue: valBExpr
          });
        }
      }
    } else {
      const matName = audit.materialName;
      const matchingLine = activeBlock.lines.find(l => matchMaterialNames(l.name, matName));
      if (matchingLine) {
        const currVal = parseFloat(matchingLine.amountExpr);
        if (!isNaN(currVal) && audit.actualValue > 0) {
          const factor = audit.limitValue / audit.actualValue;
          const newVal = (currVal * factor).toFixed(2);
          suggestions.push({
            text: `Scale down "${matchingLine.name}" parts from ${currVal} to ${newVal}`,
            targetBlockId: activeBlockId,
            targetLineId: matchingLine.id,
            fieldName: 'amountExpr',
            newValue: newVal
          });
        }
      }

      if (hierarchy && hierarchy.children) {
        hierarchy.children.forEach(c => {
          const hasMaterial = (node: any): boolean => {
            if (matchMaterialNames(node.name, matName) && node.resolvedWeight > 0) return true;
            return node.children?.some(hasMaterial) || false;
          };

          if (hasMaterial(c)) {
            const baseLine = activeBlock.lines.find(l => l.name === c.name);
            if (baseLine) {
              const currVal = parseFloat(baseLine.amountExpr);
              if (!isNaN(currVal) && audit.actualValue > 0) {
                const factor = audit.limitValue / audit.actualValue;
                const newVal = (currVal * factor).toFixed(2);
                suggestions.push({
                  text: `Scale down sub-base "${baseLine.name}" parts from ${currVal} to ${newVal}`,
                  targetBlockId: activeBlockId,
                  targetLineId: baseLine.id,
                  fieldName: 'amountExpr',
                  newValue: newVal
                });
              }
            }
          }
        });
      }
    }

    return suggestions;
  };

  const failedAuditsCount = useMemo(() => {
    return audits ? audits.filter(a => !a.passed).length : 0;
  }, [audits]);

  return (
    <div className="panel-column glass-panel console-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      
      {/* Console Tab Select Strip */}
      <div style={{ display: 'flex', background: 'rgba(0,0,0,0.25)', borderBottom: '1px solid var(--border-subtle)', alignItems: 'center' }}>
        <button
          onClick={() => onTabChange('compounding')}
          style={{
            padding: '10px 16px',
            fontSize: '0.75rem',
            border: 'none',
            background: activeTab === 'compounding' ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
            color: activeTab === 'compounding' ? 'var(--gold-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Compounding Sheet
        </button>
        <button
          onClick={() => onTabChange('safety')}
          style={{
            padding: '10px 16px',
            fontSize: '0.75rem',
            border: 'none',
            background: activeTab === 'safety' ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
            color: activeTab === 'safety' ? 'var(--gold-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          Safety & Safety Audits {failedAuditsCount > 0 && <span style={{ padding: '1px 5px', borderRadius: '10px', background: 'var(--red-accent)', color: 'var(--text-inverse)', fontSize: '0.62rem' }}>{failedAuditsCount}</span>}
        </button>
        <button
          onClick={() => onTabChange('harmony')}
          style={{
            padding: '10px 16px',
            fontSize: '0.75rem',
            border: 'none',
            background: activeTab === 'harmony' ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
            color: activeTab === 'harmony' ? 'var(--gold-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Harmony Scanner
        </button>

        {onClose && (
          <button 
            onClick={onClose}
            style={{ marginLeft: 'auto', padding: '0 16px', border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem' }}
          >
            ×
          </button>
        )}
      </div>

      {/* Tab Contents Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
        
        {/* Tab 1: Compounding Sheet */}
        {activeTab === 'compounding' && (
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', height: '100%' }}>
            {unrolled.length === 0 ? (
              <div style={{ padding: '24px', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', flex: 1 }}>
                No active formula compound. Write sequence blocks in the Workspace designer.
              </div>
            ) : (
              <>
                {/* Spreadsheet grid */}
                <div style={{ flex: 2, minWidth: '400px', maxHeight: '180px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '6px' }}>Raw Material</th>
                        <th style={{ padding: '6px' }}>Supplier</th>
                        <th style={{ padding: '6px' }}>CAS</th>
                        <th style={{ padding: '6px', textAlign: 'right' }}>Weight (g)</th>
                        <th style={{ padding: '6px', textAlign: 'right' }}>Percentage (%)</th>
                        <th style={{ padding: '6px', textAlign: 'right' }}>Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unrolled.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.03)', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                          <td style={{ padding: '6px', fontWeight: 500 }}>{item.name}</td>
                          <td style={{ padding: '6px', color: 'var(--text-muted)', fontSize: '0.75rem' }}>{item.supplier}</td>
                          <td style={{ padding: '6px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>{item.casNumber || '-'}</td>
                          <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600, color: 'var(--gold-primary)' }}>{item.weight.toFixed(4)}</td>
                          <td style={{ padding: '6px', textAlign: 'right', color: 'var(--text-main)' }}>{item.percentage.toFixed(2)}%</td>
                          <td style={{ padding: '6px', textAlign: 'right', color: 'var(--text-muted)' }}>${item.cost.toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summaries & Dilution Tool */}
                <div style={{ flex: 1.2, minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ padding: '10px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px', border: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.78rem' }}>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Total Weight:</div>
                      <div style={{ fontWeight: 600, color: 'var(--gold-primary)' }}>{totalWeight.toFixed(3)} g</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Total Cost:</div>
                      <div style={{ fontWeight: 600, color: 'var(--gold-primary)' }}>${totalCost.toFixed(2)}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Accumulated %:</div>
                      <div style={{ fontWeight: 600 }}>{totalPercentage.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Avg Cost:</div>
                      <div style={{ fontWeight: 600 }}>${averageCostPerGram.toFixed(3)}/g</div>
                    </div>
                  </div>

                  {totalWeight > 0 && (
                    <div style={{ padding: '10px', background: 'rgba(212, 175, 55, 0.03)', borderRadius: '6px', border: '1px solid rgba(212, 175, 55, 0.1)', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>
                          Finished Conc:
                          <HelpTooltip term="activeOil" />
                        </span>
                        <input 
                          type="number" 
                          min="1" 
                          max="100" 
                          value={finishedConc} 
                          onChange={(e) => setFinishedConc(Math.min(100, Math.max(1, parseInt(e.target.value) || 15)))}
                          style={{ width: '50px', padding: '2px', textAlign: 'center' }}
                        />
                        <span>%</span>
                        <span style={{ color: 'var(--gold-primary)', fontStyle: 'italic', fontSize: '0.72rem' }}>
                          {finishedConc < 3 ? 'Eau Fraîche' : finishedConc < 8 ? 'Cologne' : finishedConc < 15 ? 'EDT' : finishedConc < 20 ? 'EDP' : 'Parfum'}
                        </span>
                      </div>
                      
                      {(() => {
                        const totalActive = activeBreakdown ? activeBreakdown.reduce((sum, item) => sum + item.weight, 0) : totalWeight;
                        const currentActivePct = totalWeight > 0 ? (totalActive / totalWeight) * 100 : 100;
                        if (finishedConc > currentActivePct) {
                          return <div style={{ color: 'var(--red-accent)', fontSize: '0.7rem' }}>Target concentration cannot be achieved.</div>;
                        }
                        const targetTotalWeight = totalActive / (finishedConc / 100);
                        const alcoholToAdd = targetTotalWeight - totalWeight;
                        return (
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', background: 'rgba(0,0,0,0.15)', padding: '6px', borderRadius: '4px' }}>
                            <span>Ethanol to Add:</span>
                            <strong style={{ color: 'var(--gold-primary)' }}>{alcoholToAdd.toFixed(3)} g</strong>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: Safety & Safety Audits */}
        {activeTab === 'safety' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {audits && audits.length > 0 ? (
              audits.map(audit => {
                const passed = audit.passed;
                const suggestions = getSuggestionsForAudit(audit);
                const isRatio = audit.materialName.includes('Ratio');

                return (
                  <div key={audit.id} style={{
                    padding: '8px 12px',
                    borderRadius: '4px',
                    background: passed ? 'rgba(0,0,0,0.15)' : 'rgba(255, 69, 58, 0.05)',
                    border: passed ? '1px solid rgba(255,255,255,0.03)' : '1px solid rgba(255, 69, 58, 0.2)',
                    fontSize: '0.78rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>
                        <strong style={{ color: passed ? 'var(--gold-primary)' : 'var(--red-accent)' }}>
                          {passed ? 'PASSED: ' : 'FAILED: '}
                        </strong>
                        {audit.materialName.split(':').join(' : ')} defined in <em>"{audit.definedIn}"</em>
                      </span>
                      <span>
                        Actual: <strong>{isRatio ? audit.actualValue.toFixed(3) : audit.actualValue.toFixed(3) + '%'}</strong> {audit.operator} limit {isRatio ? audit.limitValue : audit.limitValue + '%'}
                      </span>
                    </div>

                    {!passed && suggestions.length > 0 && (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', borderTop: '1px solid rgba(255, 255, 255, 0.03)', paddingTop: '6px' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', alignSelf: 'center' }}>Auto-fix Option:</span>
                        {suggestions.map((sug, sIdx) => (
                          <button
                            key={sIdx}
                            onClick={() => onCommitSuggestion(sug)}
                            style={{
                              padding: '2px 6px',
                              fontSize: '0.7rem',
                              background: 'rgba(212, 175, 55, 0.1)',
                              border: '1px solid var(--border-gold)',
                              borderRadius: '3px',
                              color: 'var(--gold-primary)',
                              cursor: 'pointer'
                            }}
                          >
                            {sug.text}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                No active safety or ratio limits declared.
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Harmony Scanner */}
        {activeTab === 'harmony' && (() => {
          const activeBlock = blocks.find(b => b.id === activeBlockId);
          if (!activeBlock || activeBlock.type !== 'formula') {
            return (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Please select a Formula block to inspect aromatic affinity.
              </div>
            );
          }

          const { detectedAccords, pairingsSuggestions, substitutions } = harmonyResult;

          return (
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.5fr 2fr', gap: '16px', height: '100%' }}>
              
              {/* Olfactory Profiles Card */}
              <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-subtle)', borderRadius: '4px', padding: '10px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Detected Olfactory Profiles
                </span>
                {detectedAccords.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {detectedAccords.map((acc, i) => (
                      <div key={i} style={{ fontSize: '0.75rem', color: 'var(--text-main)' }}>✓ {acc}</div>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No standard olfactory profiles matching.</span>
                )}
              </div>

              {/* Pairings Suggestions */}
              <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-subtle)', borderRadius: '4px', padding: '10px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Affinity Pairings
                </span>
                {pairingsSuggestions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {pairingsSuggestions.map((p, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', alignItems: 'center', background: 'rgba(0,0,0,0.15)', padding: '4px', borderRadius: '2px' }}>
                        <span title={p.reason}>{p.name}</span>
                        <button onClick={() => onAddIngredient(p.name, 'RM')} style={{ padding: '1px 5px', fontSize: '0.65rem' }}>+ Add</button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No suggestions available.</span>
                )}
              </div>

              {/* Substitutions */}
              <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-subtle)', borderRadius: '4px', padding: '10px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Alternatives Swap
                </span>
                {Object.keys(substitutions).length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '160px', overflowY: 'auto' }}>
                    {Object.entries(substitutions).map(([ing, subs]) => {
                      const l = activeBlock.lines.find(line => line.name === ing);
                      if (!l) return null;
                      return (
                        <div key={ing} style={{ fontSize: '0.72rem', display: 'flex', flexDirection: 'column', gap: '2px', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '4px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Swap "{ing}":</span>
                          {subs.map((s, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(0,0,0,0.2)', padding: '2px 4px', borderRadius: '2px' }}>
                              <span>{s.name}</span>
                              <button onClick={() => onUpdateLine(activeBlockId!, l.id, { name: s.name })} style={{ padding: '0 4px', fontSize: '0.62rem' }}>Swap</button>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No swaps available.</span>
                )}
              </div>

            </div>
          );
        })()}

      </div>

    </div>
  );
}
