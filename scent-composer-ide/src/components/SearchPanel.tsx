import { useState, useMemo } from 'react';
import type { RawMaterial, ScentBlock, ScentConcept } from '../types';

interface SearchPanelProps {
  rawMaterials: RawMaterial[];
  blocks: ScentBlock[];
  concepts: ScentConcept[];
  activeBlockId: string | null;
  onAddIngredient: (name: string, type: 'RM' | 'Base' | 'Concept', supplier?: string) => void;
  onAddConcept: (name: string, doc?: string) => void;
  onDeleteConcept: (id: string) => void;
  
  onSelectBlock: (id: string) => void;
  onAddBlock: (type: 'base' | 'formula') => void;
  onDeleteBlock: (id: string) => void;
  selectedSuppliers: string[];
  onToggleSupplier: (supplier: string) => void;
  onClearSuppliers: () => void;
  
  // Projects props
  projects: any[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  onAddProject: () => void;
  onDeleteProject: (id: string) => void;
  
  onCollapse?: () => void;
}

export function SearchPanel({
  rawMaterials,
  blocks,
  concepts,
  activeBlockId,
  onAddIngredient,
  onAddConcept,
  onDeleteConcept,
  onSelectBlock,
  onAddBlock,
  onDeleteBlock,
  selectedSuppliers,
  onToggleSupplier,
  onClearSuppliers,
  projects,
  selectedProjectId,
  onSelectProject,
  onAddProject,
  onDeleteProject,
  onCollapse
}: SearchPanelProps) {
  const [activeTab, setActiveTab] = useState<'explorer' | 'library'>('explorer');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSupplierFilter, setShowSupplierFilter] = useState(false);
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  // Concept Modal State
  const [showConceptModal, setShowConceptModal] = useState(false);
  const [newConceptName, setNewConceptName] = useState('');
  const [newConceptVibe, setNewConceptVibe] = useState('');

  // Whitelist database/custom suppliers only
  const allSuppliers = useMemo(() => {
    const set = new Set<string>(['PerfumersWorld', 'Fraterworks', "Users' Created", 'Other/Unknown']);
    rawMaterials.forEach(rm => {
      if (rm.id && !rm.id.startsWith("default_") && rm.supplier && rm.supplier.trim()) {
        set.add(rm.supplier.trim());
      }
    });
    return Array.from(set).sort();
  }, [rawMaterials]);

  // Whitelist filter for raw materials search
  const filteredRMs = useMemo(() => {
    if (selectedSuppliers.length === 0) return [];
    return rawMaterials.filter(rm => {
      const sup = rm.supplier || 'Other/Unknown';
      return selectedSuppliers.includes(sup);
    });
  }, [rawMaterials, selectedSuppliers]);

  // Search filter for Raw Materials tab
  const materialResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const defaultBases = blocks
      .filter(b => b.type === 'base')
      .map(b => ({
        name: b.name,
        type: 'Base' as const,
        supplier: 'Base',
        details: b.docstring || 'Custom sub-formula'
      }));

    if (!q) {
      const defaultRMs = filteredRMs.slice(0, 50).map(rm => {
        const priceStr = rm.pricePerGram ? ` | $${rm.pricePerGram.toFixed(3)}/g` : '';
        return {
          name: rm.name,
          type: 'RM' as const,
          supplier: rm.supplier || 'Other/Unknown',
          details: `${rm.casNumber ? `CAS: ${rm.casNumber}` : (rm.notes || '')}${priceStr}`
        };
      });
      return [...defaultBases, ...defaultRMs];
    }

    const queryWords = q.split(/\s+/).filter(Boolean);
    const getScore = (name: string) => {
      const lowerName = name.toLowerCase();
      if (lowerName === q) return 100;
      if (lowerName.startsWith(q)) return 90;
      return 10;
    };

    const rmResults = filteredRMs
      .filter(rm => {
        const lowerName = rm.name.toLowerCase();
        const lowerCas = rm.casNumber ? rm.casNumber.toLowerCase() : '';
        const lowerNotes = rm.notes ? rm.notes.toLowerCase() : '';
        return queryWords.every(word => 
          lowerName.includes(word) || 
          lowerCas.includes(word) || 
          lowerNotes.includes(word)
        );
      })
      .map(rm => {
        const priceStr = rm.pricePerGram ? ` | $${rm.pricePerGram.toFixed(3)}/g` : '';
        return {
          name: rm.name,
          type: 'RM' as const,
          supplier: rm.supplier || 'Other/Unknown',
          details: `${rm.casNumber ? `CAS: ${rm.casNumber}` : (rm.notes || '')}${priceStr}`,
          score: getScore(rm.name)
        };
      });

    const baseResults = defaultBases
      .filter(b => {
        const lowerName = b.name.toLowerCase();
        return queryWords.every(word => lowerName.includes(word));
      })
      .map(b => ({
        ...b,
        score: getScore(b.name)
      }));

    const combined = [...baseResults, ...rmResults];
    combined.sort((a, b) => (b.score || 0) - (a.score || 0));

    return combined.map(item => ({
      name: item.name,
      type: item.type,
      supplier: item.supplier,
      details: item.details
    }));
  }, [filteredRMs, blocks, searchQuery]);

  const handleCreateConcept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConceptName.trim()) return;
    const cleanName = newConceptName.replace(/[^a-zA-Z0-9_-]/g, '');
    const docstring = newConceptVibe.trim() ? `@vibe ${newConceptVibe.trim()}` : undefined;
    onAddConcept(cleanName, docstring);
    setNewConceptName('');
    setNewConceptVibe('');
    setShowConceptModal(false);
  };

  const activeProjectName = useMemo(() => {
    return projects.find(p => p.id === selectedProjectId)?.name || 'Select Project';
  }, [projects, selectedProjectId]);

  return (
    <div className="panel-column glass-panel">
      {/* Sidebar Sub-Tabs */}
      <div className="tabs-header" style={{ background: 'rgba(0, 0, 0, 0.1)', display: 'flex', alignItems: 'center' }}>
        <button 
          className={`tab-btn ${activeTab === 'explorer' ? 'active' : ''}`}
          style={{ flex: 1, padding: '10px 0', textAlign: 'center', fontSize: '0.75rem' }}
          onClick={() => { setActiveTab('explorer'); setSearchQuery(''); }}
        >
          Workspace
        </button>
        <button 
          className={`tab-btn ${activeTab === 'library' ? 'active' : ''}`}
          style={{ flex: 1, padding: '10px 0', textAlign: 'center', fontSize: '0.75rem' }}
          onClick={() => { setActiveTab('library'); setSearchQuery(''); }}
        >
          Raw Library
        </button>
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
      </div>

      {/* Explorer Tab Content */}
      {activeTab === 'explorer' && (
        <div className="panel-content" style={{ padding: '12px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Project Management Header Section */}
          <div style={{ display: 'flex', gap: '8px', position: 'relative', width: '100%', alignItems: 'center' }}>
            <div style={{ flex: 1, fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              Active Project
            </div>
            
            <button 
              onClick={() => setShowProjectMenu(!showProjectMenu)}
              style={{
                fontSize: '0.8rem',
                borderColor: 'var(--border-gold)',
                color: 'var(--gold-primary)',
                padding: '4px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {activeProjectName}
            </button>

            {showProjectMenu && (
              <div style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '6px',
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: 'var(--border-radius-sm)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.8)',
                zIndex: 100,
                width: '200px',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ padding: '8px 12px', fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  Switch Workspace
                </div>
                {projects.map(p => (
                  <button 
                    key={p.id}
                    onClick={() => { onSelectProject(p.id); setShowProjectMenu(false); }}
                    style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', color: p.id === selectedProjectId ? 'var(--gold-primary)' : 'var(--text-main)' }}
                  >
                    {p.name}
                  </button>
                ))}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column' }}>
                  <button 
                    onClick={() => { onAddProject(); setShowProjectMenu(false); }}
                    style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', color: 'var(--gold-primary)' }}
                  >
                    + New Project
                  </button>
                  <button 
                    onClick={() => { onDeleteProject(selectedProjectId); setShowProjectMenu(false); }}
                    style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left', color: 'var(--red-accent)' }}
                  >
                    Delete Project
                  </button>
                </div>
              </div>
            )}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '4px 0' }} />

          {/* Formulas & Bases Tree Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Formulas & Bases
              </span>
              
              <button 
                onClick={() => setShowAddMenu(!showAddMenu)}
                style={{ padding: '2px 8px', fontSize: '0.75rem', borderColor: 'var(--border-gold)', color: 'var(--gold-primary)' }}
              >
                Add Node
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
                  width: '160px',
                  display: 'flex',
                  flexDirection: 'column'
                }}>
                  <button 
                    onClick={() => { onAddBlock('formula'); setShowAddMenu(false); }}
                    style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left' }}
                  >
                    New Formula
                  </button>
                  <button 
                    onClick={() => { onAddBlock('base'); setShowAddMenu(false); }}
                    style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left' }}
                  >
                    New Base Block
                  </button>
                  <button 
                    onClick={() => { setShowConceptModal(true); setShowAddMenu(false); }}
                    style={{ border: 'none', background: 'transparent', width: '100%', padding: '8px 12px', justifyContent: 'flex-start', borderRadius: 0, textAlign: 'left' }}
                  >
                    New Concept
                  </button>
                </div>
              )}
            </div>

            {/* Blocks tree listing */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {blocks.map(b => (
                <div 
                  key={b.id}
                  onClick={() => onSelectBlock(b.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: b.id === activeBlockId ? 'rgba(212, 175, 55, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                    border: b.id === activeBlockId ? '1px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                    transition: 'var(--transition-smooth)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                    <span style={{
                      fontSize: '0.55rem',
                      fontWeight: 700,
                      padding: '1px 4px',
                      borderRadius: '2px',
                      background: b.type === 'formula' ? 'var(--gold-primary)' : 'rgba(255, 255, 255, 0.08)',
                      color: b.type === 'formula' ? 'var(--text-inverse)' : 'var(--text-muted)',
                      textTransform: 'uppercase'
                    }}>
                      {b.type === 'formula' ? 'Form' : 'Base'}
                    </span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 500, color: b.id === activeBlockId ? 'var(--gold-primary)' : 'var(--text-main)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {b.name}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Delete block "${b.name}"?`)) {
                        onDeleteBlock(b.id);
                      }
                    }}
                    style={{ border: 'none', background: 'transparent', padding: '2px', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    ×
                  </button>
                </div>
              ))}
              {blocks.length === 0 && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '12px' }}>
                  No formulas or bases found. Click Add Node.
                </span>
              )}
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '4px 0' }} />

          {/* Concepts Tree Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Abstract Concepts
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {concepts.map(c => (
                <div 
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 10px',
                    borderRadius: '4px',
                    background: 'rgba(255, 255, 255, 0.01)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1, marginRight: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '1px 4px', borderRadius: '2px', border: '1px dashed var(--border-gold)', color: 'var(--gold-primary)' }}>
                        Concept
                      </span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-main)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {c.name}
                      </span>
                    </div>
                    {c.docstring && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', marginTop: '2px' }}>
                        {c.docstring.replace('@vibe ', '')}
                      </span>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      disabled={!activeBlockId}
                      onClick={() => onAddIngredient(c.name, 'Concept')}
                      title="Add to active block"
                      style={{ padding: '3px 6px', borderRadius: '3px' }}
                    >
                      +
                    </button>
                    <button
                      onClick={() => onDeleteConcept(c.id)}
                      style={{ border: 'none', background: 'transparent', padding: '2px', color: 'var(--text-muted)' }}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
              {concepts.length === 0 && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '12px' }}>
                  No abstract concepts defined.
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Library Tab Content */}
      {activeTab === 'library' && (
        <div className="panel-content" style={{ padding: '12px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Search Inputs */}
          <div style={{ display: 'flex', gap: '6px' }}>
            <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Search material or base..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', paddingLeft: '32px' }}
              />
              <span style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </span>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: '8px', border: 'none', background: 'transparent', color: 'var(--text-muted)' }}
                >
                  ×
                </button>
              )}
            </div>

            <button 
              onClick={() => setShowSupplierFilter(!showSupplierFilter)}
              style={{
                borderColor: selectedSuppliers.length > 0 ? 'var(--gold-primary)' : 'var(--border-subtle)',
                color: selectedSuppliers.length > 0 ? 'var(--gold-primary)' : 'var(--text-main)'
              }}
            >
              Filter
            </button>
          </div>

          {/* Collapsible Supplierwhitelists */}
          {showSupplierFilter && (
            <div style={{ padding: '10px', borderRadius: '4px', border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.15)', maxHeight: '140px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)' }}>Whitelisted Suppliers</span>
                {selectedSuppliers.length > 0 && (
                  <button onClick={onClearSuppliers} style={{ padding: 0, border: 'none', background: 'transparent', color: 'var(--red-accent)', fontSize: '0.7rem' }}>
                    Clear
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {allSuppliers.map(sup => (
                  <label key={sup} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: selectedSuppliers.includes(sup) ? 'var(--gold-primary)' : 'var(--text-muted)', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={selectedSuppliers.includes(sup)}
                      onChange={() => onToggleSupplier(sup)}
                      style={{ accentColor: 'var(--gold-primary)' }}
                    />
                    {sup}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Search Result List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {materialResults.map((item, idx) => (
              <div 
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: '4px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div style={{ flex: 1, marginRight: '8px', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                    <span style={{ 
                      fontSize: '0.55rem', 
                      fontWeight: 700, 
                      padding: '1px 4px', 
                      borderRadius: '2px',
                      background: item.type === 'Base' ? 'rgba(212, 175, 55, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                      color: item.type === 'Base' ? 'var(--gold-primary)' : 'var(--text-muted)',
                      border: item.type === 'Base' ? '1px solid var(--border-gold)' : 'none',
                      textTransform: 'uppercase'
                    }}>
                      {item.type}
                    </span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-main)' }}>
                      {item.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <span>{item.supplier}</span>
                    {item.details && <span style={{ opacity: 0.6 }}>• {item.details}</span>}
                  </div>
                </div>

                <button
                  disabled={!activeBlockId}
                  onClick={() => onAddIngredient(item.name, item.type, item.supplier !== 'Base' ? item.supplier : undefined)}
                  style={{ padding: '4px 8px' }}
                >
                  +
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Concept Form Modal Overlay */}
      {showConceptModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
          <div className="glass-panel" style={{ width: '400px', border: '1px solid var(--border-gold)', boxShadow: 'var(--gold-glow-strong)', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(212, 175, 55, 0.2)', paddingBottom: '8px' }}>
              <h3 style={{ color: 'var(--gold-primary)', margin: 0, fontSize: '1rem', textTransform: 'uppercase' }}>Create Concept</h3>
              <button onClick={() => setShowConceptModal(false)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>×</button>
            </div>
            
            <form onSubmit={handleCreateConcept} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Concept Name</span>
                <input
                  type="text"
                  placeholder="e.g. CrispOzone"
                  value={newConceptName}
                  onChange={(e) => setNewConceptName(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Vibe / Description</span>
                <input
                  type="text"
                  placeholder="e.g. Powdery mineral sea salt texture"
                  value={newConceptVibe}
                  onChange={(e) => setNewConceptVibe(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowConceptModal(false)}>Cancel</button>
                <button type="submit" className="primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
