// @ts-ignore
import { Parser } from 'expr-eval';
import type {
  RawMaterial,
  ScentBlock,
  ScentBind,
  ScentConstant,
  ScentConcept,
  UnrolledIngredient,
  ScentNode,
  LimitAudit,
  CompilerResult,
  ScentImport,
  ScentProject
} from './types';

// Helper to dynamically attach getters, setters, and scale methods for strength scaling
export const attachStrengthMethods = (obj: any) => {
  if (!obj) return;
  if (!obj.getStrength) {
    Object.defineProperty(obj, 'getStrength', {
      value: function() {
        let str = (this as any).strength;
        if (str === undefined || str === null) return 1.0;
        if (typeof str === 'string') {
          const clean = str.trim();
          if (clean.endsWith('%')) {
            return (parseFloat(clean.slice(0, -1)) || 100) / 100;
          }
          return parseFloat(clean) || 1.0;
        }
        return typeof str === 'number' ? str : 1.0;
      },
      writable: true,
      configurable: true
    });
  }
  if (!obj.setStrength) {
    Object.defineProperty(obj, 'setStrength', {
      value: function(val: any) {
        (this as any).strength = val;
      },
      writable: true,
      configurable: true
    });
  }
  if (!obj.scale) {
    Object.defineProperty(obj, 'scale', {
      value: function(intended: number) {
        const factor = (this as any).getStrength();
        return factor > 0 ? intended / factor : intended;
      },
      writable: true,
      configurable: true
    });
  }
};

interface ParseResult {
  blocks: ScentBlock[];
  concepts: ScentConcept[];
  constants: ScentConstant[];
  imports: ScentImport[];
  warnings?: string[];
}

/**
 * Parses a ChihuahuaScript code string into blocks, concepts, and constants.
 */
export function parseScentScript(code: string): ParseResult {
  const blocks: ScentBlock[] = [];
  const concepts: ScentConcept[] = [];
  const constants: ScentConstant[] = [];
  const imports: ScentImport[] = [];
  const warnings: string[] = [];

  const seenBlockNames = new Set<string>();
  const seenConstantNames = new Set<string>();
  let braceCount = 0;

  const lines = code.split('\n');
  let currentDocstringLines: string[] = [];
  let isInsideDocstring = false;

  let currentBlock: ScentBlock | null = null;
  let currentConcept: ScentConcept | null = null;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    let line = lines[lineIdx].trim();

    // Count braces (excluding docstrings and comments)
    if (!isInsideDocstring && !line.startsWith('//')) {
      const cleanForBraces = line.includes('//') ? line.split('//')[0] : line;
      for (const char of cleanForBraces) {
        if (char === '{') braceCount++;
        if (char === '}') braceCount--;
      }
    }

    if (!line) continue;

    // Strip trailing inline comments (except inside docstrings)
    if (!isInsideDocstring && line.includes('//')) {
      line = line.split('//')[0].trim();
      if (!line) continue;
    }

    // 1. Docstring parsing
    if (line.startsWith('/**')) {
      isInsideDocstring = true;
      currentDocstringLines = [];
      const cleanLine = line.replace('/**', '').trim();
      if (cleanLine) currentDocstringLines.push(cleanLine);
      if (line.endsWith('*/')) {
        isInsideDocstring = false;
      }
      continue;
    }

    if (isInsideDocstring) {
      if (line.endsWith('*/')) {
        isInsideDocstring = false;
        const cleanLine = line.replace('*/', '').trim();
        if (cleanLine) currentDocstringLines.push(cleanLine);
      } else {
        const cleanLine = line.replace(/^\s*\*\s?/, '').trim();
        currentDocstringLines.push(cleanLine);
      }
      continue;
    }

    // Skip line comments
    if (line.startsWith('//')) continue;

    // 1.5 Parse Imports
    // Pattern 1: import "Project Name";
    const importMatch = line.match(/^import\s+(["'])(.+?)\1;?$/);
    if (importMatch) {
      imports.push({
        id: 'import_' + Math.random().toString(36).substring(2, 9),
        importPath: importMatch[2].trim()
      });
      currentDocstringLines = [];
      continue;
    }

    // Pattern 2: import { A, B } from "Project Name";
    const importFromMatch = line.match(/^import\s*\{\s*([a-zA-Z0-9_\s,]+)\s*\}\s*from\s*(["'])(.+?)\2;?$/);
    if (importFromMatch) {
      const specifiers = importFromMatch[1].split(',').map(s => s.trim()).filter(Boolean);
      imports.push({
        id: 'import_' + Math.random().toString(36).substring(2, 9),
        importPath: importFromMatch[3].trim(),
        specifiers
      });
      currentDocstringLines = [];
      continue;
    }

    // 2. Global constant parsing
    const constMatch = line.match(/^const\s+([a-zA-Z0-9_-]+)\s*=\s*([^;]+);?$/);
    if (constMatch) {
      const name = constMatch[1].trim();
      if (seenConstantNames.has(name.toLowerCase())) {
        warnings.push(`Syntax warning: Duplicate constant name "${name}" defined. The last definition will override previous ones.`);
      }
      seenConstantNames.add(name.toLowerCase());

      constants.push({
        id: 'const_' + Math.random().toString(36).substring(2, 9),
        name,
        value: constMatch[2].trim()
      });
      currentDocstringLines = []; // consume docstring
      continue;
    }

    // 3. Concept block start
    const conceptStartMatch = line.match(/^concept\s+([a-zA-Z0-9_-]+)\s*\{$/);
    if (conceptStartMatch) {
      const name = conceptStartMatch[1].trim();
      if (seenBlockNames.has(name.toLowerCase())) {
        warnings.push(`Syntax warning: Duplicate block name "${name}" defined. The last definition will override previous ones.`);
      }
      seenBlockNames.add(name.toLowerCase());

      currentConcept = {
        id: 'concept_' + Math.random().toString(36).substring(2, 9),
        name,
        defaultValue: 'Florosa', // Fallback
        docstring: currentDocstringLines.length > 0 ? currentDocstringLines.join('\n') : undefined
      };
      attachStrengthMethods(currentConcept);
      currentDocstringLines = [];
      continue;
    }

    // 4. Base / Formula block start
    const blockStartMatch = line.match(/^(base|formula)\s+([a-zA-Z0-9_-]+)\s*\{$/);
    if (blockStartMatch) {
      const name = blockStartMatch[2].trim();
      if (seenBlockNames.has(name.toLowerCase())) {
        warnings.push(`Syntax warning: Duplicate block name "${name}" defined. The last definition will override previous ones.`);
      }
      seenBlockNames.add(name.toLowerCase());

      currentBlock = {
        id: 'block_' + Math.random().toString(36).substring(2, 9),
        type: blockStartMatch[1] as 'base' | 'formula',
        name,
        lines: [],
        binds: [],
        limits: [],
        docstring: currentDocstringLines.length > 0 ? currentDocstringLines.join('\n') : undefined
      };
      currentDocstringLines = [];
      continue;
    }

    // 5. Block end
    if (line === '}') {
      if (currentConcept) {
        concepts.push(currentConcept);
        currentConcept = null;
      } else if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      continue;
    }

    // 6. Parsing inside blocks
    if (currentConcept) {
      const defaultMatch = line.match(/^default:\s*(.+)$/i);
      if (defaultMatch) {
        currentConcept.defaultValue = defaultMatch[1].trim();
      }
      const strengthMatch = line.match(/^strength:\s*(.+)$/i);
      if (strengthMatch) {
        currentConcept.strength = strengthMatch[1].trim();
      }
    } else if (currentBlock) {
      // Parse formula target weight
      const targetMatch = line.match(/^target:\s*([0-9.]+)\s*([a-zA-Z]+)$/i);
      if (targetMatch && currentBlock.type === 'formula') {
        currentBlock.targetWeight = parseFloat(targetMatch[1]);
        currentBlock.targetUnit = targetMatch[2];
        continue;
      }

      // Parse concept bindings: bind ConceptName = TargetName [@ Strength]
      const bindMatch = line.match(/^bind\s+([a-zA-Z0-9_-]+)\s*=\s*(.+?)(?:\s*@\s*([0-9.%]+))?$/);
      if (bindMatch && currentBlock.type === 'formula') {
        const bindObj = {
          id: 'bind_' + Math.random().toString(36).substring(2, 9),
          conceptName: bindMatch[1].trim(),
          targetName: bindMatch[2].trim(),
          strength: bindMatch[3] ? bindMatch[3].trim() : undefined
        };
        attachStrengthMethods(bindObj);
        currentBlock.binds?.push(bindObj);
        continue;
      }

      // Parse ratio limits: limit ratio MaterialA : MaterialB <= 0.25
      const ratioLimitMatch = line.match(/^limit\s+ratio\s+([a-zA-Z0-9_\s-]+)\s*:\s*([a-zA-Z0-9_\s-]+)\s*(<=|>=|==)\s*([0-9./%:]+)$/);
      if (ratioLimitMatch) {
        currentBlock.limits?.push({
          id: 'limit_' + Math.random().toString(36).substring(2, 9),
          materialName: `${ratioLimitMatch[1].trim()}:${ratioLimitMatch[2].trim()}`,
          operator: ratioLimitMatch[3] as '<=' | '>=' | '==',
          value: ratioLimitMatch[4].trim()
        });
        continue;
      }

      // Parse safety limits: limit MaterialName <= 0.1%
      const limitMatch = line.match(/^limit\s+([a-zA-Z0-9_\s-]+)\s*(<=|>=)\s*([a-zA-Z0-9_.]+)%?$/);
      if (limitMatch) {
        currentBlock.limits?.push({
          id: 'limit_' + Math.random().toString(36).substring(2, 9),
          materialName: limitMatch[1].trim(),
          operator: limitMatch[2] as '<=' | '>=',
          value: limitMatch[3].trim()
        });
        continue;
      }

      // Parse relation: relation SourceName -> TargetName : Type
      const relationMatch = line.match(/^relation\s+([a-zA-Z0-9_\s-]+)\s*->\s*([a-zA-Z0-9_\s-]+)\s*:\s*(.+)$/i);
      if (relationMatch) {
        if (!currentBlock.relationships) {
          currentBlock.relationships = [];
        }
        currentBlock.relationships.push({
          id: 'rel_' + Math.random().toString(36).substring(2, 9),
          sourceName: relationMatch[1].trim(),
          targetName: relationMatch[2].trim(),
          type: relationMatch[3].trim() as any
        });
        continue;
      }

      // Parse ingredient line: name : amountExpr : supplier (or backward compatible pipe)
      let parts = line.split('|').map(p => p.trim());
      if (parts.length === 1 && line.includes(':')) {
        parts = line.split(':').map(p => p.trim());
      }
      if (parts.length > 0 && parts[0]) {
        currentBlock.lines.push({
          id: 'line_' + Math.random().toString(36).substring(2, 9),
          name: parts[0],
          type: 'RM', // Dynamically resolved later
          amountExpr: parts[1] || '10',
          supplier: parts[2] || undefined
        });
      }
    }
  }

  // Check for open blocks at the end
  if (currentBlock) {
    warnings.push(`Syntax warning: Block "${currentBlock.name}" was left open at the end of the script (missing closing '}').`);
    blocks.push(currentBlock);
  }
  if (currentConcept) {
    warnings.push(`Syntax warning: Concept "${currentConcept.name}" was left open at the end of the script (missing closing '}').`);
    concepts.push(currentConcept);
  }

  if (braceCount !== 0) {
    warnings.push(`Syntax warning: Unmatched curly braces in script. Net brace count is ${braceCount > 0 ? '+' : ''}${braceCount} (needs ${Math.abs(braceCount)} more ${braceCount > 0 ? '}' : '{'}).`);
  }

  return { blocks, concepts, constants, imports, warnings };
}

/**
 * Generates ChihuahuaScript code from blocks, concepts, and constants.
 */
export function generateScentScript(
  blocks: ScentBlock[],
  concepts: ScentConcept[],
  constants: ScentConstant[],
  imports?: ScentImport[]
): string {
  const parts: string[] = [];

  // 0. Generate Imports
  if (imports && imports.length > 0) {
    imports.forEach(imp => {
      if (imp.specifiers && imp.specifiers.length > 0) {
        parts.push(`import { ${imp.specifiers.join(', ')} } from "${imp.importPath}";`);
      } else {
        parts.push(`import "${imp.importPath}";`);
      }
    });
    parts.push(''); // newline separator
  }

  // 1. Generate Constants
  if (constants.length > 0) {
    constants.forEach(c => {
      parts.push(`const ${c.name} = ${c.value}`);
    });
    parts.push(''); // newline separator
  }

  // Helper for docstrings
  const formatDocstring = (doc?: string) => {
    if (!doc) return '';
    const lines = doc.split('\n').map(l => ` * ${l}`).join('\n');
    return `/**\n${lines}\n */\n`;
  };

  // 2. Generate Concepts
  concepts.forEach(c => {
    const doc = formatDocstring(c.docstring);
    const strengthLine = c.strength ? `\n  strength: ${c.strength}` : '';
    const cleanDefault = c.defaultValue.replace(/\s*\|\s*/g, ' : ');
    parts.push(`${doc}concept ${c.name} {\n  default: ${cleanDefault}${strengthLine}\n}`);
    parts.push('');
  });

  // 3. Generate Bases & Formulas
  blocks.forEach(b => {
    const doc = formatDocstring(b.docstring);
    const header = `${b.type} ${b.name} {`;
    const body: string[] = [];

    if (b.type === 'formula' && b.targetWeight !== undefined) {
      body.push(`  target: ${b.targetWeight}g`);
    }

    // Ingredients
    b.lines.forEach(l => {
      const lineParts = [l.name, l.amountExpr];
      if (l.supplier) {
        lineParts.push(l.supplier);
      }
      body.push(`  ${lineParts.join(' : ')}`);
    });

    // Binds
    if (b.binds && b.binds.length > 0) {
      b.binds.forEach(bind => {
        const strengthStr = bind.strength ? ` @ ${bind.strength}` : '';
        body.push(`  bind ${bind.conceptName} = ${bind.targetName}${strengthStr}`);
      });
    }

    // Limits
    if (b.limits && b.limits.length > 0) {
      b.limits.forEach(lim => {
        if (lim.materialName.includes(':')) {
          const [matA, matB] = lim.materialName.split(':');
          body.push(`  limit ratio ${matA} : ${matB} ${lim.operator} ${lim.value}`);
        } else {
          const suffix = (isNaN(Number(lim.value)) || lim.value.endsWith('%')) ? '' : '%';
          body.push(`  limit ${lim.materialName} ${lim.operator} ${lim.value}${suffix}`);
        }
      });
    }

    // Relationships
    if (b.relationships && b.relationships.length > 0) {
      b.relationships.forEach(rel => {
        body.push(`  relation ${rel.sourceName} -> ${rel.targetName} : ${rel.type}`);
      });
    }

    parts.push(`${doc}${header}\n${body.join('\n')}\n}`);
    parts.push('');
  });

  return parts.join('\n').trim();
}

/**
 * Evaluates the amount expressions within a block to absolute parts numbers.
 * Resolves constants, percentages, and algebraic relations.
 */
export function resolveBlockParts(
  block: ScentBlock,
  constants: ScentConstant[],
  warnings: string[]
): { [lineId: string]: number } {
  const coeffConst: { [lineId: string]: number } = {};
  const coeffTotal: { [lineId: string]: number } = {};
  const resolved: { [lineId: string]: boolean } = {};

  const nameToLineId: { [name: string]: string } = {};
  block.lines.forEach(l => {
    nameToLineId[l.name] = l.id;
    coeffConst[l.id] = 0;
    coeffTotal[l.id] = 0;
    resolved[l.id] = false;
  });

  const unresolvedLines = [...block.lines];

  // Helper to expand global constants in expression (for backwards compatibility)
  const expandConstants = (exprStr: string): string => {
    let result = exprStr.trim();
    constants.forEach(c => {
      const regex = new RegExp(`\\b${c.name}\\b`, 'g');
      const cleanVal = c.value.endsWith('%') ? c.value.slice(0, -1) : c.value;
      result = result.replace(regex, cleanVal);
    });
    return result;
  };

  // Helper to resolve random expressions: random(10, 20) or random(2%, 5%)
  const resolveRandom = (exprStr: string): string => {
    let result = exprStr.trim();
    const match = result.match(/^random\(\s*([0-9.]+%?)\s*,\s*([0-9.]+%?)\s*\)$/i);
    if (match) {
      const isPct = match[1].endsWith('%') || match[2].endsWith('%');
      const min = parseFloat(match[1]);
      const max = parseFloat(match[2]);
      if (!isNaN(min) && !isNaN(max)) {
        const randVal = min + Math.random() * (max - min);
        return isPct ? `${randVal.toFixed(3)}%` : randVal.toFixed(3);
      }
    }
    return result;
  };

  // Initialize expr-eval parser
  const parser = new Parser();

  // Create active context for evaluation. It contains all constants as variables.
  const evaluationContext: { [key: string]: number } = {};
  constants.forEach(c => {
    const cleanVal = c.value.endsWith('%') ? c.value.slice(0, -1) : c.value;
    evaluationContext[c.name] = parseFloat(cleanVal) || 0;
  });
  // Helper to map raw material names in expressions to safe variables
  const mapNamesToSafeVars = (exprStr: string): string => {
    let result = exprStr;
    const sortedLines = [...block.lines].sort((a, b) => b.name.length - a.name.length);
    sortedLines.forEach(l => {
      const escapedName = l.name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(escapedName, 'g');
      result = result.replace(regex, `rm_${l.id}`);
    });
    return result;
  };

  // Resolve direct expressions topologically
  const maxIterations = block.lines.length * 2;
  for (let iter = 0; iter < maxIterations; iter++) {
    if (unresolvedLines.length === 0) break;
    let resolvedAnyInThisIter = false;

    for (let i = unresolvedLines.length - 1; i >= 0; i--) {
      const line = unresolvedLines[i];
      let expr = resolveRandom(expandConstants(line.amountExpr)).trim();

      // Check if this line is a percentage (ends with %)
      const isPercentage = expr.endsWith('%');
      if (isPercentage) {
        expr = expr.slice(0, -1).trim();
      }

      // Map names to safe variables
      expr = mapNamesToSafeVars(expr);

      try {
        // Parse expression
        const parsedExpr = parser.parse(expr);
        // Find variables needed for this expression
        const variables = parsedExpr.variables();
        
        // Check if all needed variables are resolved in the context
        const builtInFunctions = new Set([
          'min', 'max', 'random', 'rand', 'sqrt', 'sin', 'cos', 'tan', 'abs', 'ceil', 'floor', 'round', 'pow', 'log', 'exp'
        ]);
        const unresolvedVars = variables.filter(v => !builtInFunctions.has(v) && evaluationContext[v] === undefined);
        const allVarsResolved = unresolvedVars.length === 0;

        if (allVarsResolved) {
          // Evaluate using current context
          const val = parsedExpr.evaluate(evaluationContext);
          
          if (isPercentage) {
            coeffConst[line.id] = 0;
            coeffTotal[line.id] = isNaN(val) ? 0 : val / 100;
          } else {
            coeffConst[line.id] = isNaN(val) ? 0 : val;
            coeffTotal[line.id] = 0;
          }

          // Register in the resolved list
          resolved[line.id] = true;
          // Add this ingredient's value to the evaluation context so other lines can reference it
          if (!isPercentage) {
            evaluationContext[line.name] = val;
            evaluationContext[`rm_${line.id}`] = val;
          }

          unresolvedLines.splice(i, 1);
          resolvedAnyInThisIter = true;
        }
      } catch (err) {
        // Expression has syntax errors or refers to unresolved names. Skip for now, resolve later.
      }
    }

    if (!resolvedAnyInThisIter) {
      break;
    }
  }

  // Handle remaining unresolved lines
  unresolvedLines.forEach(line => {
    warnings.push(`In block "${block.name}": Cannot resolve amount expression "${line.amountExpr}" for raw material or block "${line.name}". Please check if there is a cyclic mathematical relationship or a missing name.`);
    coeffConst[line.id] = 0;
    coeffTotal[line.id] = 0;
    resolved[line.id] = true;
  });

  // Calculate total parts T
  const sumConst = Object.values(coeffConst).reduce((sum, v) => sum + v, 0);
  const sumTotal = Object.values(coeffTotal).reduce((sum, v) => sum + v, 0);

  let T = 0;
  if (sumTotal > 1.0 || (sumTotal === 1.0 && sumConst > 0)) {
    warnings.push(`In block "${block.name}": Total percentage coefficients sum up to ${(sumTotal * 100).toFixed(1)}% which is over-constrained (must be strictly less than 100% to allow constants).`);
    T = sumConst > 0 ? sumConst : 100;
  } else if (sumTotal === 1.0 && sumConst === 0) {
    T = 100; // Pure percentage formula fallback
  } else {
    T = sumConst / (1 - sumTotal);
  }

  // If T <= 0, we fallback to T = 100 to avoid zero or negative parts
  if (T <= 0) {
    T = 100;
  }

  // Calculate actual parts for each line
  const resolvedParts: { [lineId: string]: number } = {};
  block.lines.forEach(l => {
    resolvedParts[l.id] = coeffConst[l.id] + coeffTotal[l.id] * T;
  });

  return resolvedParts;
}

/**
 * Compiles ChihuahuaScript blocks, concepts, and constants into a final
 * unrolled, consolidated compounding spreadsheet and runs safety audits.
 */
export function compileScentScript(
  blocks: ScentBlock[],
  concepts: ScentConcept[],
  constants: ScentConstant[],
  mainFormulaId: string,
  rawMaterials: RawMaterial[],
  allProjects?: ScentProject[],
  imports?: ScentImport[]
): CompilerResult {
  const warnings: string[] = [];
  const audits: LimitAudit[] = [];
  const unrolledAccumulator: UnrolledIngredient[] = [];

  const blockMap = new Map<string, ScentBlock>();
  const conceptMap = new Map<string, ScentConcept>();
  const constantMap = new Map<string, ScentConstant>();

  // If we have imported projects, resolve and load their blocks, concepts, and constants first
  if (allProjects && imports && imports.length > 0) {
    imports.forEach(imp => {
      const targetProj = allProjects.find(p => p.name.toLowerCase().trim() === imp.importPath.toLowerCase().trim());
      if (targetProj) {
        // Load constants
        targetProj.constants.forEach(c => {
          constantMap.set(c.name, c);
        });

        // Load blocks and concepts
        if (imp.specifiers && imp.specifiers.length > 0) {
          const specSet = new Set(imp.specifiers.map(s => s.toLowerCase().trim()));
          
          targetProj.blocks.forEach(b => {
            if (specSet.has(b.name.toLowerCase().trim())) {
              blockMap.set(b.name, b);
            }
          });

          targetProj.concepts.forEach(c => {
            if (specSet.has(c.name.toLowerCase().trim())) {
              conceptMap.set(c.name, c);
            }
          });
        } else {
          targetProj.blocks.forEach(b => {
            blockMap.set(b.name, b);
          });
          targetProj.concepts.forEach(c => {
            conceptMap.set(c.name, c);
          });
        }
      } else {
        warnings.push(`Import warning: Target project "${imp.importPath}" could not be found in the current workspace.`);
      }
    });
  }

  // Load local blocks/concepts/constants, overriding imported ones (local takes precedence)
  blocks.forEach(b => blockMap.set(b.name, b));
  concepts.forEach(c => conceptMap.set(c.name, c));
  constants.forEach(c => constantMap.set(c.name, c));

  const mergedConstants = Array.from(constantMap.values());

  // Check for volume units in global constants
  constants.forEach(c => {
    if (/[0-9.]+\s*(ml|mL|drops?|gtt|oz|fl\s*oz)/i.test(c.value)) {
      warnings.push(`Validation warning: Constant "${c.name}" uses a volume unit "${c.value}". ScentComposer enforces a weight-only compounding workflow. Please use numeric weights or percentages.`);
    }
  });

  // Check for volume units in blocks
  blocks.forEach(b => {
    // Check target unit
    if (b.type === 'formula' && b.targetUnit) {
      const unit = b.targetUnit.toLowerCase();
      if (unit !== 'g' && unit !== 'grams') {
        warnings.push(`Validation warning: Formula "${b.name}" uses an invalid target weight unit "${b.targetUnit}". ScentComposer enforces a weight-only compounding workflow. Please specify target in "g" or "grams".`);
      }
    }
    
    // Check ingredient lines amountExpr
    b.lines.forEach(l => {
      if (/[0-9.]+\s*(ml|mL|drops?|gtt|oz|fl\s*oz)/i.test(l.amountExpr)) {
        warnings.push(`Validation warning: In block "${b.name}", raw material or block "${l.name}" uses a volume unit "${l.amountExpr}". ScentComposer enforces a weight-only compounding workflow. Please use numeric weights or percentages.`);
      }
    });
  });

  const mainFormula = blocks.find(b => b.id === mainFormulaId);
  if (!mainFormula) {
    return { unrolled: [], hierarchy: null, warnings: ['No active formula selected.'], audits: [] };
  }

  const matchMaterialNames = (fullName: string, queryName: string): boolean => {
    const clean = (name: string) => {
      return name
        .toLowerCase()
        .replace(/\s+from\s+[a-zA-Z0-9_\s-]+/gi, '') // Remove supplier suffix
        .replace(/\b\d+%\s+in\s+[a-zA-Z0-9_-]+/gi, '') // Remove dilutions (e.g. 10% in DPG)
        .replace(/\b\d+\s+dpg\b/gi, '') // Remove DPG markers
        .replace(/[^a-z0-9]/gi, '') // Keep only alphanumeric characters
        .trim();
    };

    const f = clean(fullName);
    const q = clean(queryName);
    
    if (!f || !q) return false;
    return f === q || f.includes(q) || q.includes(f);
  };

  // Helper to find raw material by name and supplier
  const findRawMaterial = (name: string, supplier?: string): RawMaterial | undefined => {
    const lookupName = name.toLowerCase().trim();
    const lookupSupplier = supplier?.toLowerCase().trim();
    
    let match: RawMaterial | undefined;
    if (lookupSupplier) {
      match = rawMaterials.find(rm => 
        rm.name.toLowerCase().trim() === lookupName && 
        rm.supplier?.toLowerCase().trim() === lookupSupplier
      );
    }
    if (!match) {
      match = rawMaterials.find(rm => rm.name.toLowerCase().trim() === lookupName);
    }
    
    // Fallback: If no exact match, try prefix / substring match prioritizing PerfumersWorld
    if (!match) {
      const candidates = rawMaterials.filter(rm => 
        rm.name.toLowerCase().includes(lookupName)
      );
      if (candidates.length > 0) {
        // Prioritize candidates with PerfumersWorld as supplier or in name
        match = candidates.find(c => 
          c.supplier?.toLowerCase().includes('perfumersworld') || 
          c.name.toLowerCase().includes('perfumersworld')
        );
        if (!match) {
          match = candidates[0];
        }
      }
    }

    if (match) {
      // Attach getters, setters, and scale methods dynamically
      if (!match.getStrength) {
        Object.defineProperty(match, 'getStrength', {
          value: function() {
            let str = (this as any).strength;
            if (str === undefined || str === null) return 1.0;
            if (typeof str === 'string') {
              const clean = str.trim();
              if (clean.endsWith('%')) {
                return (parseFloat(clean.slice(0, -1)) || 100) / 100;
              }
              return parseFloat(clean) || 1.0;
            }
            return typeof str === 'number' ? str : 1.0;
          },
          writable: true,
          configurable: true
        });
      }
      if (!match.setStrength) {
        Object.defineProperty(match, 'setStrength', {
          value: function(val: any) {
            (this as any).strength = val;
          },
          writable: true,
          configurable: true
        });
      }
      if (!match.scale) {
        Object.defineProperty(match, 'scale', {
          value: function(intended: number) {
            const factor = (this as any).getStrength();
            return factor > 0 ? intended / factor : intended;
          },
          writable: true,
          configurable: true
        });
      }
    }
    return match;
  };

  // Determine line types dynamically (Base, Concept, RM) based on name directories
  blocks.forEach(b => {
    b.lines.forEach(l => {
      if (blockMap.has(l.name)) {
        l.type = 'Base';
      } else if (conceptMap.has(l.name)) {
        l.type = 'Concept';
      } else {
        l.type = 'RM';
      }
    });
  });

  // Track constraints to run post-compilation safety audit checks
  interface CollectedLimit {
    materialName: string;
    operator: '<=' | '>=' | '==';
    value: string;
    definedIn: string;
  }
  const collectedLimits: CollectedLimit[] = [];

  // Helper to resolve concept target transitively
  const resolveTransitive = (startName: string, activeBinds: ScentBind[]): string | null => {
    let current = startName.trim();
    let visited = new Set<string>();
    while (conceptMap.has(current)) {
      if (visited.has(current)) {
        warnings.push(`Circular concept binding detected: ${Array.from(visited).join(' -> ')} -> ${current}`);
        return null;
      }
      visited.add(current);
      const nextBinding = activeBinds.find(b => b.conceptName === current);
      if (nextBinding) {
        current = nextBinding.targetName.trim();
      } else {
        const nextConceptDef = conceptMap.get(current);
        if (nextConceptDef && nextConceptDef.defaultValue) {
          const val = nextConceptDef.defaultValue;
          const separator = val.includes('|') ? '|' : ':';
          current = val.split(separator)[0].trim();
        } else {
          break;
        }
      }
    }
    return current;
  };

  // Helper to parse anonymous inline blend binds: Item1:80, Item2:20
  const parseInlineBlend = (blendStr: string): ScentBlock | null => {
    if (!blendStr.includes(':') && !blendStr.includes(',')) return null;

    const parts = blendStr.split(',');
    const lines: any[] = [];
    let index = 1;

    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      const colonIndex = trimmed.lastIndexOf(':');
      let name = trimmed;
      let amountExpr = '100'; // default ratio if not specified

      if (colonIndex !== -1) {
        name = trimmed.substring(0, colonIndex).trim();
        amountExpr = trimmed.substring(colonIndex + 1).trim();
      }

      // Check if it's a sub-concept to be transitively resolved later, or a known base
      let type: 'RM' | 'Base' | 'Concept' = 'RM';
      if (blockMap.has(name)) {
        type = 'Base';
      } else if (conceptMap.has(name)) {
        type = 'Concept';
      }

      lines.push({
        id: `anon_l_${index++}_${Math.random().toString(36).substring(2, 5)}`,
        name,
        type,
        amountExpr
      });
    }

    if (lines.length === 0) return null;

    return {
      id: 'anon_base_' + Math.random().toString(36).substring(2, 9),
      name: `Blend(${blendStr.substring(0, 30)}${blendStr.length > 30 ? '...' : ''})`,
      type: 'base',
      lines
    };
  };

  // Recursive unroller
  function unroll(
    block: ScentBlock,
    targetWeight: number,
    path: string[],
    parentBinds: ScentBind[]
  ): ScentNode {
    const node: ScentNode = {
      id: 'node_' + Math.random().toString(36).substring(2, 9),
      name: block.name,
      type: block.type,
      resolvedWeight: targetWeight,
      children: []
    };

    // Collect limits declared in this base
    if (block.limits && block.limits.length > 0) {
      block.limits.forEach(lim => {
        collectedLimits.push({
          materialName: lim.materialName,
          operator: lim.operator,
          value: lim.value,
          definedIn: block.name
        });
      });
    }

    // Merge bindings: current formula binds take precedence, but pass them down
    const activeBinds = [...(block.binds || []), ...parentBinds];

    const resolvedParts = resolveBlockParts(block, mergedConstants, warnings);
    const totalParts = Object.values(resolvedParts).reduce((sum, v) => sum + v, 0);

    block.lines.forEach(line => {
      const lineParts = resolvedParts[line.id] || 0;
      const lineWeight = totalParts > 0 ? (lineParts / totalParts) * targetWeight : 0;
      const linePct = targetWeight > 0 ? (lineWeight / targetWeight) * 100 : 0;

      // Handle Concept Nodes
      if (line.type === 'Concept') {
        const binding = activeBinds.find(b => b.conceptName === line.name);
        let resolvedTarget: string | null = null;
        let defaultSupplier: string | undefined;

        if (binding) {
          resolvedTarget = resolveTransitive(binding.targetName, activeBinds);
        } else {
          const conceptDef = conceptMap.get(line.name);
          if (conceptDef && conceptDef.defaultValue) {
            let parts = conceptDef.defaultValue.split('|').map(p => p.trim());
            if (parts.length === 1 && conceptDef.defaultValue.includes(':')) {
              parts = conceptDef.defaultValue.split(':').map(p => p.trim());
            }
            resolvedTarget = resolveTransitive(parts[0], activeBinds);
            defaultSupplier = parts[1] || undefined;
          }
        }

        if (!resolvedTarget) {
          // Unbound and no default
          warnings.push(`Concept "${line.name}" in block "${block.name}" is not bound to any raw material and has no default value. Skipping.`);
          node.children?.push({
            id: line.id,
            name: `[Unbound] ${line.name}`,
            type: 'concept',
            partsExpr: line.amountExpr,
            resolvedParts: lineParts,
            resolvedWeight: lineWeight,
            percentage: linePct
          });
          return;
        }

        // Resolve strength factor using the attached scale method
        const conceptDef = conceptMap.get(line.name);
        let scaleObj: any = conceptDef;
        if (binding && binding.strength) {
          scaleObj = binding;
        }

        if (scaleObj) {
          attachStrengthMethods(scaleObj);
        }
        if (conceptDef) {
          attachStrengthMethods(conceptDef);
        }

        const strengthFactor = scaleObj && scaleObj.getStrength ? scaleObj.getStrength() : 1.0;
        const adjustedWeight = scaleObj && scaleObj.scale ? scaleObj.scale(lineWeight) : lineWeight;
        const adjustedPct = targetWeight > 0 ? (adjustedWeight / targetWeight) * 100 : 0;

        // Determine if target resolves to a Base or a Raw Material
        const anonBlendBlock = parseInlineBlend(resolvedTarget);
        let targetType: 'RM' | 'Base' = 'RM';
        if (anonBlendBlock) {
          targetType = 'Base';
        } else if (blockMap.has(resolvedTarget)) {
          targetType = 'Base';
        }

        const conceptChildNode: ScentNode = {
          id: 'concept_node_' + Math.random().toString(36).substring(2, 9),
          name: line.name,
          type: 'concept',
          partsExpr: line.amountExpr,
          resolvedParts: lineParts,
          resolvedWeight: adjustedWeight,
          percentage: adjustedPct,
          boundTo: resolvedTarget,
          strength: strengthFactor,
          intendedWeight: lineWeight,
          children: []
        };

        if (targetType === 'RM') {
          const firstRmMatch = rawMaterials.find(rm => rm.name.toLowerCase().trim() === resolvedTarget!.toLowerCase().trim());
          const supplier = line.supplier || defaultSupplier || firstRmMatch?.supplier || 'Other/Unknown';
          const rmInfo = findRawMaterial(resolvedTarget!, supplier);
          const cas = rmInfo?.casNumber || '';
          const notes = rmInfo?.notes || '';
          const price = rmInfo?.pricePerGram || 0;
          const cost = adjustedWeight * price;

          unrolledAccumulator.push({
            name: resolvedTarget!,
            supplier,
            casNumber: cas,
            notes,
            weight: adjustedWeight,
            percentage: 0,
            cost,
            path: [...path, line.name, resolvedTarget!]
          });

          conceptChildNode.children?.push({
            id: 'line_' + Math.random().toString(36).substring(2, 9),
            name: resolvedTarget!,
            type: 'RM',
            resolvedParts: lineParts,
            resolvedWeight: adjustedWeight,
            percentage: 100,
            supplier
          });
        } else {
          // Bound to a sub-base or inline blend
          const nestedBlock = anonBlendBlock || blockMap.get(resolvedTarget!);
          if (nestedBlock) {
            const occurrences = path.filter(x => x === nestedBlock.name).length;
            if (occurrences >= 5 || adjustedWeight < 0.001) {
              if (occurrences >= 5) {
                warnings.push(`Recursion limit warning: Block "${nestedBlock.name}" has nested too deeply (5+ levels) along unrolling path [${path.join(' -> ')}]. Deep child nodes were omitted.`);
              }
              conceptChildNode.children?.push({
                id: 'rec_limit_' + Math.random().toString(36).substring(2, 9),
                name: `[Recursion Limit] ${nestedBlock.name}`,
                type: 'base',
                resolvedParts: lineParts,
                resolvedWeight: adjustedWeight,
                percentage: adjustedPct
              });
            } else {
              const baseNode = unroll(nestedBlock, adjustedWeight, [...path, line.name, nestedBlock.name], activeBinds);
              conceptChildNode.children?.push(baseNode);
            }
          }
        }

        node.children?.push(conceptChildNode);
      } 
      // Handle ordinary Raw Materials (RM)
      else if (line.type === 'RM') {
        const firstRmMatch = rawMaterials.find(rm => rm.name.toLowerCase().trim() === line.name.toLowerCase().trim());
        const supplier = line.supplier || firstRmMatch?.supplier || 'Other/Unknown';
        const rmInfo = findRawMaterial(line.name, supplier);
        const cas = rmInfo?.casNumber || '';
        const notes = rmInfo?.notes || '';
        const price = rmInfo?.pricePerGram || 0;
        
        // Scale weight by RM's own strength!
        const adjustedRmWeight = rmInfo && rmInfo.scale ? rmInfo.scale(lineWeight) : lineWeight;
        const cost = adjustedRmWeight * price;

        unrolledAccumulator.push({
          name: line.name,
          supplier,
          casNumber: cas,
          notes,
          weight: adjustedRmWeight,
          percentage: 0,
          cost,
          path: [...path, line.name]
        });

        node.children?.push({
          id: line.id,
          name: line.name,
          type: 'RM',
          partsExpr: line.amountExpr,
          resolvedParts: lineParts,
          resolvedWeight: adjustedRmWeight,
          percentage: linePct,
          supplier
        });
      } 
      // Handle ordinary sub-Bases
      else {
        const nestedBlock = blockMap.get(line.name);
        if (!nestedBlock) {
          // Fallback RM treatment if block not found
          const firstRmMatch = rawMaterials.find(rm => rm.name.toLowerCase().trim() === line.name.toLowerCase().trim());
          const supplier = line.supplier || firstRmMatch?.supplier || 'Other/Unknown';
          const rmInfo = findRawMaterial(line.name, supplier);

          const adjustedRmWeight = rmInfo && rmInfo.scale ? rmInfo.scale(lineWeight) : lineWeight;

          unrolledAccumulator.push({
            name: line.name,
            supplier,
            casNumber: rmInfo?.casNumber || '',
            notes: rmInfo?.notes || '',
            weight: adjustedRmWeight,
            percentage: 0,
            cost: adjustedRmWeight * (rmInfo?.pricePerGram || 0),
            path: [...path, line.name]
          });

          node.children?.push({
            id: line.id,
            name: line.name,
            type: 'RM',
            partsExpr: line.amountExpr,
            resolvedParts: lineParts,
            resolvedWeight: adjustedRmWeight,
            percentage: linePct,
            supplier
          });
        } else {
          const occurrences = path.filter(x => x === line.name).length;
          if (occurrences >= 5 || lineWeight < 0.001) {
            if (occurrences >= 5) {
              warnings.push(`Recursion limit warning: Block "${line.name}" has nested too deeply (5+ levels) along unrolling path [${path.join(' -> ')}]. Deep child nodes were omitted.`);
            }
            node.children?.push({
              id: line.id,
              name: `[Recursion Limit] ${line.name}`,
              type: 'base',
              partsExpr: line.amountExpr,
              resolvedParts: lineParts,
              resolvedWeight: lineWeight,
              percentage: linePct
            });
          } else {
            const childNode = unroll(nestedBlock, lineWeight, [...path, line.name], activeBinds);
            childNode.partsExpr = line.amountExpr;
            childNode.resolvedParts = lineParts;
            childNode.percentage = linePct;
            node.children?.push(childNode);
          }
        }
      }
    });

    return node;
  }

  // Trigger unrolling starting from the main formula
  const initialWeight = mainFormula.targetWeight || 10;
  const hierarchyTree = unroll(mainFormula, initialWeight, [mainFormula.name], []);

  // Consolidate unrolled ingredients
  const consolidatedMap = new Map<string, UnrolledIngredient>();
  unrolledAccumulator.forEach(item => {
    const key = `${item.name.toLowerCase().trim()}::${item.supplier.toLowerCase().trim()}`;
    const existing = consolidatedMap.get(key);
    if (existing) {
      existing.weight += item.weight;
      existing.cost += item.cost;
    } else {
      consolidatedMap.set(key, { ...item });
    }
  });

  const consolidatedList = Array.from(consolidatedMap.values());
  const grandTotalWeight = consolidatedList.reduce((sum, item) => sum + item.weight, 0);

  // Compute final percentages
  consolidatedList.forEach(item => {
    item.percentage = grandTotalWeight > 0 ? (item.weight / grandTotalWeight) * 100 : 0;
  });

  consolidatedList.sort((a, b) => b.weight - a.weight);

  // 4. Run Safety Limits Auditing
  const activeWeightsMap = new Map<string, number>();
  const solventWeightsMap = new Map<string, number>();

  consolidatedList.forEach(item => {
    const rmInfo = findRawMaterial(item.name, item.supplier);
    if (rmInfo && rmInfo.isDilution && rmInfo.activeMaterial && rmInfo.activePercent !== undefined) {
      const activeWeight = item.weight * rmInfo.activePercent;
      const solventWeight = item.weight * (1 - rmInfo.activePercent);
      
      const activeName = rmInfo.activeMaterial.trim();
      const solventName = (rmInfo.solvent || 'DPG').trim();

      activeWeightsMap.set(activeName, (activeWeightsMap.get(activeName) || 0) + activeWeight);
      solventWeightsMap.set(solventName, (solventWeightsMap.get(solventName) || 0) + solventWeight);
    } else {
      const activeName = item.name.trim();
      activeWeightsMap.set(activeName, (activeWeightsMap.get(activeName) || 0) + item.weight);
    }
  });

  collectedLimits.forEach(limit => {
    if (limit.materialName.includes(':')) {
      const [matA, matB] = limit.materialName.split(':');

      let weightA = 0;
      let weightB = 0;
      activeWeightsMap.forEach((w, name) => {
        if (matchMaterialNames(name, matA)) weightA += w;
        if (matchMaterialNames(name, matB)) weightB += w;
      });

      const actualRatio = weightB > 0 ? weightA / weightB : 0;

      // Parse limit value (e.g. "1:4" -> 0.25, or "0.25" -> 0.25)
      let cleanValStr = limit.value;
      if (cleanValStr.endsWith('%')) cleanValStr = cleanValStr.slice(0, -1);

      let limitVal = 0;
      if (cleanValStr.includes(':')) {
        const [valA, valB] = cleanValStr.split(':').map(Number);
        limitVal = valB > 0 ? valA / valB : 0;
      } else if (cleanValStr.includes('/')) {
        const [valA, valB] = cleanValStr.split('/').map(Number);
        limitVal = valB > 0 ? valA / valB : 0;
      } else {
        limitVal = parseFloat(cleanValStr) || 0;
      }

      let passed = true;
      if (limit.operator === '<=') {
        passed = actualRatio <= limitVal + 0.0001;
      } else if (limit.operator === '>=') {
        passed = actualRatio >= limitVal - 0.0001;
      } else if (limit.operator === '==') {
        passed = Math.abs(actualRatio - limitVal) < 0.01;
      }

      audits.push({
        id: 'audit_' + Math.random().toString(36).substring(2, 9),
        materialName: `Ratio of ${matA} to ${matB}`,
        limitValue: limitVal,
        actualValue: actualRatio,
        operator: limit.operator,
        passed,
        definedIn: limit.definedIn
      });

      if (!passed) {
        warnings.push(
          `Ratio compliance breach: The ratio of "${matA}" to "${matB}" is ${actualRatio.toFixed(3)} (expected ${limit.operator} ${limit.value}) defined in "${limit.definedIn}".`
        );
      }
    } else {
      const lookup = limit.materialName;
      
      let actualWeight = 0;
      activeWeightsMap.forEach((w, name) => {
        if (matchMaterialNames(name, lookup)) {
          actualWeight += w;
        }
      });
      const actualPercent = grandTotalWeight > 0 ? (actualWeight / grandTotalWeight) * 100 : 0;

      // Resolve limit value (expand constants and parse decimal)
      let rawVal = limit.value;
      mergedConstants.forEach(c => {
        const regex = new RegExp(`\\b${c.name}\\b`, 'g');
        const cleanVal = c.value.endsWith('%') ? c.value.slice(0, -1) : c.value;
        rawVal = rawVal.replace(regex, cleanVal);
      });
      if (rawVal.endsWith('%')) rawVal = rawVal.slice(0, -1);
      const limitVal = parseFloat(rawVal) || 0;
      
      let passed = true;
      if (limit.operator === '<=') {
        passed = actualPercent <= limitVal;
      } else if (limit.operator === '>=') {
        passed = actualPercent >= limitVal;
      }

      audits.push({
        id: 'audit_' + Math.random().toString(36).substring(2, 9),
        materialName: limit.materialName,
        limitValue: limitVal,
        actualValue: actualPercent,
        operator: limit.operator,
        passed,
        definedIn: limit.definedIn
      });

      if (!passed) {
        warnings.push(
          `Safety compliance warning: "${limit.materialName}" is ${actualPercent.toFixed(3)}% of formulation active weight, which violates the safety limit constraint "${limit.operator} ${limitVal}%" defined in "${limit.definedIn}".`
        );
      }
    }
  });

  return {
    unrolled: consolidatedList,
    hierarchy: hierarchyTree,
    warnings,
    audits,
    activeBreakdown: Array.from(activeWeightsMap.entries()).map(([name, weight]) => ({ name, weight })),
    solventBreakdown: Array.from(solventWeightsMap.entries()).map(([name, weight]) => ({ name, weight }))
  };
}
