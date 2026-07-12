export interface RawMaterial {
  id?: string;
  name: string;
  casNumber: string;
  pricePerGram: number;
  isDilution?: boolean;
  activeMaterial?: string;
  solvent?: string;
  activePercent?: number; // e.g., 0.1 for 10%
  notes?: string;
  supplier?: string;
  strength?: string | number; // e.g. "500%" or 5.0
  getStrength?: () => number;
  setStrength?: (val: string | number) => void;
  scale?: (intended: number) => number;
}

export type LineType = 'RM' | 'Base' | 'Concept';

export interface IngredientLine {
  id: string;
  name: string;        // Material name, Base name, or Concept name
  type: LineType;
  amountExpr: string;  // E.g. "10", "15%", "Bergamot * 0.3", "RoseToCitrusRatio * 50"
  supplier?: string;   // Selected supplier (only for RM)
}

export interface ScentLimit {
  id: string;
  materialName: string;
  operator: '<=' | '>=' | '==';
  value: string;       // percentage limit e.g. "0.1" or "GlobalOakmossLimit"
}

export interface ScentBind {
  id: string;
  conceptName: string;
  targetName: string;  // Concrete material or base
  strength?: string;   // Strength override e.g. "150%" or "1.5"
}

export interface ScentConstant {
  id: string;
  name: string;
  value: string;       // Constant value or expression e.g. "0.4" or "15%"
}

export interface ScentImport {
  id: string;
  importPath: string; // Target project name
  specifiers?: string[]; // Specific block names to import
}

export type RelationshipType = 
  | 'Heart'
  | 'Modifier'
  | 'Diffuser'
  | 'Blender'
  | 'Bridge'
  | 'Fixative'
  | 'Pivot Note'
  | 'Juxtaposition / Contrast'
  | 'Parent-Child / Hierarchical'
  | 'Synergy / Enhancement'
  | 'Suppression / Masking'
  | 'Custom';

export interface ScentRelation {
  id: string;
  sourceName: string;
  targetName: string;
  type: RelationshipType;
  description?: string;
}

export interface ScentConcept {
  id: string;
  name: string;
  docstring?: string;
  defaultValue: string; // e.g. "Florosa | Fraterworks" or just "Florosa"
  strength?: string;    // Odor strength e.g., "500%" or "10"
}

export interface ScentBlock {
  id: string;
  name: string;        // Unique identifier in DSL (e.g. RoseBase)
  type: 'base' | 'formula';
  docstring?: string;   // JSDoc-style comments
  targetWeight?: number; // e.g., 10 (grams) for formulas
  targetUnit?: string;   // parsed unit e.g. "g" or "ml"
  lines: IngredientLine[];
  binds?: ScentBind[];
  limits?: ScentLimit[];
  relationships?: ScentRelation[];
  strength?: string;    // Concept strength if block is parsed as a concept template
}

export interface UnrolledIngredient {
  name: string;
  supplier: string;
  casNumber: string;
  notes: string;
  weight: number;      // physical weight in grams
  percentage: number;  // percentage of final total formula
  cost: number;        // cost in currency units
  path: string[];      // trace e.g., ["MyPerfume", "RoseBase"]
}

// Representing the hierarchy tree for visualization
export interface ScentNode {
  id: string;
  name: string;
  type: 'formula' | 'base' | 'concept' | 'RM';
  partsExpr?: string;
  resolvedParts?: number;
  resolvedWeight?: number;
  percentage?: number;
  supplier?: string;
  children?: ScentNode[];
  boundTo?: string;    // If it's a concept, what was it bound to
  strength?: number;   // Strength factor used to divide intended weight
  intendedWeight?: number; // Intended olfactory impact weight
}

export interface LimitAudit {
  id: string;
  materialName: string;
  limitValue: number;  // limit percentage e.g. 0.1%
  actualValue: number; // actual percentage e.g. 0.12%
  operator: '<=' | '>=' | '==';
  passed: boolean;
  definedIn: string;   // block name where limit was declared
}

export interface CompilerResult {
  unrolled: UnrolledIngredient[];
  hierarchy: ScentNode | null;
  warnings: string[];
  audits: LimitAudit[];
  activeBreakdown?: { name: string; weight: number }[];
  solventBreakdown?: { name: string; weight: number }[];
}

export interface ScentProject {
  id: string;
  name: string;
  blocks: ScentBlock[];
  concepts: ScentConcept[];
  constants: ScentConstant[];
  imports?: ScentImport[];
  brief?: string;
}
