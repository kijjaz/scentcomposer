import { useState, useMemo } from 'react';
import type { ScentBlock, ScentConcept, RawMaterial, ScentConstant } from '../types';
import { HelpTooltip } from './HelpTooltip';

interface SolutionPanelProps {
  projects: any[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  onAddProject: () => void;
  onDeleteProject: (id: string) => void;
  
  blocks: ScentBlock[];
  concepts: ScentConcept[];
  rawMaterials: RawMaterial[];
  activeBlockId: string | null;
  onSelectBlock: (id: string) => void;
  onAddBlock: (type: 'base' | 'formula') => void;
  onDeleteBlock: (id: string) => void;
  onUpdateBlock: (id: string, updates: Partial<ScentBlock>) => void;
  
  onAddConcept: (name: string, doc?: string) => void;
  onDeleteConcept: (id: string) => void;
  onUpdateConcept: (id: string, updates: Partial<ScentConcept>) => void;
  
  onAddConstant: (name: string, value: string) => void;
  onUpdateConstant: (id: string, updates: Partial<ScentConstant>) => void;
  onDeleteConstant: (id: string) => void;

  // Bindings/Limits operations
  onAddBind: (blockId: string, conceptName: string, targetName: string, strength?: string) => void;
  onUpdateBind: (blockId: string, bindId: string, updates: any) => void;
  onDeleteBind: (blockId: string, bindId: string) => void;
  
  onAddLimit: (blockId: string, materialName: string, operator: '<=' | '>=' | '==', value: string) => void;
  onDeleteLimit: (blockId: string, limitId: string) => void;

  // Selection states
  selectedPropertiesNode: any; // { type: 'block' | 'concept' | 'line', id?: string, blockId?: string, lineId?: string }
  onSelectPropertiesNode: (node: any) => void;
  onUpdateLine: (blockId: string, lineId: string, updates: any) => void;
  activeWorkflowStep?: number;
}


export function SolutionPanel({
  projects,
  selectedProjectId,
  onSelectProject,
  blocks,
  concepts,
  rawMaterials,
  activeBlockId,
  onSelectBlock,
  onAddBlock,
  onDeleteBlock,
  onUpdateBlock,
  onAddConcept,
  onDeleteConcept,
  onUpdateConcept,
  onAddConstant,
  onUpdateConstant,
  onDeleteConstant,
  onAddBind,
  onDeleteBind,
  onAddLimit,
  onDeleteLimit,
  selectedPropertiesNode,
  onSelectPropertiesNode,
  onUpdateLine,
  activeWorkflowStep = 1,
  onUpdateBind: _onUpdateBind,
  onDeleteLimit: _unUsed
}: SolutionPanelProps) {
  
  const handleAddConstantPrompt = () => {
    const name = prompt("Enter constant name (e.g. RoseToCitrusRatio):");
    if (!name) return;
    const clean = name.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!clean) return;
    const value = prompt("Enter constant value (e.g. 0.5):") || '0';
    onAddConstant(clean, value);
  };
  
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showConceptForm, setShowConceptForm] = useState(false);
  const [newConceptName, setNewConceptName] = useState('');
  const [newConceptVibe, setNewConceptVibe] = useState('');


  // Safety limits input state
  const [limitType, setLimitType] = useState<'single' | 'ratio'>('single');
  const [limitA, setLimitA] = useState('');
  const [limitB, setLimitB] = useState('');
  const [limitOp, setLimitOp] = useState<'<=' | '>=' | '=='>('<=');
  const [limitVal, setLimitVal] = useState('');

  // Bindings input state
  const [bindConcept, setBindConcept] = useState('');
  const [bindTarget, setBindTarget] = useState('');
  const [bindStrength, setBindStrength] = useState('');

  const activeProject = useMemo(() => {
    return projects.find(p => p.id === selectedProjectId) || null;
  }, [projects, selectedProjectId]);

  const activeBlock = useMemo(() => {
    return blocks.find(b => b.id === activeBlockId) || null;
  }, [blocks, activeBlockId]);

  const bindingTargets = useMemo(() => {
    const list = rawMaterials.map(rm => rm.name);
    blocks.filter(b => b.type === 'base').forEach(b => list.push(b.name));
    return Array.from(new Set(list)).sort();
  }, [rawMaterials, blocks]);

  const handleCreateConcept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConceptName.trim()) return;
    const clean = newConceptName.replace(/[^a-zA-Z0-9_-]/g, '');
    const docstring = newConceptVibe.trim() ? `@vibe ${newConceptVibe.trim()}` : undefined;
    onAddConcept(clean, docstring);
    setNewConceptName('');
    setNewConceptVibe('');
    setShowConceptForm(false);
  };

  const handleCreateLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBlock || !limitA.trim()) return;
    const name = limitType === 'ratio' ? `${limitA.trim()}:${limitB.trim()}` : limitA.trim();
    onAddLimit(activeBlock.id, name, limitOp, limitVal.trim());
    setLimitA('');
    setLimitB('');
    setLimitVal('');
  };

  const handleCreateBind = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBlock || !bindConcept || !bindTarget) return;
    onAddBind(activeBlock.id, bindConcept, bindTarget, bindStrength || undefined);
    setBindConcept('');
    setBindTarget('');
    setBindStrength('');
  };

  // Properties binding selector details
  const resolvedPropertyContent = useMemo(() => {
    let type = selectedPropertiesNode?.type || 'block';
    
    if (type === 'project') {
      if (activeProject) {
        return { type: 'project', data: activeProject };
      }
    }
    
    if (type === 'block') {
      const targetId = selectedPropertiesNode?.id || activeBlockId;
      const blk = blocks.find(b => b.id === targetId);
      if (blk) {
        return { type: 'block', data: blk };
      }
    }
    
    if (type === 'concept') {
      const con = concepts.find(c => c.id === selectedPropertiesNode?.id);
      if (con) {
        return { type: 'concept', data: con };
      }
    }
    
    if (type === 'constant') {
      const con = activeProject?.constants?.find((c: any) => c.id === selectedPropertiesNode?.id);
      if (con) {
        return { type: 'constant', data: con };
      }
    }
    
    if (type === 'line') {
      const blk = blocks.find(b => b.id === selectedPropertiesNode?.blockId);
      const line = blk?.lines.find(l => l.id === selectedPropertiesNode?.lineId);
      if (line && blk) {
        return { type: 'line', data: line, blockId: blk.id };
      }
    }

    // Default fallback to active block
    if (activeBlock) {
      return { type: 'block', data: activeBlock };
    }

    return null;
  }, [selectedPropertiesNode, blocks, concepts, activeBlockId, activeBlock]);

  return (
    <div className="panel-column glass-panel solution-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      
      {/* SECTION 1: FORMULATION PORTFOLIO (Top Half) */}
      <div style={{ flex: 1.1, display: 'flex', flexDirection: 'column', borderBottom: '1px solid var(--border-subtle)', overflow: 'hidden' }}>
        
        {/* Formulation Portfolio Title */}
        <div style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.25)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Formulation Portfolio
          </span>
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setShowAddMenu(!showAddMenu)}
              style={{ padding: '2px 8px', fontSize: '0.68rem', borderColor: 'var(--border-gold)', color: 'var(--gold-primary)' }}
            >
              Add Asset
            </button>
            {showAddMenu && (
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
                width: '170px',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <button onClick={() => { onAddBlock('formula'); setShowAddMenu(false); }} style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', cursor: 'pointer' }}>
                  New Formula
                </button>
                <button onClick={() => { onAddBlock('base'); setShowAddMenu(false); }} style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', cursor: 'pointer' }}>
                  New Base / Note Block
                </button>
                <button onClick={() => { setShowConceptForm(true); setShowAddMenu(false); }} style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', cursor: 'pointer' }}>
                  New Concept
                </button>
                <button onClick={() => { handleAddConstantPrompt(); setShowAddMenu(false); }} style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', cursor: 'pointer' }}>
                  New Global Constant
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Project Tree Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
          {activeProject && (() => {
            const showFormulasFolder = activeWorkflowStep === 1 || activeWorkflowStep === 4 || activeWorkflowStep === 5;
            const showBasesFolder = activeWorkflowStep === 1 || activeWorkflowStep === 3 || activeWorkflowStep === 5;
            const showConceptsFolder = activeWorkflowStep === 1 || activeWorkflowStep === 2 || activeWorkflowStep === 5;
            
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.78rem' }}>
                
                {/* Project Node */}
                <div style={{ fontWeight: 600, color: 'var(--text-main)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span style={{ color: 'var(--gold-primary)' }}>■</span>
                  <select 
                    value={selectedProjectId}
                    onChange={(e) => onSelectProject(e.target.value)}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-gold)',
                      color: 'var(--gold-primary)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '2px 4px',
                      borderRadius: '3px',
                      outline: 'none'
                    }}
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* Formulas folder */}
                {showFormulasFolder && (
                  <div style={{ marginLeft: '12px' }}>
                    <div style={{ color: 'var(--text-muted)', fontWeight: 500, marginBottom: '4px' }}>
                      └ Formulas
                    </div>
                    {blocks.filter(b => b.type === 'formula').map(b => (
                      <div 
                        key={b.id}
                        onClick={() => { onSelectBlock(b.id); onSelectPropertiesNode({ type: 'block', id: b.id }); }}
                        style={{
                          marginLeft: '12px',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          background: b.id === activeBlockId ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                          color: b.id === activeBlockId ? 'var(--gold-primary)' : 'var(--text-main)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span>{b.name}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); if (confirm(`Delete "${b.name}"?`)) onDeleteBlock(b.id); }}
                          style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Bases folder */}
                {showBasesFolder && (
                  <div style={{ marginLeft: '12px' }}>
                    <div style={{ color: 'var(--text-muted)', fontWeight: 500, marginBottom: '4px' }}>
                      └ Bases & Note Blocks
                    </div>
                    {blocks.filter(b => b.type === 'base').map(b => (
                      <div 
                        key={b.id}
                        onClick={() => { onSelectBlock(b.id); onSelectPropertiesNode({ type: 'block', id: b.id }); }}
                        style={{
                          marginLeft: '12px',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          background: b.id === activeBlockId ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                          color: b.id === activeBlockId ? 'var(--gold-primary)' : 'var(--text-main)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span>{b.name}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); if (confirm(`Delete base "${b.name}"?`)) onDeleteBlock(b.id); }}
                          style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Concepts folder */}
                {showConceptsFolder && (
                  <div style={{ marginLeft: '12px' }}>
                    <div style={{ color: 'var(--text-muted)', fontWeight: 500, marginBottom: '4px' }}>
                      └ Abstract Concepts
                    </div>
                    {concepts.map(c => (
                      <div 
                        key={c.id}
                        onClick={() => onSelectPropertiesNode({ type: 'concept', id: c.id })}
                        style={{
                          marginLeft: '12px',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          background: selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === c.id ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                          color: selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === c.id ? 'var(--gold-primary)' : 'var(--text-main)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span>{c.name}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); if (confirm(`Delete concept "${c.name}"?`)) onDeleteConcept(c.id); }}
                          style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Constants folder */}
                {activeProject.constants && activeProject.constants.length > 0 && (
                  <div style={{ marginLeft: '12px' }}>
                    <div style={{ color: 'var(--text-muted)', fontWeight: 500, marginBottom: '4px' }}>
                      └ Global Constants
                    </div>
                    {activeProject.constants.map((c: any) => (
                      <div 
                        key={c.id}
                        onClick={() => onSelectPropertiesNode({ type: 'constant', id: c.id })}
                        style={{
                          marginLeft: '12px',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          background: selectedPropertiesNode?.type === 'constant' && selectedPropertiesNode?.id === c.id ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                          color: selectedPropertiesNode?.type === 'constant' && selectedPropertiesNode?.id === c.id ? 'var(--gold-primary)' : 'var(--text-main)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span>{c.name}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); if (confirm(`Delete constant "${c.name}"?`)) onDeleteConstant(c.id); }}
                          style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            );
          })()}
        </div>
      </div>

      {/* SECTION 2: BRIEF & SPECIFICATIONS (Bottom Half) */}
      <div style={{ flex: 1.3, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {/* Brief & Specifications Title */}
        <div style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.25)', borderBottom: '1px solid var(--border-subtle)' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Brief & Specifications
          </span>
        </div>

        {/* Properties Grid Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {resolvedPropertyContent ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              
              {/* Properties Grid Table */}
              <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-subtle)', borderRadius: '4px', overflow: 'hidden' }}>
                
                {/* Row 1: Node type description */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                  <div style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Selected Component</div>
                  <div style={{ color: 'var(--gold-primary)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.72rem' }}>
                    {resolvedPropertyContent.type}
                  </div>
                </div>

                {/* If selected is a Project */}
                {resolvedPropertyContent.type === 'project' && (() => {
                  const proj = resolvedPropertyContent.data as any;
                  return (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Project Name</div>
                        <div style={{ color: 'var(--gold-primary)', fontWeight: 600 }}>{proj.name}</div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Formulas</div>
                        <div>{proj.blocks?.filter((b: any) => b.type === 'formula').length || 0}</div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Bases</div>
                        <div>{proj.blocks?.filter((b: any) => b.type === 'base').length || 0}</div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Concepts</div>
                        <div>{proj.concepts?.length || 0}</div>
                      </div>
                    </>
                  );
                })()}

                {/* If selected is a Formula/Base Block */}
                {resolvedPropertyContent.type === 'block' && (() => {
                  const block = resolvedPropertyContent.data as ScentBlock;
                  return (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Block Name</div>
                        <input
                          type="text"
                          defaultValue={block.name}
                          onBlur={(e) => {
                            const val = e.target.value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
                            if (val && val !== block.name) onUpdateBlock(block.id, { name: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>

                      {block.type === 'formula' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                          <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>
                            Target Weight (g)
                            <HelpTooltip term="target" />
                          </div>
                          <input
                            type="text"
                            defaultValue={block.targetWeight || '10'}
                            onBlur={(e) => {
                              const val = parseFloat(e.target.value) || 10;
                              if (val !== block.targetWeight) onUpdateBlock(block.id, { targetWeight: val });
                            }}
                            style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                          />
                        </div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Description Notes</div>
                        <textarea
                          defaultValue={block.docstring || ''}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (block.docstring || '')) onUpdateBlock(block.id, { docstring: val });
                          }}
                          placeholder="@vibe sparkling rose chypre"
                          style={{ width: '100%', height: '50px', padding: '2px 4px', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}
                        />
                      </div>
                    </>
                  );
                })()}

                {/* If selected is a Concept */}
                {resolvedPropertyContent.type === 'concept' && (() => {
                  const con = resolvedPropertyContent.data as ScentConcept;
                  return (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Concept Name</div>
                        <input
                          type="text"
                          defaultValue={con.name}
                          onBlur={(e) => {
                            const val = e.target.value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
                            if (val && val !== con.name) onUpdateConcept(con.id, { name: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Default Material</div>
                        <input
                          type="text"
                          defaultValue={con.defaultValue}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== con.defaultValue) onUpdateConcept(con.id, { defaultValue: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Vibe / Description</div>
                        <input
                          type="text"
                          defaultValue={con.docstring?.replace('@vibe ', '') || ''}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            const docVal = val ? `@vibe ${val}` : undefined;
                            if (docVal !== con.docstring) onUpdateConcept(con.id, { docstring: docVal });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                    </>
                  );
                })()}

                {/* If selected is a Constant */}
                {resolvedPropertyContent.type === 'constant' && (() => {
                  const constant = resolvedPropertyContent.data as ScentConstant;
                  return (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Constant Name</div>
                        <input
                          type="text"
                          defaultValue={constant.name}
                          onBlur={(e) => {
                            const val = e.target.value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
                            if (val && val !== constant.name) onUpdateConstant(constant.id, { name: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Value</div>
                        <input
                          type="text"
                          defaultValue={constant.value}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== constant.value) onUpdateConstant(constant.id, { value: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                    </>
                  );
                })()}

                {/* If selected is a Formula Row Line */}
                {resolvedPropertyContent.type === 'line' && (() => {
                  const line = resolvedPropertyContent.data as any;
                  const bId = resolvedPropertyContent.blockId;
                  return (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Material Name</div>
                        <input
                          type="text"
                          defaultValue={line.name}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val && val !== line.name && bId) onUpdateLine(bId, line.id, { name: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>
                          Amount Expression
                          <HelpTooltip term="amountExpr" />
                        </div>
                        <input
                          type="text"
                          defaultValue={line.amountExpr}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== line.amountExpr && bId) onUpdateLine(bId, line.id, { amountExpr: val });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', padding: '6px' }}>
                        <div style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>Supplier</div>
                        <input
                          type="text"
                          defaultValue={line.supplier || ''}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (bId) onUpdateLine(bId, line.id, { supplier: val || undefined });
                          }}
                          style={{ width: '100%', padding: '2px 4px', fontSize: '0.75rem' }}
                        />
                      </div>
                    </>
                  );
                })()}

              </div>

              {/* Extra block-related tools (Bindings / Safety Limits) listed under properties */}
              {resolvedPropertyContent.type === 'block' && (() => {
                const block = resolvedPropertyContent.data as ScentBlock;

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
                    
                    {block.type === 'formula' && (
                      <>
                        {/* Concept Mappings sub-grid */}
                        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: '4px', background: 'rgba(0,0,0,0.1)' }}>
                          <div style={{ padding: '6px 8px', background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase' }}>
                            Active Concept Bindings
                            <HelpTooltip term="binding" />
                          </div>
                          
                          <div style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {(block.binds || []).map(b => (
                              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', background: 'rgba(255,255,255,0.01)', padding: '4px', borderRadius: '2px' }}>
                                <span><strong>{b.conceptName}</strong> ➔ {b.targetName} {b.strength ? `(${b.strength})` : ''}</span>
                                <button onClick={() => onDeleteBind(block.id, b.id)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}>×</button>
                              </div>
                            ))}

                            {/* Add bind inline properties form */}
                            <form onSubmit={handleCreateBind} style={{ display: 'flex', gap: '3px', marginTop: '4px' }}>
                              <select value={bindConcept} onChange={(e) => setBindConcept(e.target.value)} style={{ flex: 1, padding: '2px', fontSize: '0.7rem' }}>
                                <option value="">Concept</option>
                                {concepts.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                              </select>
                              <input type="text" placeholder="Target" value={bindTarget} onChange={(e) => setBindTarget(e.target.value)} list="prop-bind-target" style={{ flex: 1, padding: '2px', fontSize: '0.7rem' }} />
                              <datalist id="prop-bind-target">
                                {bindingTargets.map(t => <option key={t} value={t} />)}
                              </datalist>
                              <input type="text" placeholder="Str" value={bindStrength} onChange={(e) => setBindStrength(e.target.value)} style={{ width: '35px', padding: '2px', fontSize: '0.7rem' }} />
                              <button type="submit" style={{ padding: '2px 4px', fontSize: '0.7rem' }} className="primary">+</button>
                            </form>
                          </div>
                        </div>

                        {/* Safety Limits sub-grid */}
                        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: '4px', background: 'rgba(0,0,0,0.1)' }}>
                          <div style={{ padding: '6px 8px', background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase' }}>
                            Safety & Ratio Limits
                            <HelpTooltip term="limit" />
                          </div>
                          
                          <div style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {(block.limits || []).map(lim => (
                              <div key={lim.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', background: 'rgba(255,255,255,0.01)', padding: '4px', borderRadius: '2px' }}>
                                <span><strong>{lim.materialName.split(':').join(' : ')}</strong> {lim.operator} {lim.value}</span>
                                <button onClick={() => onDeleteLimit(block.id, lim.id)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}>×</button>
                              </div>
                            ))}

                            {/* Add limit inline properties form */}
                            <form onSubmit={handleCreateLimit} style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                              <div style={{ display: 'flex', gap: '3px' }}>
                                <select value={limitType} onChange={(e) => setLimitType(e.target.value as 'single' | 'ratio')} style={{ padding: '2px', fontSize: '0.7rem' }}>
                                  <option value="single">Single</option>
                                  <option value="ratio">Ratio</option>
                                </select>
                                <input type="text" placeholder={limitType === 'single' ? "Material" : "Mat A"} value={limitA} onChange={(e) => setLimitA(e.target.value)} list="prop-bind-target" style={{ flex: 1, padding: '2px', fontSize: '0.7rem' }} />
                                {limitType === 'ratio' && (
                                  <input type="text" placeholder="Mat B" value={limitB} onChange={(e) => setLimitB(e.target.value)} list="prop-bind-target" style={{ flex: 1, padding: '2px', fontSize: '0.7rem' }} />
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: '3px' }}>
                                <select value={limitOp} onChange={(e) => setLimitOp(e.target.value as '<=' | '>=' | '==')} style={{ padding: '2px', fontSize: '0.7rem' }}>
                                  <option value="<=">&lt;=</option>
                                  <option value=">=">&gt;=</option>
                                  <option value="==">==</option>
                                </select>
                                <input type="text" placeholder="Val (e.g. 0.05%)" value={limitVal} onChange={(e) => setLimitVal(e.target.value)} style={{ flex: 1, padding: '2px', fontSize: '0.7rem' }} />
                                <button type="submit" style={{ padding: '2px 8px', fontSize: '0.7rem' }} className="primary">Add Limit</button>
                              </div>
                            </form>
                          </div>
                        </div>
                      </>
                    )}

                    {/* Active Olfactory Relationships sub-grid */}
                    <div style={{ border: '1px solid var(--border-subtle)', borderRadius: '4px', background: 'rgba(0,0,0,0.1)' }}>
                      <div style={{ padding: '6px 8px', background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase' }}>
                        Olfactory Relationships
                        <HelpTooltip term="relationship" />
                      </div>
                      
                      <div style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {(block.relationships || []).map(rel => (
                          <div key={rel.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', background: 'rgba(255,255,255,0.01)', padding: '4px', borderRadius: '2px' }}>
                            <span><strong>{rel.sourceName}</strong> ➔ {rel.targetName} <span style={{ color: 'var(--gold-primary)', fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase' }}>{rel.type}</span></span>
                            <button 
                              onClick={() => {
                                onUpdateBlock(block.id, {
                                  relationships: (block.relationships || []).filter(r => r.id !== rel.id)
                                });
                              }} 
                              style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        {(block.relationships || []).length === 0 && (
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No relationships defined.</span>
                        )}
                      </div>
                    </div>

                  </div>
                );
              })()}

            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Select a Formulation Portfolio item to view details.
            </div>
          )}
        </div>

      </div>

      {/* Inline Concept Form overlay */}
      {showConceptForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
          <div className="glass-panel" style={{ width: '360px', border: '1px solid var(--border-gold)', boxShadow: 'var(--gold-glow-strong)', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(212, 175, 55, 0.2)', paddingBottom: '6px' }}>
              <span style={{ color: 'var(--gold-primary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Create Concept</span>
              <button onClick={() => setShowConceptForm(false)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>×</button>
            </div>
            
            <form onSubmit={handleCreateConcept} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text"
                placeholder="Concept Name (e.g. AmberVibe)"
                value={newConceptName}
                onChange={(e) => setNewConceptName(e.target.value)}
                required
                style={{ width: '100%', padding: '6px' }}
              />
              <input
                type="text"
                placeholder="Description / Vibe notes"
                value={newConceptVibe}
                onChange={(e) => setNewConceptVibe(e.target.value)}
                style={{ width: '100%', padding: '6px' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowConceptForm(false)} style={{ padding: '4px 10px' }}>Cancel</button>
                <button type="submit" className="primary" style={{ padding: '4px 12px' }}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
