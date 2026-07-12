# ChihuahuaScript Reference Manual

Welcome to **ChihuahuaScript**, a domain-specific programming language designed for algorithmic fragrance creation, structural templates, and creative workshop collaboration. 

ChihuahuaScript models perfume formulas not merely as flat lists, but as **nested structures** with **algebraic relationships**, **abstract placeholders**, and **dilution-aware safety compliance**.

---

## 1. Core Philosophy

1. **Self-Documentation**: Formulas should convey their creative intent. Docstrings capture the "olfactory vibe" directly alongside the ingredients.
2. **Concept Abstraction**: Design the structural "skeleton" of a fragrance using abstract ideas (e.g., *CrispCitrus*, *VelvetAmber*) before deciding on concrete raw materials.
3. **Template Reuse**: Build base accords once, and reuse them across different formulas.
4. **Dynamic Adaptability**: Express ingredient amounts as mathematical relationships to others (e.g. "make Linalool 30% of Bergamot") so adjustments scale automatically.
5. **Dilution-Aware Compliance**: Declare safety and IFRA limits directly inside your bases. The compiler automatically resolves diluted raw materials to their active scent components during safety audits to prevent security gaps.

---

## 2. Syntax & Keywords

### Global Constants
Declare variables globally to tune ratios or concentration factors across multiple blocks.
```javascript
const RoseToCitrusRatio = 0.5;
const GlobalOakmossLimit = 0.15%;
```

### JSDoc Docstrings
Precede block declarations with JSDoc comments to document metadata:
* `@name`: Descriptive name.
* `@vibe`: Olfactory mood or description.
* `@notes`: Comma-separated list of notes/facets.
```javascript
/**
 * @name VelvetRose
 * @vibe Powdery, deep red rose with dark honey undertones
 * @notes floral, honey, warm, balsamic
 */
base VelvetRose { ... }
```

### Abstract Concepts (`concept`)
A `concept` is a structural placeholder that represents a vague idea or accord filter. It specifies an optional `default` raw material or sub-base, and an optional `strength` modifier to scale olfactory impact:
```javascript
concept CleanWoodyVibe {
  default: Iso E Super
  strength: 150% // Scales the material's impact down by requiring 150% weight (or vice versa)
}
```

### Bases (`base`)
Bases are reusable sub-formulas, accords, or sub-compounds. They contain lines of ingredients, safety limits, and sub-bases.
```javascript
base CitrusTop {
  Bergamot : 60 : Fraterworks
  Lemon : 30 : Fraterworks
  Linalool : 10 : AromaMore
  
  // Safety checks applied locally when this base is evaluated
  limit Lemon <= 15%
}
```

### Formulas (`formula`)
Formulas are the final compositions. They define target batch weights and bind abstract concepts to concrete raw materials or bases.
```javascript
formula FreshRoseChypre {
  target: 10g // Scaled output batch size
  
  CitrusTop : 120
  VelvetRose : CitrusTop * RoseToCitrusRatio
  CleanWoodyVibe : 50                  // Concept placeholder
  Oakmoss : 10
  
  // Dynamically map the concept to a concrete ingredient
  bind CleanWoodyVibe = Iso E Super
  
  // Audits consolidated Oakmoss percentage in the final blend
  limit Oakmoss <= GlobalOakmossLimit
}
```

---

## 3. Ratios, Delimiters, & Amount Expressions

### Colon Delimiter (`:`)
The colon `:` is the **preferred primary separator** for specifying ingredient details. It follows the layout:
`Ingredient Name : AmountExpression : Supplier`

*Example:*
```javascript
Verdox : 60 : PerfumersWorld
```
*Note: The pipe symbol (`|`) is fully backward-compatible with legacy scripts (e.g. `Verdox | 60 | PerfumersWorld`).*

### Dynamic Concept Bindings
Concepts can be bound to single materials or **multi-ingredient blends with ratios**:
```javascript
bind WoodyVibe = PEA : 80, Geraniol : 20
```
You can also append an inline strength override using `@` notation:
```javascript
bind NormalFloral = Geraniol @ 50% // Makes Geraniol twice as weak, scaling the physical amount added
```

### Expression Types
ChihuahuaScript supports five types of `AmountExpressions`:

| Expression Type | Example | Resolution Logic |
| :--- | :--- | :--- |
| **Constant parts** | `150` | A static parts weight. |
| **Percentage share** | `15%` or `GlobalLimit` | Defines a fixed percentage of the block's final total weight. |
| **Algebraic Relationship** | `Bergamot * 0.3` | Resolves to $30\%$ of the parts assigned to `Bergamot` in the same block. Supports `*` and `/` operators. |
| **Advanced Algebra** | `min(Bergamot, 60) * 2` | Supports multi-variable math, parenthetical groups, and functions (`min`, `max`, `sqrt`, `sin`, `cos`, `abs`, etc.) resolved topologically. |
| **Stochastic Variation** | `random(40, 80)` or `random(5%, 15%)` | Evaluates to a random value within the specified range upon each compile, introducing organic variation or generative paths. |

---

## 4. Mathematics of the Unrolling & Dilution Engine

When the compiler resolves a formula, it executes the following processing phases:

```mermaid
graph TD
    A[Raw ChihuahuaScript] --> B[AST Parser: parseScentScript]
    B --> C[Phase 1: Local ratio resolution]
    C --> D[Phase 2: Recursive unrolling & binds]
    D --> E[Phase 3: Active oil extraction & DPG carrier separation]
    E --> F[Phase 4: Safety & ratio limit audits]
    F --> G[Physical Compounding Sheet & Scaled Target Output]
```

### Weight-Only Enforcement Rule
ScentComposer enforces a weight-only compounding workflow. All formula targets, base part calculations, and raw material quantities must be specified as pure weights (using `g` or `grams` units for targets, and dimensionless parts/percentages internally). **Volume units (such as milliliters/ml or drops/drops) are strictly forbidden** by the compiler to maintain absolute density-invariant compliance. If any volume units are written, the compiler emits a validation warning:
`Validation warning: In block "AccordName", ingredient "MaterialName" uses a volume unit "X". Please use numeric weights.`

### Phase 1: Local Part Solving
For a single block, the relative weights (parts) are evaluated using a **topological algebra solver**:
1. All global constants are loaded into the evaluation context.
2. Direct numbers and percentages are resolved first.
3. Relations are resolved iteratively. If an expression references other ingredients, it waits until those dependencies resolve into numerical values, then evaluates the mathematical expression.
4. Total parts $T$ is solved to satisfy all percentage coefficients:
   $$T = \frac{\sum C_i}{1 - \sum P_i}$$
5. Once $T$ is computed, the absolute parts for each line are resolved: $V_i = C_i + P_i \times T$.

### Phase 2: Recursive Unrolling
Starting from the main formula with a physical `target` (e.g. `10g`):
1. The physical weight of each line $i$ is scaled relative to the total block parts.
2. If the line is a **Concept**, the compiler checks the formula's `bind` list. If bound to a target, it unrolls that target; otherwise, it falls back to the concept's `default` value.
3. If it is a **Base**, the compiler recursively unrolls the base, scaling its internal elements to sum up to exactly the scaled weight.
4. **Supplier-Aware Materialization**: When unrolling raw materials, the compiler matches both the ingredient name and the selected supplier (e.g. *PerfumersWorld* or *Fraterworks*) in the database, ensuring that notes, CAS numbers, and exact pricing/costing are derived from the correct supplier's datasheet.
5. **Recursion Safeguard Limit**: To allow creative self-referencing, the compiler unrolls recursive loops down to a maximum of **5 levels** or until the physical weight falls below **`0.001g`**, preventing infinite compile loops.

### Phase 3: Dilution Resolution & Consolidation
When raw materials are unrolled, the compiler queries their dilution properties from the database:
- If a raw material is marked as a dilution (e.g., `Oakmoss 10% in DPG` where `isDilution: true`, `activePercent: 0.1`, `activeMaterial: "Oakmoss"`, `solvent: "DPG"`):
  1. **Physical Compounding Sheet**: Remains listed under the physical dilution name (`Oakmoss 10% in DPG`) so the perfumer knows exactly what to weigh in the lab.
  2. **Active Scent Oil**: Its active fraction ($10\%$ of weight) is added to the active weight total of `Oakmoss`.
  3. **Solvent Carrier**: Its remaining fraction ($90\%$ of weight) is added to the solvent carrier weight total of `DPG`.
- If a material is not a dilution, its entire weight is added to the active weight of that material.

### Phase 4: Dilution-Aware Safety Audit
Rather than performing limit checks on the raw physical line names, **checks are run against the consolidated active component weights**:
- If `limit Oakmoss <= 0.1%` is declared, the compiler sums the active weight fractions of Oakmoss from all dilutions (e.g. `Oakmoss 10%` and `Oakmoss 1%`) and evaluates the final percentage of the total formulation weight.
- If the sum exceeds $0.1\%$, a **compliance alert** is logged.
- Dilution-aware calculation also applies to ratio checks (e.g., `limit ratio Oakmoss : DPG <= 0.05` verifies active scent weight vs carriers).

---

## 5. Advanced IDE & UI Features

### Finished Product Dilution Scaler
The compounding sheet footer includes a dynamic dilution calculator:
- Select a target concentration percentage (e.g., $15\%$ Eau de Parfum, $8\%$ Eau de Toilette).
- The IDE calculates:
  - **Target Finished Weight**: The total weight of the perfume bottle.
  - **Alcohol (Ethanol) to Add**: The amount of alcohol required to dilute the raw batch to the target percentage.
- *Safety Guard:* If the raw batch is already diluted below the target percentage (due to carriers present in the pre-diluted ingredients), a warning is displayed: `⚠️ Target concentration cannot be achieved.`

### Delayed Input Save Transactions
To prevent constant compilation lags and save database write quotas during typing:
- Values changed in the Visual Composer (names, weights, docstrings, limits) are buffered locally.
- Changes are committed and synchronized to Firestore only when the user **presses Enter** or **leaves the input field** (`onBlur`).

### Bracket Balance Monitor
The IDE displays a real-time monitor of curly braces `{` and `}` in the header:
- If braces are mismatched, a warning badge highlights the mismatch (e.g., `Unmatched braces (needs 1 more }`).
- This helps you identify structural syntax errors immediately without having to run a compilation.

---

## 6. Database Architecture & Relationship Schema (Nerd Mode)

The following schema maps the relational hierarchy of **miniChihuahua Web** and the **ScentComposer IDE** data structures stored inside **Cloud Firestore**.

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ COMPOSER_PROJECTS : owns
    USERS ||--o{ USER_RAW_MATERIALS : creates
    
    COMPOSER_PROJECTS ||--|{ SCENT_BLOCKS : contains
    COMPOSER_PROJECTS ||--o{ SCENT_CONCEPTS : contains
    COMPOSER_PROJECTS ||--o{ GLOBAL_CONSTANTS : contains
    COMPOSER_PROJECTS ||--o{ PROJECT_IMPORTS : "imports from"
    COMPOSER_PROJECTS ||--o{ BATCH_TRIALS : records
    
    PROJECT_IMPORTS }o--|| COMPOSER_PROJECTS : references
    
    SCENT_BLOCKS ||--o{ INGREDIENT_LINES : contains
    SCENT_BLOCKS ||--o{ LIMIT_RULES : contains
    SCENT_BLOCKS ||--o{ CONCEPT_BINDINGS : contains
    SCENT_BLOCKS ||--o{ OLFACTORY_RELATIONSHIPS : contains
    
    INGREDIENT_LINES }o--|| USER_RAW_MATERIALS : "references"
    INGREDIENT_LINES }o--|| PUBLIC_RAW_MATERIALS : "references"
    INGREDIENT_LINES }o--|| SCENT_BLOCKS : "nested base unrolling"
    INGREDIENT_LINES }o--|| SCENT_CONCEPTS : "concept placeholder"
    
    CONCEPT_BINDINGS }o--|| SCENT_CONCEPTS : "binds"
    CONCEPT_BINDINGS }o--|| USER_RAW_MATERIALS : "bind target"
    CONCEPT_BINDINGS }o--|| PUBLIC_RAW_MATERIALS : "bind target"
    CONCEPT_BINDINGS }o--|| SCENT_BLOCKS : "bind target base"
    
    LIMIT_RULES }o--|| USER_RAW_MATERIALS : checks
    LIMIT_RULES }o--|| PUBLIC_RAW_MATERIALS : checks
    
    OLFACTORY_RELATIONSHIPS }o--|| USER_RAW_MATERIALS : connects
    OLFACTORY_RELATIONSHIPS }o--|| PUBLIC_RAW_MATERIALS : connects
    OLFACTORY_RELATIONSHIPS }o--|| SCENT_CONCEPTS : connects
    
    USER_RAW_MATERIALS }o--|| REGULATORY_STANDARDS : audited-by
    PUBLIC_RAW_MATERIALS }o--|| REGULATORY_STANDARDS : audited-by
    
    USER_RAW_MATERIALS }o--o{ OLFACTORY_VOCABULARY : classified-as
    PUBLIC_RAW_MATERIALS }o--o{ OLFACTORY_VOCABULARY : classified-as
```

---

### Data Models & Schemas

#### 1. USERS Collection (`users/{uid}`)
Contains user-specific workspace configuration and global settings (e.g., supplier visibility filters).
```typescript
interface UserDocument {
  uid: string;
  email: string;
  displayName?: string;
  toggledSuppliers: string[]; // Active supplier filter whitelists synced in real-time
  createdAt: timestamp;
}
```

#### 2. COMPOSER_PROJECTS Collection (`users/{uid}/composerProjects/{projectId}`)
The primary storage document for the ScentComposer IDE workspaces. Represents an independent fragrance project containing bases, formulas, constants, and active concepts.
```typescript
interface ScentProject {
  id: string;          // proj_{timestamp}
  name: string;        // Project title
  blocks: ScentBlock[];
  concepts: ScentConcept[];
  constants: GlobalConstant[];
  updatedAt?: number;  // Epoch millisecond tracker for loop merging
}

interface ScentBlock {
  id: string;               // b_{timestamp}
  name: string;             // Identifier (e.g., VelvetRose, CitrusTop)
  type: 'base' | 'formula';
  targetWeight?: number;    // Absolute output weight (only for formulas, e.g. 10)
  docstring?: string;       // JSDoc: @name, @vibe, @notes
  lines: IngredientLine[];
}

interface ScentConcept {
  id: string;
  name: string;             // Concept identifier (e.g., WoodyVibe)
  defaultValue: string;     // Default fallback material name
  strength: string;         // Percentage string (e.g., "150%")
  docstring?: string;       // JSDoc vibe description
}

interface GlobalConstant {
  id: string;
  name: string;             // Variable name (e.g., RoseRatio)
  value: string;            // Amount expression (e.g., "0.5" or "10%")
}
```

#### 3. INGREDIENT_LINES Schema
Ingredients mapped within bases or formulas. They define how parts are allocated, safety limits, and concepts bindings.
```typescript
interface IngredientLine {
  id: string;
  name: string;             // Material, base, concept name, or limit rule
  type: 'RM' | 'Base' | 'Concept' | 'Limit' | 'RatioLimit';
  amountExpr: string;       // ChihuahuaScript amount expression (e.g., "CitrusTop * 0.5", "10%", "random(5, 10)")
  supplier?: string;        // Matched against material datasheets
  
  // Concept Bindings (only evaluated for formulas)
  bindTarget?: string;      // ScentBlock name or RawMaterial name
  bindRatios?: string;      // CSV ratio bindings (e.g. "PEA : 80, Geraniol : 20")
  bindStrength?: string;    // Strength override factor (e.g. "@ 50%")
}
```

#### 4. RAW_MATERIALS Collections
Material datasheets are split into two databases: the shared `publicRawMaterials` global directory and the user-specific custom `rawMaterials` sub-collection.

*   **Public Library**: `publicRawMaterials/{materialId}`
*   **User Directory**: `users/{uid}/rawMaterials/{materialId}`

```typescript
interface RawMaterial {
  id: string;               // Firestore doc ID or default_{index}
  name: string;             // Unique identifier (e.g., Calone 10% in DPG from PerfumersWorld)
  casNumber: string;        // Chemical CAS Registry number or compound breakdown
  pricePerGram: number;     // Cost factor ($/g) used in financial compilation
  supplier: string;         // Supplier (e.g., PerfumersWorld, Fraterworks)
  isDilution: boolean;      // Marks pre-diluted carrier compounds
  activeMaterial?: string;  // Active oil name (e.g., "Calone")
  solvent?: string;         // Carrier solvent (e.g., "DPG", "EtOH")
  activePercent?: number;   // Dilution multiplier (e.g., 0.1 for 10% dilutions)
  notes?: string;           // Odor descriptions, stability alerts
}
```
