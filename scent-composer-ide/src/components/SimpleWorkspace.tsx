import React, { useState, useMemo, useRef } from 'react';
import type { RawMaterial } from '../types';
import { parseScentScript, compileScentScript } from '../compiler';

interface SimpleWorkspaceProps {
  rawMaterials: RawMaterial[];
}

interface DiagramNode {
  id: string;
  type: 'formula' | 'base' | 'concept' | 'rm';
  name: string;
  x: number;
  y: number;
  amountExpr: string; // parts weight expression
  targetWeight?: number; // for formula
  targetUnit?: string; // for formula
  defaultMaterial?: string; // for concept
  strengthPercent?: number; // for concept
}

interface DiagramConnection {
  id: string;
  fromId: string;
  toId: string;
}

export function SimpleWorkspace({ rawMaterials }: SimpleWorkspaceProps) {
  // Nodes state
  const [nodes, setNodes] = useState<DiagramNode[]>(() => [
    { id: 'node_f1', type: 'formula', name: 'ColoniaRosada', x: 450, y: 150, amountExpr: '100', targetWeight: 10, targetUnit: 'g' },
    { id: 'node_b1', type: 'base', name: 'FreshCitrus', x: 180, y: 80, amountExpr: '80' },
    { id: 'node_b2', type: 'base', name: 'VelvetRose', x: 180, y: 260, amountExpr: '15' },
    { id: 'node_rm1', type: 'rm', name: 'Bergamot Essential Oil from PerfumersWorld', x: 30, y: 40, amountExpr: '75' },
    { id: 'node_rm2', type: 'rm', name: 'Lemon Essential Oil from PerfumersWorld', x: 30, y: 140, amountExpr: '25' }
  ]);

  // Connections state
  const [connections, setConnections] = useState<DiagramConnection[]>(() => [
    { id: 'conn_1', fromId: 'node_rm1', toId: 'node_b1' },
    { id: 'conn_2', fromId: 'node_rm2', toId: 'node_b1' },
    { id: 'conn_3', fromId: 'node_b1', toId: 'node_f1' },
    { id: 'conn_4', fromId: 'node_b2', toId: 'node_f1' }
  ]);

  // UI state
  const [dbQuery, setDbQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Connection dragging state
  const [activeDragPort, setActiveDragPort] = useState<{ nodeId: string; portType: 'in' | 'out' } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  // Search filtered raw materials
  const filteredMaterials = useMemo(() => {
    const q = dbQuery.toLowerCase().trim();
    if (!q) return rawMaterials.slice(0, 30);
    return rawMaterials.filter(rm => rm.name.toLowerCase().includes(q)).slice(0, 50);
  }, [dbQuery, rawMaterials]);

  // Generate ChihuahuaScript code from nodes & connections
  const generatedCode = useMemo(() => {
    let script = '';
    
    // 1. Render concepts
    nodes.filter(n => n.type === 'concept').forEach(n => {
      script += `concept ${n.name} {\n`;
      script += `  default: ${n.defaultMaterial || 'Sandalwood Essential Oil from PerfumersWorld'}\n`;
      script += `  strength: ${n.strengthPercent || 100}%\n`;
      script += `}\n\n`;
    });

    // 2. Render bases
    nodes.filter(n => n.type === 'base').forEach(n => {
      script += `base ${n.name} {\n`;
      // Find all incoming connections
      const incoming = connections.filter(c => c.toId === n.id);
      incoming.forEach(conn => {
        const source = nodes.find(sn => sn.id === conn.fromId);
        if (source) {
          script += `  ${source.name} : ${source.amountExpr}\n`;
        }
      });
      script += `}\n\n`;
    });

    // 3. Render formulas
    nodes.filter(n => n.type === 'formula').forEach(n => {
      script += `formula ${n.name} {\n`;
      script += `  target: ${n.targetWeight || 10}${n.targetUnit || 'g'}\n`;
      // Find all incoming connections
      const incoming = connections.filter(c => c.toId === n.id);
      incoming.forEach(conn => {
        const source = nodes.find(sn => sn.id === conn.fromId);
        if (source) {
          script += `  ${source.name} : ${source.amountExpr}\n`;
        }
      });
      script += `}\n\n`;
    });

    return script.trim();
  }, [nodes, connections]);

  // Compile generated code in real-time
  const compileResult = useMemo(() => {
    try {
      const parsed = parseScentScript(generatedCode);
      const activeFormula = parsed.blocks.find(b => b.type === 'formula');
      if (!activeFormula) {
        return {
          unrolled: [],
          warnings: ['No formula node connected.'],
          audits: []
        };
      }
      return compileScentScript(
        parsed.blocks,
        parsed.concepts,
        parsed.constants,
        activeFormula.id,
        rawMaterials,
        [], // no external projects in simple view
        []  // no imports in simple view
      );
    } catch (e) {
      return {
        unrolled: [],
        warnings: [e instanceof Error ? e.message : 'Compilation error'],
        audits: []
      };
    }
  }, [generatedCode, rawMaterials]);

  // Compute total cost locally from unrolled ingredients list
  const totalCost = useMemo(() => {
    return compileResult.unrolled.reduce((sum, item) => sum + (item.cost || 0), 0);
  }, [compileResult.unrolled]);

  // Dragging node handler
  const handleNodeMouseDown = (nodeId: string, e: React.MouseEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) {
      return;
    }
    e.preventDefault();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    setSelectedNodeId(nodeId);
    setDraggedNodeId(nodeId);
    
    // Calculate cursor offset relative to node origin
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      setDragOffset({
        x: cursorX - node.x,
        y: cursorY - node.y
      });
    }
  };

  // Canvas Mouse Move (both for node dragging & connection dragging)
  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;
    
    setMousePos({ x: cursorX, y: cursorY });

    if (draggedNodeId) {
      setNodes(prev => prev.map(n => {
        if (n.id === draggedNodeId) {
          return {
            ...n,
            x: Math.max(10, Math.min(rect.width - 200, cursorX - dragOffset.x)),
            y: Math.max(10, Math.min(rect.height - 120, cursorY - dragOffset.y))
          };
        }
        return n;
      }));
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggedNodeId(null);
    setActiveDragPort(null);
  };

  // Connect handle drag start
  const handlePortMouseDown = (nodeId: string, portType: 'in' | 'out', e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveDragPort({ nodeId, portType });
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
  };

  // Handle release port connection
  const handlePortMouseUp = (nodeId: string, portType: 'in' | 'out', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeDragPort) return;
    
    // Check connection rules:
    // Only connect OUT port to IN port and different nodes
    if (activeDragPort.nodeId !== nodeId && activeDragPort.portType !== portType) {
      const from = activeDragPort.portType === 'out' ? activeDragPort.nodeId : nodeId;
      const to = activeDragPort.portType === 'in' ? activeDragPort.nodeId : nodeId;

      // Prevent duplicate connection
      const exists = connections.some(c => c.fromId === from && c.toId === to);
      if (!exists) {
        setConnections(prev => [...prev, {
          id: `conn_${Date.now()}`,
          fromId: from,
          toId: to
        }]);
      }
    }
    setActiveDragPort(null);
  };

  // Node modifications helpers
  const handleUpdateNode = (id: string, updates: Partial<DiagramNode>) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const handleAddFormula = () => {
    const id = `node_f_${Date.now()}`;
    const formulaCount = nodes.filter(n => n.type === 'formula').length;
    setNodes(prev => [...prev, {
      id,
      type: 'formula',
      name: `AccordFormula_${nodes.length + 1}`,
      x: 450,
      y: 150 + (formulaCount * 40) % 200,
      amountExpr: '100',
      targetWeight: 10,
      targetUnit: 'g'
    }]);
  };

  const handleAddBase = () => {
    const id = `node_b_${Date.now()}`;
    const baseCount = nodes.filter(n => n.type === 'base').length;
    setNodes(prev => [...prev, {
      id,
      type: 'base',
      name: `AccBase_${nodes.length + 1}`,
      x: 200,
      y: 150 + (baseCount * 45) % 200,
      amountExpr: '20'
    }]);
  };

  const handleAddConcept = () => {
    const id = `node_c_${Date.now()}`;
    const conceptCount = nodes.filter(n => n.type === 'concept').length;
    setNodes(prev => [...prev, {
      id,
      type: 'concept',
      name: `NoteConcept_${nodes.length + 1}`,
      x: 100,
      y: 100 + (conceptCount * 40) % 200,
      amountExpr: '10',
      defaultMaterial: 'Sandalwood Essential Oil from PerfumersWorld',
      strengthPercent: 100
    }]);
  };

  const handleAddRMNode = (rmName: string) => {
    const id = `node_rm_${Date.now()}`;
    const rmCount = nodes.filter(n => n.type === 'rm').length;
    setNodes(prev => [...prev, {
      id,
      type: 'rm',
      name: rmName,
      x: 50,
      y: 50 + (rmCount * 50) % 300,
      amountExpr: '10'
    }]);
  };

  const handleDeleteNode = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNodes(prev => prev.filter(n => n.id !== id));
    setConnections(prev => prev.filter(c => c.fromId !== id && c.toId !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  // Render SVG lines between connected nodes
  const renderedConnections = useMemo(() => {
    return connections.map(conn => {
      const fromNode = nodes.find(n => n.id === conn.fromId);
      const toNode = nodes.find(n => n.id === conn.toId);
      if (!fromNode || !toNode) return null;

      // Outputs are on the right edge of nodes (width ~180px), Inputs on the left
      const x1 = fromNode.x + 180;
      const y1 = fromNode.y + 40;
      const x2 = toNode.x;
      const y2 = toNode.y + 40;

      // Generate curved bezier line
      const dx = Math.abs(x2 - x1) * 0.5;
      const pathData = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

      return (
        <g key={conn.id}>
          <path
            d={pathData}
            fill="none"
            stroke="rgba(212, 175, 55, 0.45)"
            strokeWidth="2"
            strokeDasharray="4,4"
            className="connection-flow"
            style={{ transition: 'stroke 0.2s' }}
          />
          {/* Circular anchors */}
          <circle cx={x1} cy={y1} r="3" fill="var(--gold-primary)" />
          <circle cx={x2} cy={y2} r="3" fill="var(--gold-primary)" />
          
          {/* Delete connection click trigger */}
          <path
            d={pathData}
            fill="none"
            stroke="transparent"
            strokeWidth="10"
            cursor="pointer"
            onClick={() => {
              setConnections(prev => prev.filter(c => c.id !== conn.id));
            }}
          >
            <title>Click to remove connection</title>
          </path>
        </g>
      );
    });
  }, [connections, nodes]);

  // Render currently dragging connection line
  const activeDragLine = useMemo(() => {
    if (!activeDragPort) return null;
    const node = nodes.find(n => n.id === activeDragPort.nodeId);
    if (!node) return null;

    const x1 = activeDragPort.portType === 'out' ? node.x + 180 : node.x;
    const y1 = node.y + 40;
    const x2 = mousePos.x;
    const y2 = mousePos.y;

    const dx = Math.abs(x2 - x1) * 0.5;
    const pathData = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

    return (
      <path
        d={pathData}
        fill="none"
        stroke="var(--gold-primary)"
        strokeWidth="2"
        strokeDasharray="3,3"
      />
    );
  }, [activeDragPort, nodes, mousePos]);

  return (
    <div style={{ display: 'flex', flex: 1, overflow: 'hidden', height: 'calc(100vh - 40px)' }}>
      
      {/* 1. Left Sidebar: Database Panel */}
      <div style={{
        width: '260px',
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        padding: '12px'
      }}>
        <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--gold-primary)', textTransform: 'uppercase', marginBottom: '8px' }}>
          Raw Materials (RM) Dictionary
        </span>
        <input
          type="text"
          placeholder="Filter dictionary..."
          value={dbQuery}
          onChange={(e) => setDbQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '6px 10px',
            background: 'rgba(0,0,0,0.2)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px',
            color: 'var(--text-main)',
            fontSize: '0.75rem',
            outline: 'none',
            marginBottom: '12px'
          }}
        />
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {filteredMaterials.map(rm => (
            <div
              key={rm.name}
              onClick={() => handleAddRMNode(rm.name)}
              title="Click to add as a block node"
              style={{
                padding: '6px 8px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '3px',
                fontSize: '0.72rem',
                cursor: 'pointer',
                transition: 'background 0.15s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(212, 175, 55, 0.08)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{rm.name}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                <span>CAS: {rm.casNumber}</span>
                <span>${rm.pricePerGram.toFixed(2)}/g</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Center: Block Diagram Canvas */}
      <div 
        ref={canvasRef}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        style={{
          flex: 1,
          background: 'radial-gradient(rgba(212, 175, 55, 0.05) 1px, transparent 1px)',
          backgroundSize: '15px 15px',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Toolbar */}
        <div style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          display: 'flex',
          gap: '8px',
          zIndex: 10
        }}>
          <button onClick={handleAddFormula} className="btn btn-gold" style={{ fontSize: '0.7rem', padding: '4px 8px' }}>+ Add Formula Node</button>
          <button onClick={handleAddBase} className="btn" style={{ fontSize: '0.7rem', padding: '4px 8px' }}>+ Add Base Node</button>
          <button onClick={handleAddConcept} className="btn" style={{ fontSize: '0.7rem', padding: '4px 8px' }}>+ Add Concept Node</button>
        </div>

        {/* SVG connection lines overlay */}
        <svg style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 1
        }}>
          {renderedConnections}
          {activeDragLine}
        </svg>

        {/* Node cards */}
        {nodes.map(n => {
          const isSelected = selectedNodeId === n.id;
          const isRM = n.type === 'rm';
          const isFormula = n.type === 'formula';
          const isConcept = n.type === 'concept';

          return (
            <div
              key={n.id}
              onMouseDown={(e) => handleNodeMouseDown(n.id, e)}
              style={{
                position: 'absolute',
                left: `${n.x}px`,
                top: `${n.y}px`,
                width: '180px',
                background: 'var(--bg-card)',
                border: isSelected ? '1px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                boxShadow: isSelected ? 'var(--gold-glow)' : '0 2px 8px rgba(0,0,0,0.4)',
                borderRadius: '4px',
                padding: '8px',
                zIndex: isSelected ? 5 : 2,
                cursor: 'move',
                userSelect: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.58rem', textTransform: 'uppercase', color: isFormula ? 'var(--gold-primary)' : isConcept ? '#c592ff' : 'var(--text-muted)' }}>
                  {n.type}
                </span>
                <button 
                  onClick={(e) => handleDeleteNode(n.id, e)}
                  style={{ border: 'none', background: 'transparent', color: '#ff453a', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}
                >
                  ×
                </button>
              </div>

              {/* Title Input / Display */}
              {isRM ? (
                <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-main)', wordBreak: 'break-word' }}>
                  {n.name}
                </div>
              ) : (
                <input
                  type="text"
                  value={n.name}
                  onChange={(e) => handleUpdateNode(n.id, { name: e.target.value })}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--text-main)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    outline: 'none',
                    width: '100%'
                  }}
                />
              )}

              {/* Parameters input fields */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                {isFormula && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>Target:</span>
                    <input
                      type="number"
                      value={n.targetWeight}
                      onChange={(e) => handleUpdateNode(n.id, { targetWeight: parseFloat(e.target.value) || 0 })}
                      style={{ width: '40px', background: 'rgba(0,0,0,0.2)', border: 'none', borderRadius: '2px', color: 'var(--gold-primary)', fontSize: '0.68rem', textAlign: 'center' }}
                    />
                    <span style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>g</span>
                  </div>
                )}

                {isConcept && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>Strength:</span>
                      <input
                        type="number"
                        value={n.strengthPercent}
                        onChange={(e) => handleUpdateNode(n.id, { strengthPercent: parseInt(e.target.value) || 100 })}
                        style={{ width: '35px', background: 'rgba(0,0,0,0.2)', border: 'none', borderRadius: '2px', color: 'var(--text-main)', fontSize: '0.68rem', textAlign: 'center' }}
                      />
                      <span style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>%</span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>Parts:</span>
                  <input
                    type="text"
                    value={n.amountExpr}
                    onChange={(e) => handleUpdateNode(n.id, { amountExpr: e.target.value })}
                    style={{ width: '65px', background: 'rgba(0,0,0,0.2)', border: 'none', borderRadius: '2px', color: 'var(--text-main)', fontSize: '0.68rem', textAlign: 'center' }}
                  />
                </div>
              </div>

              {/* Input port anchor (Left side) */}
              {!isRM && (
                <div
                  onMouseDown={(e) => handlePortMouseDown(n.id, 'in', e)}
                  onMouseUp={(e) => handlePortMouseUp(n.id, 'in', e)}
                  style={{
                    position: 'absolute',
                    left: '-6px',
                    top: '36px',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: 'var(--bg-app)',
                    border: '2px solid var(--border-gold)',
                    cursor: 'crosshair',
                    zIndex: 10
                  }}
                  title="Connect parent nodes here"
                />
              )}

              {/* Output port anchor (Right side) */}
              {!isFormula && (
                <div
                  onMouseDown={(e) => handlePortMouseDown(n.id, 'out', e)}
                  onMouseUp={(e) => handlePortMouseUp(n.id, 'out', e)}
                  style={{
                    position: 'absolute',
                    right: '-6px',
                    top: '36px',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: 'var(--bg-app)',
                    border: '2px solid var(--border-gold)',
                    cursor: 'crosshair',
                    zIndex: 10
                  }}
                  title="Drag from here to connect to parent blocks"
                />
              )}

            </div>
          );
        })}
      </div>

      {/* 3. Right Panel: ChihuahuaScript Code & Compile Output */}
      <div style={{
        width: '320px',
        borderLeft: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-card)'
      }}>
        
        {/* Code Output */}
        <div style={{ flex: 1.1, display: 'flex', flexDirection: 'column', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ padding: '8px 12px', background: 'rgba(212, 175, 55, 0.05)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', borderBottom: '1px solid var(--border-subtle)' }}>
            Real-time ChihuahuaScript Code
          </div>
          <textarea
            readOnly
            value={generatedCode}
            style={{
              flex: 1,
              background: 'rgba(0,0,0,0.15)',
              border: 'none',
              padding: '8px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              color: 'var(--text-main)',
              resize: 'none',
              outline: 'none'
            }}
          />
        </div>

        {/* Compiler sheet */}
        <div style={{ flex: 0.9, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '8px 12px', background: 'rgba(184, 115, 51, 0.05)', fontSize: '0.72rem', fontWeight: 600, color: '#b87333', borderBottom: '1px solid var(--border-subtle)' }}>
            Formula Compounding Output
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {compileResult.warnings.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px' }}>
                {compileResult.warnings.map((w, idx) => (
                  <div key={idx} style={{ padding: '6px 10px', background: 'rgba(184, 115, 51, 0.05)', border: '1px solid rgba(184, 115, 51, 0.25)', borderRadius: '3px', fontSize: '0.68rem', color: '#b87333' }}>
                    {w}
                  </div>
                ))}
              </div>
            )}

            {compileResult.unrolled.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.7rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th style={{ textAlign: 'left', padding: '4px' }}>Raw Material (RM)</th>
                    <th style={{ textAlign: 'right', padding: '4px' }}>Weight</th>
                  </tr>
                </thead>
                <tbody>
                  {compileResult.unrolled.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '4px', color: 'var(--text-main)' }}>{item.name}</td>
                      <td style={{ padding: '4px', textAlign: 'right', color: 'var(--gold-primary)', fontWeight: 600 }}>
                        {item.weight.toFixed(4)}g
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '30px' }}>
                No active compounding recipe output. Connect blocks to compile a recipe.
              </div>
            )}
          </div>
          
          {compileResult.unrolled.length > 0 && (
            <div style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.25)', borderTop: '1px solid var(--border-subtle)', fontSize: '0.68rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>Ingredients: {compileResult.unrolled.length}</span>
              <span>Cost: <strong style={{ color: 'var(--gold-primary)' }}>${totalCost.toFixed(2)}</strong></span>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
