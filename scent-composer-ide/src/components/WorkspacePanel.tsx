import { useState, useMemo, useEffect } from 'react';
import type { ScentBlock, RawMaterial, ScentConcept, CompilerResult, ScentProject, ScentConstant, ScentBind } from '../types';


interface WorkspacePanelProps {
  activeBlockId: string | null;
  blocks: ScentBlock[];
  rawMaterials: RawMaterial[];
  concepts: ScentConcept[];
  resolvedParts: { [blockId: string]: { [lineId: string]: number } };
  compilerResult: CompilerResult;
  
  onUpdateBlock: (id: string, updates: Partial<ScentBlock>) => void;
  onUpdateLine: (blockId: string, lineId: string, updates: any) => void;
  onDeleteLine: (blockId: string, lineId: string) => void;
  onAddLine: (blockId: string) => void;
  onReorderLines: (blockId: string, startIndex: number, endIndex: number) => void;
  
  // ChihuahuaScript script code bindings
  scentScriptCode: string;
  onCodeChange: (newCode: string) => void;
  onApplyCode: () => void;
  
  // Properties panel focus selector
  selectedPropertiesNode: any;
  onSelectPropertiesNode: (node: any) => void;

  // Active view tab state
  activeWorkspaceTab: 'designer' | 'code';
  onSetWorkspaceTab: (tab: 'designer' | 'code') => void;

  // Workflow integration props
  activeWorkflowStep: number;
  activeProject: ScentProject;
  onUpdateProjectBrief: (brief: string) => void;
  onUpdateProjectName: (name: string) => void;

  // Additional CRUD bindings for visual canvas
  onAddBlock?: (type: 'base' | 'formula') => void;
  onDeleteBlock?: (id: string) => void;
  onAddConcept?: (name: string, vibe?: string) => void;
  onUpdateConcept?: (id: string, updates: Partial<ScentConcept>) => void;
  onDeleteConcept?: (id: string) => void;
  onAddConstant?: (name: string, value: string) => void;
  onUpdateConstant?: (id: string, updates: Partial<ScentConstant>) => void;
  onDeleteConstant?: (id: string) => void;
  onAddBind?: (blockId: string, conceptName: string, targetName: string, strength?: string) => void;
  onUpdateBind?: (blockId: string, id: string, updates: Partial<ScentBind>) => void;
  onDeleteBind?: (blockId: string, id: string) => void;
  onAddLimit?: (blockId: string, materialName: string, operator: '<=' | '>=' | '==', value: string) => void;
  onDeleteLimit?: (blockId: string, limitId: string) => void;
  
  showToolbox: boolean;
  setShowToolbox: (show: boolean) => void;
  showConsole: boolean;
  setShowConsole: (show: boolean) => void;
}

export function WorkspacePanel({
  activeBlockId,
  blocks,
  rawMaterials,
  concepts,
  resolvedParts,
  compilerResult,
  onUpdateBlock,
  onUpdateLine,
  onDeleteLine,
  onAddLine,
  scentScriptCode,
  onCodeChange,
  onApplyCode,
  selectedPropertiesNode,
  onSelectPropertiesNode,
  activeWorkspaceTab,
  onSetWorkspaceTab,
  activeWorkflowStep,
  activeProject,
  onUpdateProjectBrief,
  onUpdateProjectName,
  showToolbox,
  setShowToolbox,
  showConsole,
  setShowConsole,
  onAddBlock,
  onDeleteBlock,
  onAddConcept,
  onDeleteConcept,
  onUpdateConstant
}: WorkspacePanelProps) {
  
  // Local state for delayed saves
  const [editingLines, setEditingLines] = useState<{ [lineId: string]: { name?: string; amountExpr?: string } }>({});

  // Local state for delayed project brief/name saves
  const [localProjectName, setLocalProjectName] = useState(activeProject?.name || '');
  const [localProjectBrief, setLocalProjectBrief] = useState(activeProject?.brief || '');

  // Toggle split view in Step 3/4
  const [localSplitView, setLocalSplitView] = useState(false);

  useEffect(() => {
    setLocalProjectName(activeProject?.name || '');
    setLocalProjectBrief(activeProject?.brief || '');
  }, [activeProject?.id]);

  // Visual Block Canvas position coordinates state
  const [positions, setPositions] = useState<{ [id: string]: { x: number; y: number } }>(() => {
    const saved = localStorage.getItem(`composer_positions_${activeProject.id}`);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    
    const pos: { [id: string]: { x: number; y: number } } = {};
    
    // Constants (left-top)
    activeProject.constants.forEach((c, idx) => {
      pos[c.id] = { x: 50, y: 50 + idx * 100 };
    });

    // Concepts (left-middle)
    activeProject.concepts.forEach((c, idx) => {
      pos[c.id] = { x: 50, y: 250 + idx * 130 };
    });

    // Imports (top-middle)
    (activeProject.imports || []).forEach((imp, idx) => {
      pos[imp.id] = { x: 300, y: 50 + idx * 100 };
    });

    // Bases (middle)
    let baseIdx = 0;
    activeProject.blocks.forEach((b) => {
      if (b.type === 'base') {
        pos[b.id] = { x: 350 + (baseIdx % 2) * 350, y: 200 + Math.floor(baseIdx / 2) * 350 };
        baseIdx++;
      }
    });

    // Formulas (right)
    let formulaIdx = 0;
    activeProject.blocks.forEach((b) => {
      if (b.type === 'formula') {
        pos[b.id] = { x: 1100, y: 100 + formulaIdx * 450 };
        formulaIdx++;
      }
    });

    return pos;
  });

  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Sync positions to local storage
  useEffect(() => {
    localStorage.setItem(`composer_positions_${activeProject.id}`, JSON.stringify(positions));
  }, [positions, activeProject.id]);

  // Reset positions when project ID changes
  useEffect(() => {
    const saved = localStorage.getItem(`composer_positions_${activeProject.id}`);
    if (saved) {
      try {
        setPositions(JSON.parse(saved));
        return;
      } catch (e) {}
    }
    
    const pos: { [id: string]: { x: number; y: number } } = {};
    activeProject.constants.forEach((c, idx) => {
      pos[c.id] = { x: 50, y: 50 + idx * 100 };
    });
    activeProject.concepts.forEach((c, idx) => {
      pos[c.id] = { x: 50, y: 250 + idx * 130 };
    });
    (activeProject.imports || []).forEach((imp, idx) => {
      pos[imp.id] = { x: 300, y: 50 + idx * 100 };
    });
    let baseIdx = 0;
    activeProject.blocks.forEach((b) => {
      if (b.type === 'base') {
        pos[b.id] = { x: 350 + (baseIdx % 2) * 350, y: 200 + Math.floor(baseIdx / 2) * 350 };
        baseIdx++;
      }
    });
    let formulaIdx = 0;
    activeProject.blocks.forEach((b) => {
      if (b.type === 'formula') {
        pos[b.id] = { x: 1100, y: 100 + formulaIdx * 450 };
        formulaIdx++;
      }
    });
    setPositions(pos);
  }, [activeProject.id]);

  // Sync positions when project changes or items are added
  useEffect(() => {
    let changed = false;
    const nextPos = { ...positions };
    
    activeProject.constants.forEach((c, idx) => {
      if (!nextPos[c.id]) {
        nextPos[c.id] = { x: 50, y: 50 + idx * 100 };
        changed = true;
      }
    });
    activeProject.concepts.forEach((c, idx) => {
      if (!nextPos[c.id]) {
        nextPos[c.id] = { x: 50, y: 250 + idx * 130 };
        changed = true;
      }
    });
    (activeProject.imports || []).forEach((imp, idx) => {
      if (!nextPos[imp.id]) {
        nextPos[imp.id] = { x: 300, y: 50 + idx * 100 };
        changed = true;
      }
    });
    let baseIdx = 0;
    activeProject.blocks.forEach((b) => {
      if (!nextPos[b.id]) {
        if (b.type === 'base') {
          nextPos[b.id] = { x: 350 + (baseIdx % 2) * 350, y: 200 + Math.floor(baseIdx / 2) * 350 };
          baseIdx++;
        } else {
          nextPos[b.id] = { x: 1100, y: 150 };
        }
        changed = true;
      }
    });
    
    if (changed) {
      setPositions(nextPos);
    }
  }, [activeProject, positions]);

  const handleMouseDown = (id: string, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const cardEl = e.currentTarget.closest('.canvas-card');
    if (!cardEl) return;
    const rect = cardEl.getBoundingClientRect();
    setDraggingNodeId(id);
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
    e.preventDefault();
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingNodeId) return;
    const canvasElement = e.currentTarget;
    const rect = canvasElement.getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffset.x + canvasElement.scrollLeft;
    const y = e.clientY - rect.top - dragOffset.y + canvasElement.scrollTop;
    setPositions(prev => ({
      ...prev,
      [draggingNodeId]: { x: Math.max(0, x), y: Math.max(0, y) }
    }));
  };

  const handleMouseUp = () => {
    setDraggingNodeId(null);
  };


  
  // Code Editor local states
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [localCode, setLocalCode] = useState(scentScriptCode);
  const [showAc, setShowAc] = useState(false);
  const [acQuery, setAcQuery] = useState('');
  const [acIndex, setAcIndex] = useState(0);
  const [cursorPos, setCursorPos] = useState(0);



  // Autocomplete suggestions
  const acFiltered = useMemo(() => {
    if (!acQuery.trim()) return rawMaterials.slice(0, 10);
    const q = acQuery.toLowerCase().trim();
    return rawMaterials.filter(rm => rm.name.toLowerCase().includes(q)).slice(0, 10);
  }, [rawMaterials, acQuery]);

  // Real-time linter diagnostics for the script editor sidebar
  const gutterDiagnostics = useMemo(() => {
    const code = isEditingCode ? localCode : scentScriptCode;
    const lines = code.split('\n');
    const diags: { [lineIdx: number]: { type: 'warning' | 'error'; message: string } } = {};

    const seenBlocks = new Set<string>();
    const seenConstants = new Set<string>();

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // 1. Volume unit check
      if (/[0-9.]+\s*(ml|mL|drops?|gtt|oz|fl\s*oz)/i.test(trimmed)) {
        diags[idx] = {
          type: 'warning',
          message: 'Volume units (ml, drops, etc.) are forbidden. Compounding must use weights.'
        };
      }

      // 2. Invalid target weight unit
      const targetMatch = trimmed.match(/^target:\s*([0-9.]+)\s*([a-zA-Z]+)$/i);
      if (targetMatch) {
        const unit = targetMatch[2].toLowerCase();
        if (unit !== 'g' && unit !== 'grams') {
          diags[idx] = {
            type: 'warning',
            message: `Invalid target weight unit "${targetMatch[2]}". Please specify in "g" or "grams".`
          };
        }
      }

      // 3. Duplicate block definition
      const blockMatch = trimmed.match(/^(base|formula|concept)\s+([a-zA-Z0-9_-]+)\s*\{/i);
      if (blockMatch) {
        const name = blockMatch[2].toLowerCase();
        if (seenBlocks.has(name)) {
          diags[idx] = {
            type: 'warning',
            message: `Duplicate block name "${blockMatch[2]}" defined. Subsequent definitions override previous ones.`
          };
        }
        seenBlocks.add(name);
      }

      // 4. Duplicate constant definition
      const constMatch = trimmed.match(/^const\s+([a-zA-Z0-9_-]+)\s*=/i);
      if (constMatch) {
        const name = constMatch[1].toLowerCase();
        if (seenConstants.has(name)) {
          diags[idx] = {
            type: 'warning',
            message: `Duplicate constant name "${constMatch[1]}" defined.`
          };
        }
        seenConstants.add(name);
      }
    });

    return diags;
  }, [localCode, scentScriptCode, isEditingCode]);

  // Search utility to match a warning string to its code editor line
  const findLineIndexForWarning = (warning: string): number => {
    const code = isEditingCode ? localCode : scentScriptCode;
    const lines = code.split('\n');

    const blockMatch = warning.match(/block\s+["']?([a-zA-Z0-9_-]+)["']?/i);
    const blockName = blockMatch ? blockMatch[1] : null;

    const materialMatch = warning.match(/(?:material|ingredient|raw material|block)\s+["']?([a-zA-Z0-9_\s-]+)["']?/i);
    const materialName = materialMatch ? materialMatch[1] : null;

    const constantMatch = warning.match(/constant\s+(?:name\s+)?["']?([a-zA-Z0-9_-]+)["']?/i);
    const constantName = constantMatch ? constantMatch[1] : null;

    if (blockName && materialName) {
      let insideBlock = false;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (/^(base|formula)\s+/i.test(line) && line.includes(blockName)) {
          insideBlock = true;
          continue;
        }
        if (insideBlock) {
          if (line === '}') {
            insideBlock = false;
            continue;
          }
          if (line.toLowerCase().includes(materialName.toLowerCase())) {
            return i;
          }
        }
      }
    }

    if (blockName) {
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(blockName.toLowerCase()) && /^(base|formula|concept)\s+/i.test(lines[i].trim())) {
          return i;
        }
      }
    }

    if (constantName) {
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(constantName.toLowerCase()) && lines[i].trim().startsWith('const ')) {
          return i;
        }
      }
    }

    if (materialName) {
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(materialName.toLowerCase())) {
          return i;
        }
      }
    }

    return -1;
  };

  // Navigates the cursor/scroll focus to the target warning line
  const handleWarningClick = (warning: string) => {
    const lineIdx = findLineIndexForWarning(warning);
    if (lineIdx === -1) return;

    // Switch tab to Code view
    onSetWorkspaceTab('code');

    setTimeout(() => {
      const code = isEditingCode ? localCode : scentScriptCode;
      const lines = code.split('\n');
      let charPos = 0;
      for (let i = 0; i < Math.min(lineIdx, lines.length); i++) {
        charPos += lines[i].length + 1; // +1 for the newline char
      }
      const targetLength = lines[lineIdx] ? lines[lineIdx].length : 0;

      const textarea = document.getElementById('chihuahuascript-textarea') as HTMLTextAreaElement;
      if (textarea) {
        textarea.focus();
        textarea.setSelectionRange(charPos, charPos + targetLength);
        const lineHeight = 21; // ~1.5em at 14px font
        textarea.scrollTop = lineIdx * lineHeight - (textarea.clientHeight / 2);
      }
    }, 50);
  };

  // Realistic raw material specific gravity/density coefficients lookup mapping
  const getMaterialDensity = (name: string): number => {
    const n = name.toLowerCase();
    if (n.includes('bergamot')) return 0.89;
    if (n.includes('lemon')) return 0.85;
    if (n.includes('orange')) return 0.84;
    if (n.includes('lavender')) return 0.89;
    if (n.includes('sandalwood')) return 0.97;
    if (n.includes('vetiver')) return 0.99;
    if (n.includes('patchouli')) return 0.96;
    if (n.includes('rose') || n.includes('pea')) return 1.02;
    if (n.includes('jasmine')) return 0.96;
    if (n.includes('vanillin')) return 1.06;
    if (n.includes('benzoin')) return 1.10;
    if (n.includes('dpg')) return 1.04;
    if (n.includes('ethanol') || n.includes('alcohol')) return 0.789;
    return 0.95; // default fallback
  };

  // Converts volume units (ml, drops, oz) to gram weight using material density
  const convertVolumeToWeight = (amount: number, unit: string, density: number): number => {
    let volMl = 0;
    const u = unit.toLowerCase();
    if (u.startsWith('ml')) {
      volMl = amount;
    } else if (u.startsWith('drop') || u.startsWith('gtt')) {
      volMl = amount * 0.05; // 20 drops = 1 mL
    } else if (u.startsWith('oz') || u.includes('fl')) {
      volMl = amount * 29.5735; // 1 fl. oz = 29.5735 mL
    } else {
      volMl = amount;
    }
    return volMl * density;
  };

  const fixVolumeInRawCode = (warning: string): string => {
    const code = isEditingCode ? localCode : scentScriptCode;
    let newCode = code;

    // 1. Block line volume fix
    const volumeMatch = warning.match(/In block "([^"]+)", raw material or block "([^"]+)" uses a volume unit "([0-9.]+)\s*(ml|mL|drops?|gtt|oz|fl\s*oz)"/i);
    if (volumeMatch) {
      const matName = volumeMatch[2];
      const amountVal = parseFloat(volumeMatch[3]);
      const unit = volumeMatch[4];
      const density = getMaterialDensity(matName);
      const weightVal = convertVolumeToWeight(amountVal, unit, density);

      const regex = new RegExp(`(${matName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\s*[:|]\\s*)${amountVal}\\s*${unit}`, 'i');
      newCode = code.replace(regex, `$1${weightVal.toFixed(2)}`);
    }

    // 2. Global constant volume fix
    const constVolumeMatch = warning.match(/Constant "([^"]+)" uses a volume unit "([0-9.]+)\s*(ml|mL|drops?|gtt|oz|fl\s*oz)"/i);
    if (constVolumeMatch) {
      const constName = constVolumeMatch[1];
      const amountVal = parseFloat(constVolumeMatch[2]);
      const unit = constVolumeMatch[3];
      const density = getMaterialDensity(constName);
      const weightVal = convertVolumeToWeight(amountVal, unit, density);

      const regex = new RegExp(`(const\\s+${constName}\\s*=\\s*)${amountVal}\\s*${unit}`, 'i');
      newCode = code.replace(regex, `$1${weightVal.toFixed(2)}`);
    }

    // 3. Formula target weight unit warning
    const targetMatch = warning.match(/Formula "([^"]+)" uses an invalid target weight unit "([0-9.]+)\s*([a-zA-Z]+)"/i);
    if (targetMatch) {
      const amountVal = parseFloat(targetMatch[2]);
      const unit = targetMatch[3];
      const density = 1.0;
      const weightVal = convertVolumeToWeight(amountVal, unit, density);

      const regex = new RegExp(`(target\\s*:\\s*)${amountVal}\\s*${unit}`, 'i');
      newCode = code.replace(regex, `$1${weightVal.toFixed(2)}g`);
    }

    return newCode;
  };

  const handleQuickFixVolume = (warning: string) => {
    // Fix in editor code first
    const updatedCode = fixVolumeInRawCode(warning);
    setLocalCode(updatedCode);
    onCodeChange(updatedCode);

    // Also dispatch to visual states
    // 1. Block line volume fix
    const volumeMatch = warning.match(/In block "([^"]+)", raw material or block "([^"]+)" uses a volume unit "([0-9.]+)\s*(ml|mL|drops?|gtt|oz|fl\s*oz)"/i);
    if (volumeMatch) {
      const blockName = volumeMatch[1];
      const matName = volumeMatch[2];
      const amountVal = parseFloat(volumeMatch[3]);
      const unit = volumeMatch[4];

      const blockObj = blocks.find(b => b.name.toLowerCase() === blockName.toLowerCase());
      if (blockObj) {
        const lineObj = blockObj.lines.find(l => l.name.toLowerCase() === matName.toLowerCase());
        if (lineObj) {
          const density = getMaterialDensity(matName);
          const weightVal = convertVolumeToWeight(amountVal, unit, density);
          onUpdateLine(blockObj.id, lineObj.id, { amountExpr: weightVal.toFixed(2) });
        }
      }
    }

    // 2. Constant volume fix
    const constVolumeMatch = warning.match(/Constant "([^"]+)" uses a volume unit "([0-9.]+)\s*(ml|mL|drops?|gtt|oz|fl\s*oz)"/i);
    if (constVolumeMatch && onUpdateConstant) {
      const constName = constVolumeMatch[1];
      const amountVal = parseFloat(constVolumeMatch[2]);
      const unit = constVolumeMatch[3];

      const constObj = activeProject.constants.find(c => c.name.toLowerCase() === constName.toLowerCase());
      if (constObj) {
        const density = getMaterialDensity(constName);
        const weightVal = convertVolumeToWeight(amountVal, unit, density);
        onUpdateConstant(constObj.id, { value: weightVal.toFixed(2) });
      }
    }

    // 3. Formula target weight unit warning
    const targetMatch = warning.match(/Formula "([^"]+)" uses an invalid target weight unit "([0-9.]+)\s*([a-zA-Z]+)"/i);
    if (targetMatch) {
      const blockName = targetMatch[1];
      const amountVal = parseFloat(targetMatch[2]);
      const unit = targetMatch[3];

      const blockObj = blocks.find(b => b.name.toLowerCase() === blockName.toLowerCase());
      if (blockObj) {
        const density = 1.0;
        const weightVal = convertVolumeToWeight(amountVal, unit, density);
        onUpdateBlock(blockObj.id, { targetWeight: weightVal, targetUnit: 'g' });
      }
    }
  };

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

  const handleStartEditCode = () => {
    setLocalCode(scentScriptCode);
    setIsEditingCode(true);
  };

  const handleApplyCode = () => {
    onCodeChange(localCode);
    onApplyCode();
    setIsEditingCode(false);
  };

  const insertSnippet = (snippetText: string) => {
    let currentVal = isEditingCode ? localCode : scentScriptCode;
    if (!isEditingCode) {
      setIsEditingCode(true);
      setLocalCode(scentScriptCode);
      currentVal = scentScriptCode;
    }
    
    const textarea = document.getElementById('chihuahuascript-textarea') as HTMLTextAreaElement;
    let start = cursorPos;
    let end = cursorPos;
    
    if (textarea) {
      start = textarea.selectionStart;
      end = textarea.selectionEnd;
    } else {
      start = currentVal.length;
      end = currentVal.length;
    }
    
    const newText = currentVal.substring(0, start) + snippetText + currentVal.substring(end);
    setLocalCode(newText);
    onCodeChange(newText);
    
    setTimeout(() => {
      const ta = document.getElementById('chihuahuascript-textarea') as HTMLTextAreaElement;
      if (ta) {
        ta.focus();
        const nextPos = start + snippetText.length;
        ta.setSelectionRange(nextPos, nextPos);
      }
    }, 50);
  };

  if (activeWorkflowStep === 1) {
    return (
      <div className="panel-column glass-panel designer-workspace-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '16px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px', marginBottom: '16px' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Project Setup & Creative Brief
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Establish olfactory goals and mind mapping guidelines for the active composition
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '600px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Project Name</label>
            <input 
              type="text" 
              value={localProjectName}
              onChange={(e) => setLocalProjectName(e.target.value)}
              onBlur={() => {
                if (localProjectName.trim() && localProjectName !== activeProject?.name) {
                  onUpdateProjectName(localProjectName.trim());
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-gold)',
                color: 'var(--gold-primary)',
                fontSize: '0.85rem',
                fontWeight: 600,
                padding: '8px 12px',
                borderRadius: '4px',
                outline: 'none',
                width: '100%'
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Creative Brief & Mind Mapping Notes</label>
            <textarea 
              value={localProjectBrief}
              onChange={(e) => setLocalProjectBrief(e.target.value)}
              onBlur={() => {
                if (localProjectBrief !== activeProject?.brief) {
                  onUpdateProjectBrief(localProjectBrief);
                }
              }}
              placeholder="Describe the perfume note ideas, raw material functions, objectives, and mood notes here..."
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
                fontSize: '0.8rem',
                lineHeight: '1.5',
                padding: '10px 12px',
                borderRadius: '4px',
                outline: 'none',
                resize: 'vertical',
                minHeight: '200px',
                width: '100%'
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Project Summary</span>
            <div style={{ display: 'flex', gap: '20px', fontSize: '0.75rem', color: 'var(--text-main)' }}>
              <div>Formula Blocks: <strong style={{ color: 'var(--gold-primary)' }}>{blocks.filter(b => b.type === 'formula').length}</strong></div>
              <div>Bases: <strong style={{ color: 'var(--gold-primary)' }}>{blocks.filter(b => b.type === 'base').length}</strong></div>
              <div>Concepts Defined: <strong style={{ color: 'var(--gold-primary)' }}>{concepts.length}</strong></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeWorkflowStep === 2) {
    return (
      <div className="panel-column glass-panel designer-workspace-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '16px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px', marginBottom: '16px' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Concept Planner & Late-Bindings
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Map abstract placeholders from brief to physical raw materials or ratios
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr 2fr 2fr',
            gap: '12px',
            padding: '8px 12px',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '4px',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: 'var(--text-muted)',
            textTransform: 'uppercase'
          }}>
            <div>Concept Placeholder</div>
            <div>Vibe Description (Brief)</div>
            <div>Default Fallback Material</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {concepts.map((con) => (
              <div 
                key={con.id}
                onClick={() => onSelectPropertiesNode({ type: 'concept', id: con.id })}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.5fr 2fr 2fr',
                  gap: '12px',
                  padding: '8px 12px',
                  background: selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === con.id ? 'rgba(212, 175, 55, 0.08)' : 'rgba(255,255,255,0.01)',
                  border: selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === con.id ? '1px solid var(--border-gold)' : '1px solid rgba(255,255,255,0.04)',
                  borderRadius: '4px',
                  fontSize: '0.78rem',
                  alignItems: 'center',
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontWeight: 600, color: 'var(--gold-primary)' }}>{con.name}</div>
                <div style={{ color: 'var(--text-main)' }}>{con.docstring?.replace('@vibe ', '') || '(None)'}</div>
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{con.defaultValue || '(None)'}</div>
              </div>
            ))}

            {concepts.length === 0 && (
              <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.78rem', fontStyle: 'italic' }}>
                No creative concept placeholders defined yet. Click "New Concept" in the Formulation Portfolio (top right) to add one.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeWorkflowStep === 5) {
    const audits = compilerResult.audits || [];
    const failedAudits = audits.filter(a => !a.passed);
    const warnings = compilerResult.warnings || [];
    
    return (
      <div className="panel-column glass-panel designer-workspace-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '16px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px', marginBottom: '16px' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Diagnostics & Safety Compliance Report
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Audit physical dilutions against safety limits and regulatory standards {failedAudits.length > 0 && <span style={{ color: 'var(--red-accent)', fontWeight: 600 }}>({failedAudits.length} violations detected)</span>}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Compilation Log Warnings */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Compilation & Warnings ({warnings.length})</span>
            {warnings.map((w, idx) => {
              const isVolumeWarning = w.toLowerCase().includes('volume unit');
              let densityInfo = '';
              let quickFixLabel = '';
              
              if (isVolumeWarning) {
                const volMatch = w.match(/In block "([^"]+)", raw material or block "([^"]+)" uses a volume unit/i)
                              || w.match(/Constant "([^"]+)" uses a volume unit/i)
                              || w.match(/Formula "([^"]+)" uses an invalid target weight unit/i);
                if (volMatch) {
                  const targetName = volMatch[2] || volMatch[1];
                  const density = getMaterialDensity(targetName);
                  densityInfo = `density: ${density.toFixed(2)} g/mL`;
                  quickFixLabel = `Convert to Weight (using ${densityInfo})`;
                } else {
                  quickFixLabel = 'Convert to Weight (using density 0.95 g/mL)';
                }
              }

              return (
                <div 
                  key={idx} 
                  onClick={() => handleWarningClick(w)}
                  title="Click to locate line in editor"
                  style={{ 
                    padding: '8px 12px', 
                    background: 'rgba(184, 115, 51, 0.04)',
                    border: '1px solid rgba(184, 115, 51, 0.25)', 
                    borderRadius: '4px', 
                    fontSize: '0.75rem', 
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    transition: 'border-color 0.15s ease, background 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-gold)';
                    e.currentTarget.style.background = 'rgba(184, 115, 51, 0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(184, 115, 51, 0.25)';
                    e.currentTarget.style.background = 'rgba(184, 115, 51, 0.04)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                    <span style={{ color: '#b87333', fontWeight: 'bold', fontFamily: 'sans-serif' }}>!</span>
                    <span>{w}</span>
                  </div>
                  {isVolumeWarning && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickFixVolume(w);
                      }}
                      style={{
                        alignSelf: 'flex-start',
                        padding: '3px 8px',
                        background: 'rgba(184, 115, 51, 0.15)',
                        border: '1px solid var(--border-gold)',
                        borderRadius: '3px',
                        color: 'var(--gold-primary)',
                        fontSize: '0.68rem',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(184, 115, 51, 0.3)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(184, 115, 51, 0.15)'}
                    >
                      {quickFixLabel}
                    </button>
                  )}
                </div>
              );
            })}
            {warnings.length === 0 && (
              <div style={{ padding: '10px 12px', background: 'rgba(52, 199, 89, 0.05)', border: '1px solid rgba(52, 199, 89, 0.15)', borderRadius: '4px', fontSize: '0.75rem', color: '#34c759' }}>
                ✓ No syntax or compilation warnings detected.
              </div>
            )}
          </div>

          {/* Safety Audits List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Regulatory Audits ({audits.length})</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {audits.map((a) => (
                <div 
                  key={a.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    background: a.passed ? 'rgba(255,255,255,0.01)' : 'rgba(255, 69, 58, 0.06)',
                    border: a.passed ? '1px solid rgba(255,255,255,0.03)' : '1px solid rgba(255, 69, 58, 0.2)',
                    borderRadius: '4px',
                    fontSize: '0.75rem'
                  }}
                >
                  <div>
                    <span style={{ color: a.passed ? '#34c759' : 'var(--red-accent)', fontWeight: 600, marginRight: '8px' }}>
                      {a.passed ? 'PASS' : 'FAIL'}
                    </span>
                    <strong style={{ color: 'var(--gold-primary)' }}>{a.materialName}</strong>
                    <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                      (Limit: {a.operator} {a.limitValue}%, Actual: {a.actualValue.toFixed(3)}%)
                    </span>
                  </div>
                  {!a.passed && (
                    <span style={{ color: 'var(--red-accent)', fontStyle: 'italic', fontSize: '0.68rem' }}>
                      Exceeds standard limits set in {a.definedIn}.
                    </span>
                  )}
                </div>
              ))}
              {audits.length === 0 && (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', fontStyle: 'italic' }}>
                  No safety limit rules defined in this formulation.
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    );
  }

  const isSplitLayout = (activeWorkflowStep === 3 || activeWorkflowStep === 4) && localSplitView;

  const renderDesigner = () => (
    <div
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{
        flex: 1,
        position: 'relative',
        background: 'var(--bg-app)',
        overflow: 'auto',
        userSelect: 'none',
        outline: 'none',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Action Header Strip */}
      <div style={{
        position: 'sticky',
        top: 0,
        left: 0,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 16px',
        background: 'rgba(20, 20, 20, 0.85)',
        backdropFilter: 'blur(4px)',
        borderBottom: '1px solid var(--border-subtle)',
        fontSize: '0.75rem',
        color: 'var(--text-muted)'
      }}>
        <div>
          Active Project: <strong style={{ color: 'var(--gold-primary)' }}>{activeProject.name}</strong>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          {(activeWorkflowStep === 3 || activeWorkflowStep === 4) && (
            <>
              <button
                onClick={() => setShowToolbox(!showToolbox)}
                style={{
                  padding: '3px 8px',
                  fontSize: '0.7rem',
                  border: '1px solid var(--border-gold)',
                  color: 'var(--gold-primary)',
                  background: showToolbox ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                {showToolbox ? 'Hide Catalog' : 'Show Catalog'}
              </button>
              <button
                onClick={() => setShowConsole(!showConsole)}
                style={{
                  padding: '3px 8px',
                  fontSize: '0.7rem',
                  border: '1px solid var(--border-gold)',
                  color: 'var(--gold-primary)',
                  background: showConsole ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                {showConsole ? 'Hide Compounding' : 'Show Compounding'}
              </button>
              <button
                onClick={() => setLocalSplitView(!localSplitView)}
                style={{
                  padding: '3px 8px',
                  fontSize: '0.7rem',
                  border: '1px solid var(--border-gold)',
                  color: 'var(--gold-primary)',
                  background: localSplitView ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                {localSplitView ? '◻ Tab View' : '◫ Split View'}
              </button>
            </>
          )}
          <button
            onClick={() => onAddBlock?.('base')}
            className="secondary"
            style={{ padding: '3px 8px', fontSize: '0.7rem' }}
          >
            + New Base Card
          </button>
          <button
            onClick={() => onAddBlock?.('formula')}
            className="primary"
            style={{ padding: '3px 8px', fontSize: '0.7rem' }}
          >
            + New Formula Card
          </button>
          <button
            onClick={() => onAddConcept?.(`Concept_${Date.now().toString(36).substring(2, 6)}`)}
            style={{ padding: '3px 8px', fontSize: '0.7rem', border: '1px solid #9b51e0', color: '#c592ff', background: 'rgba(155,81,224,0.08)', borderRadius: '4px', cursor: 'pointer' }}
          >
            + New Concept Card
          </button>
          {activeBlockId && (
            <button
              onClick={() => onDeleteBlock?.(activeBlockId)}
              style={{ padding: '3px 8px', fontSize: '0.7rem', background: 'rgba(255, 69, 58, 0.08)', border: '1px solid #ff453a', color: '#ff6b63', borderRadius: '4px', cursor: 'pointer' }}
            >
              Delete Block
            </button>
          )}
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', overflow: 'auto', minHeight: '400px' }}>
        {/* SVG connection lines overlay */}
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '2000px',
            height: '2000px',
            pointerEvents: 'none',
            zIndex: 10
          }}
        >
          <defs>
            <marker
              id="arrow-gold"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 2 2 L 8 5 L 2 8" fill="none" stroke="#d4af37" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
            <marker
              id="arrow-violet"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 2 2 L 8 5 L 2 8" fill="none" stroke="#9b51e0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
            <marker
              id="arrow-blue"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 2 2 L 8 5 L 2 8" fill="none" stroke="#2f80ed" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>
          
          {/* Draw connection curves from Bases/Concepts to block raw material lines */}
          {blocks.map(b => {
            const blockPos = positions[b.id] || { x: 50, y: 50 };
            return b.lines.map((line, lIdx) => {
              if (line.type === 'Base') {
                const targetBlock = blocks.find(x => x.name === line.name);
                if (targetBlock) {
                  const targetPos = positions[targetBlock.id] || { x: 50, y: 50 };
                  const x1 = targetPos.x + 180; // Right side of target base card
                  const y1 = targetPos.y + 22;  // Header middle
                  const x2 = blockPos.x;        // Left side of destination card
                  const y2 = blockPos.y + 45 + (lIdx * 36) + 18; // Specific line position
                  
                  const dx = Math.abs(x2 - x1) * 0.5;
                  const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2 - 5} ${y2}`;
                  return (
                    <g key={`${b.id}_${line.id}`}>
                      <path
                        d={path}
                        fill="none"
                        className="connection-path-base connection-flow-dash"
                        strokeWidth="2"
                        markerEnd="url(#arrow-gold)"
                      />
                      <circle
                        cx={x1}
                        cy={y1}
                        r="3"
                        className="connection-anchor-base"
                      />
                    </g>
                  );
                }
              }
              if (line.type === 'Concept') {
                // Find concept node coordinate
                const conceptIndex = concepts.findIndex(c => c.name === line.name);
                if (conceptIndex !== -1) {
                  const x1 = 50 + 180; // Right side of Concept Sidebar Cards
                  // Calculate binds offset: Header (45) + Lines (lines.length * 36) + Bind spacing
                  const y1 = 120 + (conceptIndex * 75) + 25;
                  const x2 = blockPos.x;
                  const y2 = blockPos.y + 45 + (lIdx * 36) + 18;
                  
                  const dx = Math.abs(x2 - x1) * 0.5;
                  const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2 - 5} ${y2}`;
                  return (
                    <g key={`${b.id}_${line.id}`}>
                      <path
                        d={path}
                        fill="none"
                        className="connection-path-concept connection-flow-dash"
                        strokeWidth="2"
                        markerEnd="url(#arrow-violet)"
                      />
                      <circle
                        cx={x1}
                        cy={y1}
                        r="3"
                        className="connection-anchor-concept"
                      />
                    </g>
                  );
                }
              }
              return null;
            });
          })}

          {/* Render Concept Binds (Blue Lines) */}
          {blocks.map(b => {
            const blockPos = positions[b.id] || { x: 50, y: 50 };
            const binds = b.binds || [];
            return binds.map(bind => {
              // Find the concept card index
              const conceptIndex = concepts.findIndex(c => c.name === bind.conceptName);
              // Find the target RM card index or Base Block coordinate
              const targetBlock = blocks.find(x => x.name === bind.targetName);
              
              if (conceptIndex !== -1) {
                const x1 = 50 + 180;
                const y1 = 120 + (conceptIndex * 75) + 25;
                let x2 = 0;
                let y2 = 0;
                
                if (targetBlock) {
                  const targetPos = positions[targetBlock.id] || { x: 50, y: 50 };
                  x2 = targetPos.x;
                  y2 = targetPos.y + 22;
                } else {
                  // Connect back to block binding line position if connected internally
                  const lineIdx = b.lines.findIndex(l => l.name === bind.conceptName);
                  if (lineIdx !== -1) {
                    x2 = blockPos.x + 90;
                    y2 = blockPos.y + 45 + (lineIdx * 36) + 18;
                  } else {
                    return null;
                  }
                }
                
                const dx = Math.abs(x2 - x1) * 0.5;
                const targetX = targetBlock ? x2 - 5 : x2;
                const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${targetX} ${y2}`;
                return (
                  <g key={`${b.id}_bind_${bind.id}`}>
                    <path
                      d={path}
                      fill="none"
                      className="connection-path-bind"
                      strokeWidth="2"
                      markerEnd="url(#arrow-blue)"
                    />
                    <circle
                      cx={x1}
                      cy={y1}
                      r="3"
                      className="connection-anchor-bind"
                    />
                  </g>
                );
              }
              return null;
            });
          })}
        </svg>

        {/* Concept Placeholder Sidebar Node Stack */}
        <div
          style={{
            position: 'absolute',
            left: '30px',
            top: '50px',
            width: '200px',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px',
            zIndex: 20
          }}
        >
          <div style={{ padding: '4px 8px', borderBottom: '1px solid rgba(255,255,255,0.08)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Concept Placeholders
          </div>
          {concepts.map((c) => (
            <div
              key={c.id}
              onClick={() => onSelectPropertiesNode({ type: 'concept', id: c.id })}
              style={{
                background: 'rgba(155, 81, 224, 0.04)',
                border: selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === c.id
                  ? '1px solid #9b51e0'
                  : '1px solid rgba(155, 81, 224, 0.25)',
                boxShadow: selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === c.id
                  ? '0 0 8px rgba(155, 81, 224, 0.3)'
                  : 'none',
                borderRadius: '6px',
                padding: '10px 12px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#c592ff' }}>{c.name}</span>
                {onDeleteConcept && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteConcept(c.id); }}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.7rem' }}
                  >
                    ×
                  </button>
                )}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '4px', fontStyle: 'italic' }}>
                default: {c.defaultValue || 'None'}
              </div>
            </div>
          ))}
          {onAddConcept && (
            <button
              onClick={() => onAddConcept(`Concept_${Date.now().toString(36).substring(2, 6)}`)}
              style={{
                padding: '8px',
                background: 'rgba(155, 81, 224, 0.08)',
                border: '1px dashed #9b51e0',
                color: '#c592ff',
                borderRadius: '6px',
                fontSize: '0.72rem',
                cursor: 'pointer'
              }}
            >
              + Add Concept Vibe
            </button>
          )}
        </div>

        {/* Visual Formula & Base Cards list stack */}
        {blocks.map((b) => {
          const pos = positions[b.id] || { x: 300, y: 50 };
          const isActive = activeBlockId === b.id;
          const isFormula = b.type === 'formula';
          const isSelectedNode = selectedPropertiesNode?.type === 'block' && selectedPropertiesNode?.id === b.id;

          const blockWarnings = compilerResult.warnings.filter(w => 
            w.toLowerCase().includes(`block "${b.name.toLowerCase()}"`) ||
            w.toLowerCase().includes(`in block "${b.name.toLowerCase()}"`) ||
            w.toLowerCase().includes(`formula "${b.name.toLowerCase()}"`)
          );
          const blockFailedAudits = compilerResult.audits.filter(a => !a.passed && a.definedIn === b.name);
          const hasBlockIssues = blockWarnings.length > 0 || blockFailedAudits.length > 0;

          return (
            <div
              key={b.id}
              style={{
                position: 'absolute',
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                width: '280px',
                background: 'var(--bg-card)',
                border: isSelectedNode
                  ? '1px solid var(--border-gold)'
                  : isFormula
                    ? '1px solid rgba(212, 175, 55, 0.25)'
                    : '1px solid var(--border-subtle)',
                boxShadow: isSelectedNode
                  ? 'var(--gold-glow)'
                  : '0 4px 12px rgba(0,0,0,0.5)',
                borderRadius: '6px',
                zIndex: isActive ? 40 : 20,
                transition: 'border-color 0.15s ease, box-shadow 0.15s ease'
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPropertiesNode({ type: 'block', id: b.id });
              }}
            >
              {/* Card Drag Header */}
              <div
                onMouseDown={(e) => handleMouseDown(b.id, e)}
                style={{
                  padding: '8px 12px',
                  background: isFormula ? 'rgba(212, 175, 55, 0.08)' : 'rgba(255,255,255,0.03)',
                  borderBottom: '1px solid var(--border-subtle)',
                  borderTopLeftRadius: '5px',
                  borderTopRightRadius: '5px',
                  cursor: 'move',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  userSelect: 'none'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.62rem', textTransform: 'uppercase', color: isFormula ? 'var(--gold-primary)' : 'var(--text-muted)', letterSpacing: '0.5px' }}>
                    {isFormula ? 'Formula Card' : 'Note Block'}
                  </span>
                  <input
                    type="text"
                    value={editingLines[b.id]?.name ?? b.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingLines(prev => ({ ...prev, [b.id]: { ...prev[b.id], name: val } }));
                    }}
                    onBlur={() => {
                      const val = (editingLines[b.id]?.name ?? b.name).trim();
                      if (val && val !== b.name) {
                        onUpdateBlock(b.id, { name: val });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                    onClick={e => e.stopPropagation()}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-main)',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      padding: 0,
                      outline: 'none',
                      width: '180px'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {hasBlockIssues && (
                    <div 
                      title={[
                        ...blockWarnings,
                        ...blockFailedAudits.map(a => `Safety audit failed: ${a.materialName} actual ${a.actualValue.toFixed(3)}% ${a.operator} limit ${a.limitValue}%`)
                      ].join('\n')}
                      style={{
                        padding: '1px 5px',
                        background: 'rgba(184, 115, 51, 0.15)',
                        border: '1px solid var(--border-gold)',
                        borderRadius: '3px',
                        color: 'var(--gold-primary)',
                        fontSize: '0.68rem',
                        fontWeight: 'bold',
                        cursor: 'help',
                        fontFamily: 'sans-serif'
                      }}
                    >
                      !
                    </div>
                  )}
                  {isFormula && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <input
                        type="text"
                        value={editingLines[b.id]?.amountExpr ?? String(b.targetWeight || '')}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingLines(prev => ({ ...prev, [b.id]: { ...prev[b.id], amountExpr: val } }));
                        }}
                        onBlur={() => {
                          const val = parseFloat(editingLines[b.id]?.amountExpr ?? '') || 0;
                          onUpdateBlock(b.id, { targetWeight: val });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                        onClick={e => e.stopPropagation()}
                        style={{
                          width: '40px',
                          background: 'rgba(0,0,0,0.2)',
                          border: (b.targetUnit && b.targetUnit.toLowerCase() !== 'g' && b.targetUnit.toLowerCase() !== 'grams')
                            ? '1px solid #b87333'
                            : '1px solid var(--border-subtle)',
                          borderRadius: '3px',
                          color: 'var(--gold-primary)',
                          fontSize: '0.72rem',
                          textAlign: 'center',
                          padding: '1px'
                        }}
                      />
                      <span style={{ 
                        fontSize: '0.68rem', 
                        color: (b.targetUnit && b.targetUnit.toLowerCase() !== 'g' && b.targetUnit.toLowerCase() !== 'grams')
                          ? '#b87333' 
                          : 'var(--text-muted)',
                        fontWeight: (b.targetUnit && b.targetUnit.toLowerCase() !== 'g' && b.targetUnit.toLowerCase() !== 'grams') ? 'bold' : 'normal'
                      }}>
                        {b.targetUnit || 'g'}
                      </span>
                    </div>
                  )}
                  {onDeleteBlock && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDeleteBlock(b.id); }}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem', padding: '2px' }}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Card Lines Grid Layout */}
              <div style={{ padding: '8px 4px' }}>
                {b.lines.map((line, lIdx) => {

                  return (
                    <div
                      key={line.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '18px 1fr 50px 18px',
                        alignItems: 'center',
                        height: '36px',
                        padding: '0 8px',
                        borderRadius: '3px',
                        background: selectedPropertiesNode?.type === 'line' && selectedPropertiesNode?.lineId === line.id
                          ? 'rgba(212, 175, 55, 0.05)'
                          : 'transparent'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPropertiesNode({ type: 'line', blockId: b.id, lineId: line.id });
                      }}
                    >
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{lIdx + 1}</span>
                      
                      {/* Raw Material name input */}
                      <input
                        type="text"
                        value={editingLines[line.id]?.name ?? line.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingLines(prev => ({ ...prev, [line.id]: { ...(prev[line.id] || {}), name: val } }));
                        }}
                        onBlur={() => {
                          const val = editingLines[line.id]?.name ?? line.name;
                          if (val !== line.name) {
                            onUpdateLine(b.id, line.id, { name: val });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                        onClick={e => e.stopPropagation()}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: line.type === 'Concept' ? '#c592ff' : line.type === 'Base' ? 'var(--gold-primary)' : 'var(--text-main)',
                          fontSize: '0.76rem',
                          outline: 'none',
                          padding: '2px 0',
                          width: '100%',
                          textOverflow: 'ellipsis'
                        }}
                      />

                      {/* Parts expression input */}
                      <input
                        type="text"
                        value={editingLines[line.id]?.amountExpr ?? line.amountExpr}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingLines(prev => ({ ...prev, [line.id]: { ...(prev[line.id] || {}), amountExpr: val } }));
                        }}
                        onBlur={() => {
                          const val = editingLines[line.id]?.amountExpr ?? line.amountExpr;
                          if (val !== line.amountExpr) {
                            onUpdateLine(b.id, line.id, { amountExpr: val });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                        onClick={e => e.stopPropagation()}
                        style={{
                          background: 'rgba(0,0,0,0.15)',
                          border: /[0-9.]+\s*(ml|mL|drops?|gtt|oz|fl\s*oz)/i.test(editingLines[line.id]?.amountExpr ?? line.amountExpr)
                            ? '1px solid #b87333'
                            : 'none',
                          borderRadius: '3px',
                          color: 'var(--text-main)',
                          fontSize: '0.74rem',
                          textAlign: 'center',
                          padding: '2px',
                          width: '100%',
                          fontWeight: 500
                        }}
                        title={/[0-9.]+\s*(ml|mL|drops?|gtt|oz|fl\s*oz)/i.test(editingLines[line.id]?.amountExpr ?? line.amountExpr)
                          ? 'Volume units are forbidden. Compounding must use weights.'
                          : undefined}
                      />

                      {/* Delete card line item */}
                      <button
                        onClick={(e) => { e.stopPropagation(); onDeleteLine(b.id, line.id); }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          fontSize: '0.72rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}

                {b.lines.length === 0 && (
                  <div style={{ padding: '16px', textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    Drag catalog items here or click '+' to formulate.
                  </div>
                )}
              </div>

              {/* Card Footer controls */}
              <div style={{ display: 'flex', borderTop: '1px solid rgba(255,255,255,0.04)', padding: '6px 12px', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  Total parts: <strong style={{ color: 'var(--gold-primary)' }}>{resolvedParts[b.id] ? Object.values(resolvedParts[b.id]).reduce((sum, v) => sum + v, 0).toFixed(1) : 0}</strong>
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); onAddLine(b.id); }}
                  className="secondary"
                  style={{ padding: '2px 8px', fontSize: '0.68rem' }}
                >
                  + Add Line
                </button>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );

  const renderCodeEditor = () => {
    const openBraces = (localCode.match(/\{/g) || []).length;
    const closeBraces = (localCode.match(/\}/g) || []).length;
    const braceDiff = openBraces - closeBraces;

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '12px', gap: '10px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Direct ChihuahuaScript Compilation
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(activeWorkflowStep === 3 || activeWorkflowStep === 4) && (
              <>
                <button
                  onClick={() => setShowToolbox(!showToolbox)}
                  style={{
                    padding: '3px 8px',
                    fontSize: '0.7rem',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--gold-primary)',
                    background: showToolbox ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  {showToolbox ? 'Hide Catalog' : 'Show Catalog'}
                </button>
                <button
                  onClick={() => setShowConsole(!showConsole)}
                  style={{
                    padding: '3px 8px',
                    fontSize: '0.7rem',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--gold-primary)',
                    background: showConsole ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  {showConsole ? 'Hide Compounding' : 'Show Compounding'}
                </button>
                <button
                  onClick={() => setLocalSplitView(!localSplitView)}
                  style={{
                    padding: '3px 8px',
                    fontSize: '0.7rem',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--gold-primary)',
                    background: localSplitView ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  {localSplitView ? '◻ Tab View' : '◫ Split View'}
                </button>
              </>
            )}
            {isEditingCode ? (
              <>
                <button onClick={() => { setIsEditingCode(false); setLocalCode(scentScriptCode); }} style={{ padding: '3px 8px', fontSize: '0.72rem' }}>
                  Discard
                </button>
                <button onClick={handleApplyCode} className="primary" style={{ padding: '3px 10px', fontSize: '0.72rem' }}>
                  Compile Form
                </button>
              </>
            ) : (
              <button onClick={handleStartEditCode} className="primary" style={{ padding: '3px 10px', fontSize: '0.72rem' }}>
                Edit Script Code
              </button>
            )}
          </div>
        </div>

        {braceDiff !== 0 && (
          <div style={{ padding: '6px 12px', background: 'rgba(255, 69, 58, 0.06)', border: '1px solid rgba(255, 69, 58, 0.2)', borderRadius: '4px', fontSize: '0.72rem', color: 'var(--red-accent)' }}>
            Brace mismatch: {openBraces} open vs {closeBraces} closed.
          </div>
        )}

        {/* Split layout: Snippets | Editor */}
        <div style={{ flex: 1, display: 'flex', gap: '12px', overflow: 'hidden' }}>
          
          {/* Left Panel: Snippet Blocks Drawer */}
          <div style={{
            width: '185px',
            background: 'rgba(0,0,0,0.15)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px',
            padding: '10px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            overflowY: 'auto',
            userSelect: 'none'
          }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Snippet Blocks
            </div>
            
            {/* Constants */}
            <div>
              <div style={{ fontSize: '0.62rem', fontWeight: 600, color: '#ff8a5c', marginBottom: '4px', textTransform: 'uppercase' }}>Structure</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <button
                  onClick={() => insertSnippet(`const RatioName = 0.5;\n`)}
                  style={{
                    background: 'rgba(212, 95, 47, 0.08)',
                    border: '1px solid #d45f2f',
                    color: '#ff8a5c',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  const [Name] = [Value]
                </button>
                <button
                  onClick={() => insertSnippet(`/**\n * @name VibeName\n * @vibe Description\n */\nconcept VibeName {\n  default: Iso E Super from PerfumersWorld : 100\n}\n\n`)}
                  style={{
                    background: 'rgba(155, 81, 224, 0.08)',
                    border: '1px solid #9b51e0',
                    color: '#c592ff',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  concept [Name]
                </button>
                <button
                  onClick={() => insertSnippet(`base VelvetRose {\n  Bergamot Essential Oil from PerfumersWorld : 90\n  Linalyl Acetate from PerfumersWorld : 10\n}\n\n`)}
                  style={{
                    background: 'rgba(0, 171, 169, 0.08)',
                    border: '1px solid #00aba9',
                    color: '#33ffd0',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  base [Note/Base]
                </button>
                <button
                  onClick={() => insertSnippet(`formula PerfumeName {\n  target: 10g\n  \n  VelvetRose : 100\n}\n\n`)}
                  style={{
                    background: 'rgba(212, 175, 55, 0.08)',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--gold-primary)',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  formula [Name]
                </button>
              </div>
            </div>

            {/* Binds & Limits */}
            <div>
              <div style={{ fontSize: '0.62rem', fontWeight: 600, color: '#ff6b63', marginBottom: '4px', textTransform: 'uppercase' }}>Formulas & Safety</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <button
                  onClick={() => insertSnippet(`bind VibeName = MaterialName from Supplier\n`)}
                  style={{
                    background: 'rgba(47, 128, 237, 0.08)',
                    border: '1px solid #2f80ed',
                    color: '#73adff',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  bind [Concept] = [Material]
                </button>
                <button
                  onClick={() => insertSnippet(`limit MaterialName <= 0.1%\n`)}
                  style={{
                    background: 'rgba(255, 69, 58, 0.08)',
                    border: '1px solid #ff453a',
                    color: '#ff6b63',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  limit [Material] &lt;= [Value]
                </button>
                <button
                  onClick={() => insertSnippet(`limit ratio MaterialA : MaterialB <= 0.25\n`)}
                  style={{
                    background: 'rgba(255, 69, 58, 0.08)',
                    border: '1px solid #ff453a',
                    color: '#ff6b63',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  limit ratio [A] : [B]
                </button>
              </div>
            </div>

            {/* Expressions */}
            <div>
              <div style={{ fontSize: '0.62rem', fontWeight: 600, color: '#5cd68a', marginBottom: '4px', textTransform: 'uppercase' }}>Expressions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <button
                  onClick={() => insertSnippet(`random(50, 100)`)}
                  style={{
                    background: 'rgba(39, 174, 96, 0.08)',
                    border: '1px solid #27ae60',
                    color: '#5cd68a',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  random(min, max)
                </button>
                <button
                  onClick={() => insertSnippet(`min(MaterialName, 50)`)}
                  style={{
                    background: 'rgba(39, 174, 96, 0.08)',
                    border: '1px solid #27ae60',
                    color: '#5cd68a',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  min(name, value)
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Code Grid Container */}
          <div style={{ flex: 1, display: 'flex', border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.25)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
            <div style={{
              width: '45px',
              background: 'rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              padding: '8px 0',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              lineHeight: '1.5',
              userSelect: 'none',
              borderRight: '1px solid var(--border-subtle)'
            }}>
              {(isEditingCode ? localCode : scentScriptCode).split('\n').map((_, i) => {
                const diag = gutterDiagnostics[i];
                return (
                  <div 
                    key={i} 
                    style={{ 
                      height: '1.5em', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'flex-end',
                      paddingRight: '6px',
                      gap: '4px',
                      position: 'relative'
                    }}
                  >
                    {diag && (
                      <span 
                        title={diag.message} 
                        style={{ 
                          color: '#b87333',
                          fontWeight: 'bold',
                          cursor: 'help',
                          fontSize: '0.75rem',
                          fontFamily: 'sans-serif'
                        }}
                      >
                        !
                      </span>
                    )}
                    <span>{i + 1}</span>
                  </div>
                );
              })}
            </div>

            <textarea
              id="chihuahuascript-textarea"
              readOnly={!isEditingCode}
              value={isEditingCode ? localCode : scentScriptCode}
              onChange={(e) => {
                const val = e.target.value;
                setLocalCode(val);
                onCodeChange(val);
                setCursorPos(e.target.selectionStart);
                const lastWord = val.substring(0, e.target.selectionStart).match(/@([a-zA-Z0-9_\-\s]*)$/);
                if (lastWord) {
                  setShowAc(true);
                  setAcQuery(lastWord[1]);
                  setAcIndex(0);
                } else {
                  setShowAc(false);
                }
              }}
              onKeyUp={(e) => setCursorPos(e.currentTarget.selectionStart)}
              onSelect={(e) => setCursorPos(e.currentTarget.selectionStart)}
              onClick={(e) => setCursorPos(e.currentTarget.selectionStart)}
              onKeyDown={(e) => {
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
                } else if (e.key === 'Tab') {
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
              }}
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
                overflowX: 'auto'
              }}
              placeholder="// Write Custom ChihuahuaScript Code..."
            />

            {/* Autocomplete box */}
            {showAc && acFiltered.length > 0 && (
              <div style={{
                position: 'absolute',
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '4px',
                maxHeight: '150px',
                overflowY: 'auto',
                zIndex: 10,
                width: '220px',
                left: '40px',
                top: '40px'
              }}>
                {acFiltered.map((rm, idx) => (
                  <div
                    key={rm.name}
                    onClick={() => insertAc(rm.name)}
                    style={{
                      padding: '6px 10px',
                      fontSize: '0.75rem',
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
        </div>

        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          Tip: Type '@' inside comments to query the Raw Materials dictionary.
        </span>
      </div>
    );
  };

  return (
    <div className="panel-column glass-panel designer-workspace-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      
      {/* Workspace Tabs Header - only show when not in split layout */}
      {!isSplitLayout && (
        <div className="tabs-header" style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.2)' }}>
          <button
            className={`tab-btn ${activeWorkspaceTab === 'designer' ? 'active' : ''}`}
            onClick={() => onSetWorkspaceTab('designer')}
            style={{ flex: 1, padding: '10px 0', textAlign: 'center', fontSize: '0.75rem' }}
          >
            Form Designer
          </button>
          <button
            className={`tab-btn ${activeWorkspaceTab === 'code' ? 'active' : ''}`}
            onClick={() => onSetWorkspaceTab('code')}
            style={{ flex: 1, padding: '10px 0', textAlign: 'center', fontSize: '0.75rem' }}
          >
            ChihuahuaScript Code Editor
          </button>
        </div>
      )}

      {isSplitLayout ? (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Left panel: Visual Block Canvas */}
          <div style={{ flex: 1.1, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-subtle)', overflow: 'hidden' }}>
            <div style={{ padding: '6px 12px', background: 'rgba(212, 175, 55, 0.05)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--gold-primary)', borderBottom: '1px solid var(--border-subtle)' }}>
              Fragrance Architecture Block Canvas
            </div>
            {renderDesigner()}
          </div>
          {/* Right panel: ChihuahuaScript Editor */}
          <div style={{ flex: 0.9, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-app-dark)' }}>
            <div style={{ padding: '6px 12px', background: 'rgba(155, 81, 224, 0.05)', fontSize: '0.72rem', fontWeight: 600, color: '#c592ff', borderBottom: '1px solid var(--border-subtle)' }}>
              ChihuahuaScript Code Editor
            </div>
            {renderCodeEditor()}
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {activeWorkspaceTab === 'designer' ? renderDesigner() : renderCodeEditor()}
        </div>
      )}
    </div>
  );
}
