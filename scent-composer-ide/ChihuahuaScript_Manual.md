# ChihuahuaScript Reference Manual
Welcome to **ChihuahuaScript**, a domain-specific programming language designed for algorithmic fragrance creation, structural templates, and creative workshop collaboration. 

ChihuahuaScript models perfume formulas not merely as flat lists, but as **nested structures** with **algebraic relationships**, **abstract placeholders**, and **dilution-aware safety compliance**.

---

## 1. Core Philosophy

1. **Self-Documentation**: Formulas should convey their creative intent. Docstrings capture the "olfactory vibe" directly alongside the ingredients.
2. **Concept Abstraction**: Design the structural "skeleton" of a fragrance using abstract ideas (e.g., *WoodNote*) before deciding on concrete raw materials.
3. **Template Reuse**: Build base accords once, and reuse them across different formulas.
4. **Dynamic Adaptability**: Express ingredient amounts as mathematical relationships to others (e.g. `Bergamot * 0.75`) so adjustments scale automatically.
5. **Dilution-Aware Compliance**: Declare safety and ratio limits directly inside your bases. The compiler automatically resolves diluted raw materials to their active scent components during safety audits to prevent security gaps.
6. **Weight-Only Enforcement**: To ensure physical reproducibility, all quantities are strictly tracked as mass weights. Volumetric descriptors (e.g. milliliters, drops) are rejected by the compiler.

---

## 2. Syntax & Keywords

### Global Constants
Declare variables globally to tune ratios or concentration factors across multiple blocks.
```javascript
const CitrusTotal = 80;
const RoseRatio = 0.75;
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
concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}
```

### Bases (`base`)
Bases are reusable sub-formulas, accords, or sub-compounds. They contain lines of ingredients, safety limits, and sub-bases.
```javascript
base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
  
  // Safety checks applied locally when this base is evaluated
  limit Lemon Essential Oil from PerfumersWorld <= 15%
}
```

### Formulas (`formula`)
Formulas are the final compositions. They define target batch weights and bind abstract concepts to concrete raw materials or bases.
```javascript
formula ColoniaRosada {
  target: 10g // Scaled output batch size
  
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
```

---

## 3. Ratios, Delimiters, & Amount Expressions

### Colon Delimiter (`:`)
The colon `:` is the **preferred primary separator** for specifying ingredient details. It follows the layout:
`Ingredient Name : AmountExpression : Supplier`

*Example:*
```javascript
Bergamot Essential Oil from PerfumersWorld : 60
```
*Note: The pipe symbol (`|`) is fully backward-compatible with legacy scripts (e.g. `Bergamot Essential Oil | 60 | PerfumersWorld`).*

### Dynamic Concept Bindings
Concepts can be bound to single materials or **multi-ingredient blends with ratios**:
```javascript
bind WoodyVibe = PEA : 80, Geraniol : 20
```
You can also append an inline strength override using `@` notation:
```javascript
bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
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

## 4. Central Progression Case Study: Colonia Rosada

To illustrate the features of ChihuahuaScript, we will build a classic citrus-rose-wood cologne named **Colonia Rosada**. We will progressively expand this formula's code to leverage the compiler's advanced features.

### Step 1: The Linear Formula
We start with a flat, linear formulation. The amounts are declared in simple parts (relative weights). The compiler unrolls these parts to sum to the specified target weight of $10\text{g}$.

```javascript
/**
 * Colonia Rosada - Step 1
 * A simple citrus-rose cologne with a sandalwood base.
 */
formula ColoniaRosada {
  target: 10g
  
  // Top notes
  Bergamot Essential Oil from PerfumersWorld : 60
  Lemon Essential Oil from PerfumersWorld : 20
  
  // Heart notes
  Rose de Mai Absolute from PerfumersWorld : 15
  
  // Base notes
  Sandalwood Essential Oil from PerfumersWorld : 5
}
```

Upon compilation, the total parts sum to $100$ ($60 + 20 + 15 + 5$). The physical weights scale as:
- **Bergamot**: $\frac{60}{100} \times 10\text{g} = 6.00\text{g}$
- **Lemon**: $\frac{20}{100} \times 10\text{g} = 2.00\text{g}$
- **Rose**: $\frac{15}{100} \times 10\text{g} = 1.50\text{g}$
- **Sandalwood**: $\frac{5}{100} \times 10\text{g} = 0.50\text{g}$

### Step 2: Introducing Global Constants
To adjust the citrus balance or rose proportions easily, we declare global constants. ChihuahuaScript supports algebraic calculations using constants.

```javascript
const CitrusTotal = 80;
const RoseRatio = 0.75; // 75% of the heart/base remainder

formula ColoniaRosada {
  target: 10g
  
  // Top notes scale relative to CitrusTotal
  Bergamot Essential Oil from PerfumersWorld : CitrusTotal * 0.75
  Lemon Essential Oil from PerfumersWorld : CitrusTotal * 0.25
  
  // Heart notes scale relative to RoseRatio
  Rose de Mai Absolute from PerfumersWorld : (100 - CitrusTotal) * RoseRatio
  
  // Base notes take the rest
  Sandalwood Essential Oil from PerfumersWorld : (100 - CitrusTotal) * (1 - RoseRatio)
}
```

### Step 3: Extracting Reusable Bases
To reuse the citrus and rose accords in other projects, we encapsulate them into separate `base` blocks. The main formula now references these bases.

```javascript
base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
}

base VelvetRose {
  Rose de Mai Absolute from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  
  FreshCitrus : 80
  VelvetRose : 15
  Sandalwood Essential Oil from PerfumersWorld : 5
}
```

### Step 4: Abstracting wood Notes with Concepts
We want the wood note in our base to remain abstract so that a perfumer can bind different materials (e.g., Sandalwood Essential Oil, Patchouli, or Cedarwood) depending on the variant. We declare a `concept` and place it in the formula.

```javascript
concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}

base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
}

base VelvetRose {
  Rose de Mai Absolute from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
```
Because we did not write a bind rule in the formula, the compiler automatically falls back to unrolling the `WoodNote` concept using its default material: `Sandalwood Essential Oil from PerfumersWorld`.

### Step 5: Dynamic Concept Bindings & Strength Scaling
Now we bind the concept to a specific material and override its odor strength to $150\%$. The compiler divides the physical weight allocated to the note by $1.5$ to account for its higher olfactory strength, scaling down the actual weight while maintaining the relative olfactory impact.

```javascript
concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}

base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
}

base VelvetRose {
  Rose de Mai Absolute from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  
  // Bind WoodNote to Sandalwood Essential Oil at 150% strength
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
```

### Step 6: Dilutions & Active Solvent Carrier Tracking
Pure Rose de Mai Absolute is extremely expensive. We decide to compound using a pre-diluted material from our database: `Rose de Mai Absolute 10% in DPG from PerfumersWorld`. The compiler automatically scales the active component and separates the carrier solvent weight.

```javascript
base VelvetRose {
  // Use pre-diluted rose
  Rose de Mai Absolute 10% in DPG from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}
```

When unrolling `VelvetRose` (allocated a physical weight of $1.5\text{g}$), the $1.2\text{g}$ fraction allocated to the Rose dilution resolves as:
- **Active Rose de Mai Absolute Scent Weight**: $1.2\text{g} \times 0.10 = 0.12\text{g}$
- **Solvent Carrier Weight (DPG)**: $1.2\text{g} \times 0.90 = 1.08\text{g}$

The compounding sheet lists `Rose de Mai Absolute 10% in DPG from PerfumersWorld : 1.20g` so the technician knows what to weigh, but safety limits evaluate the active $0.12\text{g}$ contribution.

### Step 7: Safety & Ratio Limits
To prevent skin sensitization, we set regulatory safety checks for Rose de Mai Absolute. We also define a ratio limit to ensure our top notes are always in balance.

```javascript
formula ColoniaRosada {
  target: 10g
  
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  
  // Safety Limit: Active Rose de Mai Absolute must not exceed 1.5% of total formula weight
  limit Rose de Mai Absolute from PerfumersWorld <= 1.5%
  
  // Structural Ratio Limit: Citrus must be between 4 and 6 times the Rose base weight
  limit ratio FreshCitrus : VelvetRose <= 5.5
  
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
```

### Step 8: Olfactory Relationships
To document the structural roles of our raw materials, we declare relationships using the `relation` keyword. This constructs the fragrance architecture dependency map.

```javascript
base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
  
  // Bergamot acts as a modifier to Lemon
  relation Bergamot Essential Oil from PerfumersWorld -> Lemon Essential Oil from PerfumersWorld : Modifier
}
```

### Step 9: Modular Imports
Finally, we separate our library into different files. We import our citrus base from an external shared project called `SummerAccords`.

```javascript
import { FreshCitrus } from "SummerAccords";

formula ColoniaRosada {
  target: 10g
  
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  
  limit Rose de Mai Absolute from PerfumersWorld <= 1.5%
  limit ratio FreshCitrus : VelvetRose <= 5.5
  
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
```

---

## 5. The Unrolling Mathematics (Compiler Mechanics)

The compiler resolves the formula block via a 4-phase unrolling pipeline:

### Phase 1: Local Part Solving
Within a single block, the relative weights (parts) are evaluated using a topological solver. All global constants are loaded into the evaluation context. Total parts $T$ is solved to satisfy all percentage coefficients:
$$T = \frac{\sum C_i}{1 - \sum P_i}$$
Where $C_i$ represents constant values, and $P_i$ represents percentage coefficients. The absolute parts for each line are resolved: $V_i = C_i + P_i \times T$.

### Phase 2: Recursive Unrolling & Safeties
Starting from the main formula with a target weight $W$, the compiler recursively enters nested sub-bases, scaling internal parts to sum to the allocated physical weight.
To prevent infinite loops from circular references, the unroller implements two safeguards:
1. **Maximum Depth Limit**: The unrolling recursion is capped at a maximum of **5 levels**.
2. **Physical Weight Cutoff**: Unrolling stops if the allocated physical weight drops below **`0.001g`**.
If a recursion cutoff is triggered, a compilation warning is logged, notifying the designer of the truncated path.

### Phase 3: Active Scent Oil Resolution & Solvent Carrier Tracking
For a given line representing raw material $M$ allocated a physical weight $W_{\text{phys}}$, the active scent weight and solvent carrier weights are calculated using the material's active percentage coefficient $A_m \in [0, 1]$ and carrier solvent name $S_m$:
$$W_{\text{active}} = W_{\text{phys}} \times A_m$$
$$W_{\text{solvent}} = W_{\text{phys}} \times (1 - A_m)$$
The carrier solvent weight is automatically separate-tracked and accumulated under the matching solvent name $S_m$ (defaulting to `DPG` if unnamed). This ensures dilution-aware safety auditing is performed strictly on the active component sum:
$$W_{\text{active\_total}}(C) = \sum_{i} W_{\text{phys}, i} \times A_{\text{matching}, i}$$

### Phase 4: Safety & Ratio Limits Validation
Safety limits are checked against the total accumulated active scent oil weight ratio:
$$\text{Active \% of Material } C = \frac{W_{\text{active\_total}}(C)}{W_{\text{target\_formula}}} \times 100$$
If this exceeds the limit specified in a `limit` statement (e.g. `limit Rose de Mai Absolute from PerfumersWorld <= 1.5%`), a compiler warning is issued.

Ratio limits validate the relative proportion between two nested bases or materials:
$$\text{Ratio} = \frac{W_{\text{allocated}}(A)}{W_{\text{allocated}}(B)}$$
This is validated against the operator constraint (e.g. `limit ratio FreshCitrus : VelvetRose <= 5.5`).

---

## 6. Advanced Odor Strength Scaling & Stochastic Parameters

### Odor Strength Math
When a concept is bound with a strength override coefficient $S \in (0, \infty)$ (declared via the syntax `@ S%`):
$$W_{\text{physical\_scaled}} = \frac{W_{\text{allocated\_vibe}}}{S / 100}$$
The physical weight of the material in the compounding sheet is scaled down by the strength factor, ensuring that materials with high odor intensity do not physically overwhelm the formulation while maintaining their relative olfactory proportions.

### Stochastic Parameter Resolution
To facilitate formula exploration, ChihuahuaScript supports stochastic random variables:
- `random(min, max)`: Resolves to a uniform random parts value $P \in [\text{min}, \text{max}]$.
- `random(min%, max%)`: Resolves to a uniform random percentage coefficient $P_{\%} \in [\text{min}\%, \text{max}\%]$.
These are evaluated stochastically during Phase 1 (Local Part Solving) on every compiler run.

---

## 7. IDE Diagnostics & Usability Upgrades

The ScentComposer IDE embeds several diagnostic assists to streamline compounding workflows:
1. **Brace Balance Monitor**: A real-time matching indicator in the main header warns if curly braces `{` and `}` are mismatched (e.g., *Unmatched braces (needs 1 more }*).
2. **Gutter Diagnostics**: Displays copper exclamation marks (`!`) directly in the editor sidebar margin for syntax errors, duplicated constants, or invalid volume constraints.
3. **Click-to-Focus Warning Navigation**: Clicking any compile error or limit violation in the compiler console logs automatically scrolls to, focuses, and highlights the corresponding offending code line.
4. **Density-Aware Volume Quick-Fix**: Converts volumetric descriptors (e.g. `5ml`) in-place to physical mass weights using density constants (e.g., Bergamot $\approx 0.89\text{g/mL}$, Lemon $\approx 0.85\text{g/mL}$) with one click.

---

## 8. Database Architecture & Relationship Schema (Nerd Mode)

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

---

## Appendix: EBNF Grammar Reference

The formal syntax of ChihuahuaScript is specified by the following Extended Backus-Naur Form (EBNF) grammar:

```ebnf
SourceFile       ::= ( ConstantDecl | ConceptDecl | BaseDecl | FormulaDecl | ImportDecl )*
ConstantDecl     ::= 'const' Identifier '=' Expression ';'
ConceptDecl      ::= 'concept' Identifier '{' 'default' ':' Identifier ( 'strength' ':' Percentage )? '}'
BaseDecl         ::= 'base' Identifier '{' BaseLine* '}'
FormulaDecl      ::= 'formula' Identifier '{' 'target' ':' Weight ( FormulaLine | BindDecl | LimitDecl )* '}'
ImportDecl       ::= 'import' '{' IdentifierList '}' 'from' StringLiteral ';'

BaseLine         ::= ( RawMaterialName | Identifier ) ':' Expression ( 'from' Identifier )?
FormulaLine      ::= ( RawMaterialName | Identifier ) ':' Expression
BindDecl         ::= 'bind' Identifier '=' ( RawMaterialName | Identifier ) ( '@' Percentage )?
LimitDecl        ::= 'limit' ( RawMaterialName | Identifier | 'ratio' Identifier ':' Identifier ) ConstraintOperator Expression

ConstraintOperator ::= '<=' | '>=' | '=='
Weight           ::= Number ( 'g' | 'kg' )
Percentage       ::= Number '%'
Expression       ::= Term ( ( '+' | '-' ) Term )*
Term             ::= Factor ( ( '*' | '/' ) Factor )*
Factor           ::= Number | Identifier | '(' Expression ')' | RandomCall
RandomCall       ::= 'random' '(' Number ',' Number ')' | 'random' '(' Percentage ',' Percentage ')'
```
