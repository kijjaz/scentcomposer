import { useState, useMemo } from 'react';
import type { RawMaterial, ScentBlock, ScentConcept } from '../types';

interface ToolboxPanelProps {
  rawMaterials: RawMaterial[];
  blocks: ScentBlock[];
  concepts: ScentConcept[];
  activeBlockId: string | null;
  onAddIngredient: (name: string, type: 'RM' | 'Base' | 'Concept', supplier?: string) => void;
  selectedSuppliers: string[];
  onToggleSupplier: (supplier: string) => void;
  onClearSuppliers: () => void;
  onClose?: () => void;
}

export function ToolboxPanel({
  rawMaterials,
  blocks,
  concepts,
  activeBlockId,
  onAddIngredient,
  selectedSuppliers,
  onToggleSupplier,
  onClearSuppliers,
  onClose
}: ToolboxPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showSupplierFilter, setShowSupplierFilter] = useState(false);
  const [activeTab, setActiveTab] = useState<'materials' | 'concepts' | 'bases'>('materials');

  // Supplier list extraction
  const allSuppliers = useMemo(() => {
    const set = new Set<string>(['PerfumersWorld', 'Fraterworks', "Users' Created", 'Other/Unknown']);
    rawMaterials.forEach(rm => {
      if (rm.id && !rm.id.startsWith("default_") && rm.supplier && rm.supplier.trim()) {
        set.add(rm.supplier.trim());
      }
    });
    return Array.from(set).sort();
  }, [rawMaterials]);

  // Whitelist filtering
  const filteredRMs = useMemo(() => {
    if (selectedSuppliers.length === 0) return [];
    return rawMaterials.filter(rm => {
      const sup = rm.supplier || 'Other/Unknown';
      return selectedSuppliers.includes(sup);
    });
  }, [rawMaterials, selectedSuppliers]);

  // Search filter
  const materialResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return filteredRMs.slice(0, 50);

    const queryWords = q.split(/\s+/).filter(Boolean);
    return filteredRMs.filter(rm => {
      const lowerName = rm.name.toLowerCase();
      const lowerCas = rm.casNumber ? rm.casNumber.toLowerCase() : '';
      const lowerNotes = rm.notes ? rm.notes.toLowerCase() : '';
      return queryWords.every(word => 
        lowerName.includes(word) || 
        lowerCas.includes(word) || 
        lowerNotes.includes(word)
      );
    });
  }, [filteredRMs, searchQuery]);

  const conceptResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return concepts;
    return concepts.filter(c => c.name.toLowerCase().includes(q));
  }, [concepts, searchQuery]);

  const baseResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const bases = blocks.filter(b => b.type === 'base');
    if (!q) return bases;
    return bases.filter(b => b.name.toLowerCase().includes(q));
  }, [blocks, searchQuery]);

  return (
    <div className="panel-column glass-panel toolbox-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Title Header */}
      <div style={{ padding: '10px 12px', background: 'rgba(0,0,0,0.25)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Raw Materials Catalog
        </span>
        {onClose && (
          <button 
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '0.9rem', cursor: 'pointer' }}
          >
            ×
          </button>
        )}
      </div>

      {/* Sub-Tabs: Raw Materials, Concepts, Bases */}
      <div style={{ display: 'flex', background: 'rgba(0,0,0,0.1)', borderBottom: '1px solid var(--border-subtle)' }}>
        <button
          onClick={() => setActiveTab('materials')}
          style={{
            flex: 1,
            padding: '8px 0',
            fontSize: '0.7rem',
            border: 'none',
            background: activeTab === 'materials' ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
            color: activeTab === 'materials' ? 'var(--gold-primary)' : 'var(--text-muted)',
            cursor: 'pointer'
          }}
        >
          Raw Materials
        </button>
        <button
          onClick={() => setActiveTab('concepts')}
          style={{
            flex: 1,
            padding: '8px 0',
            fontSize: '0.7rem',
            border: 'none',
            background: activeTab === 'concepts' ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
            color: activeTab === 'concepts' ? 'var(--gold-primary)' : 'var(--text-muted)',
            cursor: 'pointer'
          }}
        >
          Concepts
        </button>
        <button
          onClick={() => setActiveTab('bases')}
          style={{
            flex: 1,
            padding: '8px 0',
            fontSize: '0.7rem',
            border: 'none',
            background: activeTab === 'bases' ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
            color: activeTab === 'bases' ? 'var(--gold-primary)' : 'var(--text-muted)',
            cursor: 'pointer'
          }}
        >
          Bases
        </button>
      </div>

      {/* Search Input Box */}
      <div style={{ padding: '8px', display: 'flex', gap: '4px', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
        <input
          type="text"
          placeholder={`Search ${activeTab}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: 1, padding: '4px 8px', fontSize: '0.78rem' }}
        />
        {activeTab === 'materials' && (
          <button
            onClick={() => setShowSupplierFilter(!showSupplierFilter)}
            style={{
              padding: '4px 8px',
              fontSize: '0.72rem',
              borderColor: selectedSuppliers.length > 0 ? 'var(--gold-primary)' : 'var(--border-subtle)',
              color: selectedSuppliers.length > 0 ? 'var(--gold-primary)' : 'var(--text-main)'
            }}
          >
            Suppliers
          </button>
        )}
      </div>

      {/* Supplier Checklist Drawer */}
      {activeTab === 'materials' && showSupplierFilter && (
        <div style={{ margin: '0 8px 8px 8px', padding: '8px', border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.15)', maxHeight: '120px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>Suppliers</span>
            {selectedSuppliers.length > 0 && (
              <button onClick={onClearSuppliers} style={{ padding: 0, border: 'none', background: 'transparent', color: 'var(--red-accent)', fontSize: '0.65rem' }}>
                Clear
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {allSuppliers.map(sup => (
              <label key={sup} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: selectedSuppliers.includes(sup) ? 'var(--gold-primary)' : 'var(--text-muted)', cursor: 'pointer' }}>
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

      {/* Toolbox Items List Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        
        {activeTab === 'materials' && materialResults.map(rm => (
          <div 
            key={rm.id} 
            style={{
              padding: '6px 8px',
              background: 'rgba(255,255,255,0.01)',
              border: '1px solid rgba(255,255,255,0.03)',
              borderRadius: '4px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem'
            }}
          >
            <div style={{ overflow: 'hidden', marginRight: '6px' }}>
              <div style={{ color: 'var(--text-main)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {rm.name}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                {rm.supplier} {rm.pricePerGram ? `• $${rm.pricePerGram.toFixed(3)}/g` : ''}
              </div>
            </div>
            <button
              disabled={!activeBlockId}
              onClick={() => onAddIngredient(rm.name, 'RM', rm.supplier)}
              style={{ padding: '2px 6px', fontSize: '0.72rem' }}
              title="Add component to formulation"
            >
              +
            </button>
          </div>
        ))}

        {activeTab === 'concepts' && conceptResults.map(c => (
          <div 
            key={c.id} 
            style={{
              padding: '6px 8px',
              background: 'rgba(255,255,255,0.01)',
              border: '1px dashed rgba(212, 175, 55, 0.2)',
              borderRadius: '4px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem'
            }}
          >
            <div style={{ overflow: 'hidden', marginRight: '6px' }}>
              <div style={{ color: 'var(--gold-primary)', fontWeight: 600 }}>{c.name}</div>
              {c.docstring && (
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  {c.docstring.replace('@vibe ', '')}
                </div>
              )}
            </div>
            <button
              disabled={!activeBlockId}
              onClick={() => onAddIngredient(c.name, 'Concept')}
              style={{ padding: '2px 6px', fontSize: '0.72rem' }}
              title="Add concept placeholder"
            >
              +
            </button>
          </div>
        ))}

        {activeTab === 'bases' && baseResults.map(b => (
          <div 
            key={b.id} 
            style={{
              padding: '6px 8px',
              background: 'rgba(212, 175, 55, 0.05)',
              border: '1px solid rgba(212, 175, 55, 0.15)',
              borderRadius: '4px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem'
            }}
          >
            <div style={{ overflow: 'hidden', marginRight: '6px' }}>
              <div style={{ color: 'var(--text-main)', fontWeight: 500 }}>{b.name}</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                Reusable Base Block
              </div>
            </div>
            <button
              disabled={!activeBlockId}
              onClick={() => onAddIngredient(b.name, 'Base')}
              style={{ padding: '2px 6px', fontSize: '0.72rem' }}
              title="Add reusable sub-base"
            >
              +
            </button>
          </div>
        ))}

        {activeTab === 'materials' && materialResults.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            No materials match search.
          </div>
        )}
        {activeTab === 'concepts' && conceptResults.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            No concepts declared yet.
          </div>
        )}
        {activeTab === 'bases' && baseResults.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            No base note blocks found in project.
          </div>
        )}

      </div>
    </div>
  );
}
