import { useState, useMemo } from 'react';
import type { ScentNode, CompilerResult, RawMaterial, ScentBlock } from '../types';
import { analyzeHarmony } from '../harmony';

interface OutputPanelProps {
  compilerResult: CompilerResult;
  scentScriptCode: string;
  onCodeChange: (newCode: string) => void;
  onApplyCode: () => void;
  onCollapse?: () => void;
  rawMaterials: RawMaterial[];
  activeBlockId: string | null;
  blocks: ScentBlock[];
  onCommitSuggestion: (sug: { targetBlockId: string; targetLineId: string; fieldName: 'amountExpr'; newValue: string }) => void;
  onAddIngredient: (name: string, type: 'RM' | 'Base' | 'Concept', supplier?: string) => void;
  onUpdateLine: (blockId: string, lineId: string, updates: any) => void;
}

export function OutputPanel({
  compilerResult,
  scentScriptCode,
  onCodeChange,
  onApplyCode,
  onCollapse,
  rawMaterials,
  activeBlockId,
  blocks,
  onCommitSuggestion,
  onAddIngredient,
  onUpdateLine
}: OutputPanelProps) {
  const [activeTab, setActiveTab] = useState<'unrolled' | 'code'>('unrolled');
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [localCode, setLocalCode] = useState(scentScriptCode);
  const [finishedConc, setFinishedConc] = useState<number>(15);

  const [showHarmony, setShowHarmony] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showTreeModal, setShowTreeModal] = useState(false);

  // Autocomplete states
  const [showAc, setShowAc] = useState(false);
  const [acQuery, setAcQuery] = useState('');
  const [acIndex, setAcIndex] = useState(0);
  const [cursorPos, setCursorPos] = useState(0);

  const acFiltered = useMemo(() => {
    if (!acQuery.trim()) {
      return rawMaterials.slice(0, 10);
    }
    const q = acQuery.toLowerCase().trim();
    return rawMaterials
      .filter(rm => rm.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [rawMaterials, acQuery]);

  const insertAc = (name: string) => {
    const val = localCode;
    const beforeCursor = val.substring(0, cursorPos);
    const lastWordMatch = beforeCursor.match(/@([a-zA-Z0-9_\-\s]*)$/);
    if (!lastWordMatch) return;

    const matchLength = lastWordMatch[0].length;
    const startPos = cursorPos - matchLength;

    const newText = val.substring(0, startPos) + name + val.substring(cursorPos);
    setLocalCode(newText);
    onCodeChange(newText);
    setShowAc(false);

    setTimeout(() => {
      const textarea = document.getElementById('chihuahuascript-textarea') as HTMLTextAreaElement;
      if (textarea) {
        textarea.focus();
        const newCursorPos = startPos + name.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 10);
  };

  const { unrolled, hierarchy, activeBreakdown, audits } = compilerResult;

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

  const totalWeight = unrolled.reduce((sum, item) => sum + item.weight, 0);
  const totalPercentage = unrolled.reduce((sum, item) => sum + item.percentage, 0);
  const totalCost = unrolled.reduce((sum, item) => sum + item.cost, 0);
  const averageCostPerGram = totalWeight > 0 ? totalCost / totalWeight : 0;

  // Harmony Analysis memo
  const harmonyResult = useMemo(() => {
    if (!activeBlockId) return { detectedAccords: [], pairingsSuggestions: [], substitutions: {} };
    const activeBlock = blocks.find(b => b.id === activeBlockId);
    if (!activeBlock) return { detectedAccords: [], pairingsSuggestions: [], substitutions: {} };
    return analyzeHarmony(activeBlock.lines, rawMaterials);
  }, [activeBlockId, blocks, rawMaterials]);

  // Recursive tree renderer
  const renderTreeNode = (node: ScentNode, depth: number = 0) => {
    return (
      <div key={node.id} style={{ marginLeft: `${depth * 20}px`, borderLeft: '1px solid rgba(212, 175, 55, 0.15)', paddingLeft: '12px', margin: '4px 0' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 8px',
          borderRadius: '4px',
          background: 'rgba(255,255,255,0.01)',
          fontSize: '0.85rem'
        }}>
          <span style={{
            fontSize: '0.6rem',
            fontWeight: 700,
            padding: '2px 4px',
            borderRadius: '3px',
            background: node.type === 'formula' ? 'var(--gold-primary)' : node.type === 'base' ? 'rgba(212, 175, 55, 0.15)' : node.type === 'concept' ? 'rgba(212, 175, 55, 0.05)' : 'rgba(255, 255, 255, 0.08)',
            color: node.type === 'formula' ? 'var(--text-inverse)' : node.type === 'base' ? 'var(--gold-primary)' : node.type === 'concept' ? 'var(--gold-primary)' : 'var(--text-muted)',
            border: node.type === 'base' ? '1px solid var(--border-gold)' : node.type === 'concept' ? '1px dashed var(--border-gold)' : 'none',
            textTransform: 'uppercase'
          }}>
            {node.type}
          </span>
          <span style={{ fontWeight: 600 }}>{node.name}</span>
          
          {node.boundTo && (
            <span style={{ fontSize: '0.8rem', color: 'var(--gold-primary)', fontWeight: 500 }}>
              (bound to {node.boundTo})
            </span>
          )}

          {node.partsExpr && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              ({node.partsExpr})
            </span>
          )}

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '12px', fontSize: '0.8rem' }}>
            {node.resolvedParts !== undefined && (
              <span><span style={{ color: 'var(--text-muted)' }}>Parts:</span> {node.resolvedParts.toFixed(1)}</span>
            )}
            {node.resolvedWeight !== undefined && (
              <span><span style={{ color: 'var(--text-muted)' }}>Wt:</span> {node.resolvedWeight.toFixed(3)}g</span>
            )}
            {node.percentage !== undefined && (
              <span style={{ color: 'var(--gold-primary)', fontWeight: 500 }}>{node.percentage.toFixed(1)}%</span>
            )}
          </div>
        </div>
        {node.children && node.children.map(child => renderTreeNode(child, depth + 1))}
      </div>
    );
  };

  const handleStartEdit = () => {
    setLocalCode(scentScriptCode);
    setIsEditingCode(true);
  };

  const handleApply = () => {
    onCodeChange(localCode);
    onApplyCode();
    setIsEditingCode(false);
  };

  return (
    <div className="panel-column glass-panel">
      {/* Tabs Menu Header */}
      <div className="tabs-header" style={{ display: 'flex', alignItems: 'center', background: 'rgba(0, 0, 0, 0.1)', position: 'relative' }}>
        {onCollapse && (
          <button 
            onClick={onCollapse}
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--gold-primary)', 
              fontWeight: 'bold', 
              fontSize: '1rem', 
              padding: '0 12px',
              cursor: 'pointer',
              height: '100%',
              display: 'flex',
              alignItems: 'center'
            }}
            title="Collapse Panel"
          >
            Collapse
          </button>
        )}
        <button 
          className={`tab-btn ${activeTab === 'unrolled' ? 'active' : ''}`}
          onClick={() => setActiveTab('unrolled')}
          style={{ flex: 1.2, textAlign: 'center', fontSize: '0.75rem' }}
        >
          Compounding Sheet
        </button>
        <button 
          className={`tab-btn ${activeTab === 'code' ? 'active' : ''}`}
          onClick={() => setActiveTab('code')}
          style={{ flex: 1.2, textAlign: 'center', fontSize: '0.75rem' }}
        >
          ChihuahuaScript Code
        </button>
        
        {/* Compiler Actions Dropdown Menu */}
        <div style={{ position: 'relative', display: 'flex', height: '100%' }}>
          <button 
            onClick={() => setShowMenu(!showMenu)}
            style={{ 
              background: 'transparent',
              border: 'none',
              color: 'var(--gold-primary)',
              fontSize: '0.75rem',
              fontWeight: 500,
              padding: '0 12px',
              cursor: 'pointer',
              height: '100%'
            }}
          >
            More Menu
          </button>
          {showMenu && (
            <div style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: '4px',
              background: 'var(--bg-dropdown)',
              border: '1px solid var(--border-gold)',
              borderRadius: 'var(--border-radius-sm)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.8)',
              zIndex: 100,
              width: '160px',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <button 
                onClick={() => { setShowMenu(false); setShowTreeModal(true); }}
                style={{ border: 'none', background: 'transparent', width: '100%', padding: '10px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}
              >
                Olfactory Dependency Tree
              </button>
              <button 
                onClick={() => { setShowMenu(false); window.open(window.location.pathname + '?page=help', '_blank'); }}
                style={{ border: 'none', background: 'transparent', width: '100%', padding: '10px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}
              >
                Help Center
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compiler Warnings Banner with Auto-Fix Suggestions */}
      {audits && audits.some(a => !a.passed) && (
        <div style={{ padding: '12px 16px 0 16px' }}>
          <div className="warning-banner" style={{ 
            background: 'rgba(255, 69, 58, 0.05)', 
            borderColor: 'var(--red-accent)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--red-accent)', textTransform: 'uppercase', display: 'block' }}>
              Compliance Warnings & Suggestions
            </span>
            {audits.filter(a => !a.passed).map((audit) => {
              const suggestions = getSuggestionsForAudit(audit);
              const isRatio = audit.materialName.includes('Ratio');
              return (
                <div key={audit.id} style={{ borderBottom: '1px solid rgba(255, 69, 58, 0.1)', paddingBottom: '8px', marginBottom: '4px' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', marginBottom: '6px' }}>
                    <strong>{audit.materialName}</strong> failed: actual = <strong>{isRatio ? audit.actualValue.toFixed(3) : audit.actualValue.toFixed(3) + '%'}</strong> (expected {audit.operator} {isRatio ? audit.limitValue : audit.limitValue + '%'}) defined in <em>"{audit.definedIn}"</em>.
                  </div>
                  {suggestions.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', alignSelf: 'center' }}>Fix:</span>
                      {suggestions.map((sug, sIdx) => (
                        <button 
                          key={sIdx}
                          onClick={() => onCommitSuggestion(sug)}
                          style={{
                            padding: '3px 8px',
                            fontSize: '0.72rem',
                            background: 'rgba(212, 175, 55, 0.1)',
                            border: '1px solid var(--border-gold)',
                            borderRadius: '4px',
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
            })}
          </div>
        </div>
      )}

      {/* Main Panel Content Area */}
      <div className="panel-content" style={{ padding: '16px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        
        {/* Tab 1: Consolidated spreadsheet + Safety Auditor */}
        {activeTab === 'unrolled' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px' }}>
            {unrolled.length === 0 ? (
              <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No active formula resolved. Define block lines in the visual composer.
              </div>
            ) : (
              <>
                {/* Spreadsheet Grid */}
                <div style={{ width: '100%' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Raw Material</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Supplier</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>CAS</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'right' }}>Weight (g)</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'right' }}>%</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'right' }}>Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unrolled.map((item, idx) => (
                        <tr 
                          key={idx} 
                          style={{ 
                            borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                            background: idx % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.01)'
                          }}
                        >
                          <td style={{ padding: '8px 4px', fontWeight: 500 }}>{item.name}</td>
                          <td style={{ padding: '8px 4px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>{item.supplier}</td>
                          <td style={{ padding: '8px 4px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{item.casNumber || '-'}</td>
                          <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 600, color: 'var(--gold-primary)' }}>{item.weight.toFixed(4)}</td>
                          <td style={{ padding: '8px 4px', textAlign: 'right', color: 'var(--text-main)' }}>{item.percentage.toFixed(2)}%</td>
                          <td style={{ padding: '8px 4px', textAlign: 'right', color: 'var(--text-muted)' }}>${item.cost.toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Spreadsheet Totals Summary */}
                <div style={{
                  padding: '16px',
                  borderRadius: '8px',
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-subtle)',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                  fontSize: '0.85rem'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Total Weight:</span>
                      <span style={{ fontWeight: 600, color: 'var(--gold-primary)' }}>{totalWeight.toFixed(3)} g</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Total Cost:</span>
                      <span style={{ fontWeight: 600, color: 'var(--gold-primary)' }}>${totalCost.toFixed(3)}</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Total %:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{totalPercentage.toFixed(1)}%</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Avg Cost:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>${averageCostPerGram.toFixed(3)}/g</span>
                    </div>
                  </div>
                </div>

                {/* Dynamic Dilution Scaler Footer */}
                {totalWeight > 0 && (
                  <div style={{
                    padding: '16px',
                    borderRadius: '8px',
                    background: 'rgba(212, 175, 55, 0.03)',
                    border: '1px solid rgba(212, 175, 55, 0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    fontSize: '0.85rem'
                  }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase' }}>
                      Target Dilution Scaler
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Target Concentration:</span>
                      <input 
                        type="number" 
                        min="1" 
                        max="100" 
                        value={finishedConc} 
                        onChange={(e) => setFinishedConc(Math.min(100, Math.max(1, parseInt(e.target.value) || 15)))}
                        style={{ width: '60px', padding: '4px 8px', textAlign: 'center' }}
                      />
                      <span style={{ color: 'var(--text-muted)' }}>%</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--gold-primary)', fontStyle: 'italic' }}>
                        {(() => {
                          if (finishedConc < 3) return 'Eau Fraîche';
                          if (finishedConc < 8) return 'Eau de Cologne';
                          if (finishedConc < 15) return 'Eau de Toilette (EDT)';
                          if (finishedConc < 20) return 'Eau de Parfum (EDP)';
                          return 'Parfum / Extrait';
                        })()}
                      </span>
                    </div>

                    {(() => {
                      const totalActive = activeBreakdown ? activeBreakdown.reduce((sum, item) => sum + item.weight, 0) : totalWeight;
                      const currentActivePct = totalWeight > 0 ? (totalActive / totalWeight) * 100 : 100;
                      
                      if (finishedConc > currentActivePct) {
                        return (
                          <div style={{ color: 'var(--red-accent)', fontSize: '0.75rem', background: 'rgba(255, 69, 58, 0.08)', padding: '8px', borderRadius: '4px', border: '1px solid rgba(255, 69, 58, 0.2)' }}>
                            Target concentration cannot be achieved.
                          </div>
                        );
                      }

                      const targetTotalWeight = totalActive / (finishedConc / 100);
                      const alcoholToAdd = targetTotalWeight - totalWeight;

                      return (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: 'rgba(0,0,0,0.15)', padding: '10px', borderRadius: '6px' }}>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Target Finished Weight:</div>
                            <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)' }}>{targetTotalWeight.toFixed(3)} g</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Alcohol (Ethanol) to Add:</div>
                            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--gold-primary)' }}>{alcoholToAdd.toFixed(3)} g</div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Collapsible Aromatic Harmony Scanner Accordion */}
                <div style={{
                  marginTop: '16px',
                  border: '1px solid var(--border-gold)',
                  borderRadius: '6px',
                  background: 'rgba(0, 0, 0, 0.2)',
                  overflow: 'hidden'
                }}>
                  <div 
                    onClick={() => setShowHarmony(!showHarmony)}
                    style={{ 
                      padding: '10px 12px', 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      cursor: 'pointer', 
                      borderBottom: showHarmony ? '1px solid rgba(212, 175, 55, 0.2)' : 'none',
                      background: 'rgba(0, 0, 0, 0.15)'
                    }}
                  >
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase' }}>
                      Aromatic Harmony Scanner
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {showHarmony ? 'Collapse' : 'Expand'}
                    </span>
                  </div>

                  {showHarmony && (() => {
                    const activeBlock = blocks.find(b => b.id === activeBlockId);
                    if (!activeBlock || activeBlock.type !== 'formula') {
                      return (
                        <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          Select an active Formula block.
                        </div>
                      );
                    }

                    const { detectedAccords, pairingsSuggestions, substitutions } = harmonyResult;

                    return (
                      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {/* Scent Profiles */}
                        <div>
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                            Detected Olfactory Harmonies
                          </span>
                          {detectedAccords.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {detectedAccords.map((acc, idx) => (
                                <div key={idx} style={{ fontSize: '0.78rem', color: 'var(--text-main)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  <span style={{ color: 'var(--gold-primary)' }}>✓</span>
                                  <span>{acc}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              No standard scent profiles detected. Build your citrus, rose, marine, or wood base lines.
                            </span>
                          )}
                        </div>

                        {/* Affinity Pairs */}
                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                            Affinity Pairings Suggestions
                          </span>
                          {pairingsSuggestions.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {pairingsSuggestions.map((pair, idx) => (
                                <div key={idx} style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '6px 8px',
                                  borderRadius: '4px',
                                  background: 'rgba(255,255,255,0.02)',
                                  border: '1px solid rgba(255,255,255,0.05)',
                                  fontSize: '0.78rem'
                                }}>
                                  <div style={{ flex: 1, paddingRight: '8px' }}>
                                    <div style={{ color: 'var(--gold-primary)', fontWeight: 600 }}>
                                      {pair.name} (Affinity: {pair.score}%)
                                    </div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                      {pair.reason}
                                    </div>
                                    <div style={{ margin: '4px 0', fontSize: '0.75rem', color: 'var(--gold-primary)', fontWeight: 600 }}>
                                      Olfactory Dependency Tree
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => onAddIngredient(pair.name, 'RM')}
                                    style={{ padding: '2px 6px', fontSize: '0.72rem' }}
                                  >
                                    + Add
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              No recommendations found.
                            </span>
                          )}
                        </div>

                        {/* Substitutes */}
                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                            Interactive Substitution Helper
                          </span>
                          {Object.keys(substitutions).length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {Object.entries(substitutions).map(([ingName, subs]) => {
                                const formulaLine = activeBlock.lines.find(l => l.name === ingName);
                                if (!formulaLine) return null;

                                return (
                                  <div key={ingName} style={{
                                    padding: '8px',
                                    borderRadius: '4px',
                                    background: 'rgba(255,255,255,0.01)',
                                    border: '1px solid rgba(255,255,255,0.05)',
                                    fontSize: '0.78rem'
                                  }}>
                                    <div style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                                      Alternatives for "{ingName}":
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      {subs.map((sub, sIdx) => (
                                        <div key={sIdx} style={{
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          alignItems: 'center',
                                          padding: '4px 6px',
                                          background: 'rgba(0,0,0,0.15)',
                                          borderRadius: '3px'
                                        }}>
                                          <div style={{ flex: 1, paddingRight: '12px' }}>
                                            <div style={{ color: 'var(--gold-primary)', fontWeight: 500 }}>{sub.name}</div>
                                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', lineHeight: '1.2' }}>{sub.reason}</div>
                                          </div>
                                          <button 
                                            onClick={() => onUpdateLine(activeBlockId!, formulaLine.id, { name: sub.name })}
                                            style={{
                                              padding: '2px 6px',
                                              fontSize: '0.7rem',
                                              background: 'rgba(255,255,255,0.05)',
                                              border: '1px solid rgba(255,255,255,0.1)',
                                              borderRadius: '3px',
                                              color: 'var(--text-main)',
                                              cursor: 'pointer'
                                            }}
                                          >
                                            Swap
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              No substitutes found for the active raw materials in database.
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: ScentScript DSL Code Editor */}
        {activeTab === 'code' && (() => {
          const codeToAnalyze = isEditingCode ? localCode : scentScriptCode;
          const openBraces = (codeToAnalyze.match(/\{/g) || []).length;
          const closeBraces = (codeToAnalyze.match(/\}/g) || []).length;
          const braceDiff = openBraces - closeBraces;

          const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            const val = e.target.value;
            setLocalCode(val);
            onCodeChange(val);

            const selStart = e.target.selectionStart;
            setCursorPos(selStart);

            const beforeCursor = val.substring(0, selStart);
            const lastWordMatch = beforeCursor.match(/@([a-zA-Z0-9_\-\s]*)$/);
            if (lastWordMatch) {
              setShowAc(true);
              setAcQuery(lastWordMatch[1]);
              setAcIndex(0);
            } else {
              setShowAc(false);
            }
          };

          const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if (showAc && acFiltered.length > 0) {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setAcIndex(prev => (prev + 1) % acFiltered.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setAcIndex(prev => (prev - 1 + acFiltered.length) % acFiltered.length);
              } else if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                insertAc(acFiltered[acIndex].name);
              } else if (e.key === 'Escape') {
                setShowAc(false);
              }
            } else {
              if (e.key === 'Tab') {
                e.preventDefault();
                const start = e.currentTarget.selectionStart;
                const end = e.currentTarget.selectionEnd;
                const nextText = localCode.substring(0, start) + '  ' + localCode.substring(end);
                setLocalCode(nextText);
                onCodeChange(nextText);
                setTimeout(() => {
                  e.currentTarget.setSelectionRange(start + 2, start + 2);
                }, 0);
              }
            }
          };

          return (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px', flex: 1, position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  ChihuahuaScript v0.1.0 DSL Editor
                </span>
                
                {isEditingCode ? (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => { setIsEditingCode(false); setLocalCode(scentScriptCode); }} 
                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                    >
                      Discard
                    </button>
                    <button 
                      onClick={handleApply} 
                      className="primary"
                      style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                    >
                      Compile Code
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={handleStartEdit} 
                    className="primary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    Edit Script
                  </button>
                )}
              </div>

              {/* Warnings Banner for Unmatched Braces */}
              {braceDiff !== 0 && (
                <div style={{
                  padding: '8px 12px',
                  borderRadius: '4px',
                  background: 'rgba(255, 69, 58, 0.08)',
                  border: '1px solid rgba(255, 69, 58, 0.2)',
                  fontSize: '0.75rem',
                  color: 'var(--red-accent)',
                  lineHeight: '1.4'
                }}>
                  Syntax Error: Unbalanced braces detected ({openBraces} open vs {closeBraces} close). Formula blocks require symmetric braces.
                </div>
              )}

              {/* Code editor pane */}
              <div style={{ display: 'flex', flex: 1, minHeight: '350px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-subtle)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                {/* Code Gutters */}
                <div style={{ 
                  width: '32px', 
                  background: 'rgba(0, 0, 0, 0.25)', 
                  borderRight: '1px solid rgba(255, 255, 255, 0.03)', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  padding: '8px 0', 
                  fontFamily: 'var(--font-mono)', 
                  fontSize: '0.78rem', 
                  color: 'var(--text-muted)', 
                  userSelect: 'none',
                  lineHeight: '1.5'
                }}>
                  {codeToAnalyze.split('\n').map((_, idx) => (
                    <div key={idx} style={{ height: '1.5em', display: 'flex', alignItems: 'center' }}>{idx + 1}</div>
                  ))}
                </div>

                <textarea
                  id="chihuahuascript-textarea"
                  readOnly={!isEditingCode}
                  value={isEditingCode ? localCode : scentScriptCode}
                  onChange={handleChange}
                  onKeyDown={handleKeyDown}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    resize: 'none',
                    color: 'var(--text-main)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.78rem',
                    lineHeight: '1.5',
                    padding: '8px',
                    height: '100%',
                    whiteSpace: 'pre',
                    overflowWrap: 'normal',
                    overflowX: 'auto'
                  }}
                  placeholder="// Write custom ChihuahuaScript here..."
                />

                {/* Autocomplete box */}
                {showAc && acFiltered.length > 0 && (
                  <div style={{
                    position: 'absolute',
                    background: 'var(--bg-dropdown)',
                    border: '1px solid var(--border-gold)',
                    borderRadius: '4px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                    maxHeight: '160px',
                    overflowY: 'auto',
                    zIndex: 10,
                    width: '240px',
                    left: '50px',
                    top: '60px'
                  }}>
                    {acFiltered.map((rm, idx) => (
                      <div
                        key={rm.name}
                        onClick={() => insertAc(rm.name)}
                        style={{
                          padding: '6px 10px',
                          fontSize: '0.78rem',
                          color: idx === acIndex ? 'var(--gold-primary)' : 'var(--text-main)',
                          background: idx === acIndex ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                          cursor: 'pointer'
                        }}
                      >
                        {rm.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Informative Hint */}
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Type '@' inside JSDoc comments to trigger autocomplete list of database materials.
              </span>
            </div>
          );
        })()}

      </div>

      {/* Olfactory Dependency Tree Modal */}
      {showTreeModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100
        }}>
          <div className="glass-panel" style={{
            width: '560px',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid var(--border-gold)',
            boxShadow: 'var(--gold-glow-strong)',
            padding: '24px',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid rgba(212, 175, 55, 0.2)', paddingBottom: '8px' }}>
              <h3 style={{ color: 'var(--gold-primary)', margin: 0, fontSize: '1.05rem', fontWeight: 600, textTransform: 'uppercase' }}>
                Olfactory Dependency Tree
              </h3>
              <button 
                onClick={() => setShowTreeModal(false)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
              {hierarchy ? (
                <div>
                  {renderTreeNode(hierarchy)}
                </div>
              ) : (
                <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No hierarchy generated. Resolve compiler errors first.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '12px' }}>
              <button className="primary" onClick={() => setShowTreeModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
