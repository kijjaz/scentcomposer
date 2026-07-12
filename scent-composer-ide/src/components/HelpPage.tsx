import { useState } from 'react';

export default function HelpPage() {
  const [activeSection, setActiveSection] = useState('ide-guide');

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: '#0a0a0c',
      color: '#e2e2e4',
      fontFamily: 'Outfit, Inter, system-ui, -apple-system, sans-serif',
      lineHeight: '1.6'
    }}>
      {/* Sidebar Navigation */}
      <nav style={{
        width: '290px',
        background: '#121216',
        borderRight: '1px solid rgba(184, 115, 51, 0.2)',
        padding: '24px',
        position: 'sticky',
        top: 0,
        height: '100vh',
        boxSizing: 'border-box',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }} className="no-print">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderBottom: '1px solid rgba(184, 115, 51, 0.2)', paddingBottom: '16px' }}>
          <h2 style={{ margin: 0, color: 'var(--color-gold)', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '0.5px' }}>
            ScentComposer
          </h2>
          <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', letterSpacing: '1px', textTransform: 'uppercase' }}>
            Reference & Documentation
          </span>
        </div>

        {/* Section: Workspace Guide */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-copper)', textTransform: 'uppercase', letterSpacing: '1.2px' }}>IDE Workspace</span>
          <button
            onClick={() => scrollToSection('ide-guide')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeSection === 'ide-guide' ? 'var(--color-gold)' : 'var(--text-secondary)',
              textAlign: 'left',
              padding: '6px 8px',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: activeSection === 'ide-guide' ? 600 : 400,
              borderRadius: '4px',
              backgroundColor: activeSection === 'ide-guide' ? 'rgba(184, 115, 51, 0.1)' : 'transparent',
              transition: 'all 0.15s ease',
              outline: 'none'
            }}
          >
            IDE Panel Guide
          </button>
          <button
            onClick={() => scrollToSection('usage-workflows')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeSection === 'usage-workflows' ? 'var(--color-gold)' : 'var(--text-secondary)',
              textAlign: 'left',
              padding: '6px 8px',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: activeSection === 'usage-workflows' ? 600 : 400,
              borderRadius: '4px',
              backgroundColor: activeSection === 'usage-workflows' ? 'rgba(184, 115, 51, 0.1)' : 'transparent',
              transition: 'all 0.15s ease',
              outline: 'none'
            }}
          >
            How to Use & Workflows
          </button>
        </div>

        {/* Section: Formulation Math */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-copper)', textTransform: 'uppercase', letterSpacing: '1.2px' }}>Mathematics</span>
          <button
            onClick={() => scrollToSection('math-calculations')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeSection === 'math-calculations' ? 'var(--color-gold)' : 'var(--text-secondary)',
              textAlign: 'left',
              padding: '6px 8px',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: activeSection === 'math-calculations' ? 600 : 400,
              borderRadius: '4px',
              backgroundColor: activeSection === 'math-calculations' ? 'rgba(184, 115, 51, 0.1)' : 'transparent',
              transition: 'all 0.15s ease',
              outline: 'none'
            }}
          >
            Calculations & Engine Math
          </button>
        </div>

        {/* Section: Language Chapters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-copper)', textTransform: 'uppercase', letterSpacing: '1.2px' }}>ChihuahuaScript Cheat Sheet</span>
          <button
            onClick={() => scrollToSection('syntax-basics')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeSection === 'syntax-basics' ? 'var(--color-gold)' : 'var(--text-secondary)',
              textAlign: 'left',
              padding: '6px 8px',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: activeSection === 'syntax-basics' ? 600 : 400,
              borderRadius: '4px',
              backgroundColor: activeSection === 'syntax-basics' ? 'rgba(184, 115, 51, 0.1)' : 'transparent',
              transition: 'all 0.15s ease',
              outline: 'none'
            }}
          >
            Syntax & Delimiters
          </button>
          <button
            onClick={() => scrollToSection('expressions-cheat')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeSection === 'expressions-cheat' ? 'var(--color-gold)' : 'var(--text-secondary)',
              textAlign: 'left',
              padding: '6px 8px',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: activeSection === 'expressions-cheat' ? 600 : 400,
              borderRadius: '4px',
              backgroundColor: activeSection === 'expressions-cheat' ? 'rgba(184, 115, 51, 0.1)' : 'transparent',
              transition: 'all 0.15s ease',
              outline: 'none'
            }}
          >
            Expression Formats
          </button>
        </div>

        {/* Section: Database Schemas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-copper)', textTransform: 'uppercase', letterSpacing: '1.2px' }}>Database & Models</span>
          <button
            onClick={() => scrollToSection('db-schema')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeSection === 'db-schema' ? 'var(--color-gold)' : 'var(--text-secondary)',
              textAlign: 'left',
              padding: '6px 8px',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: activeSection === 'db-schema' ? 600 : 400,
              borderRadius: '4px',
              backgroundColor: activeSection === 'db-schema' ? 'rgba(184, 115, 51, 0.1)' : 'transparent',
              transition: 'all 0.15s ease',
              outline: 'none'
            }}
          >
            Firestore Architecture
          </button>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(184, 115, 51, 0.2)', paddingTop: '16px' }}>
          <button
            onClick={() => window.close()}
            style={{
              width: '100%',
              padding: '8px',
              fontSize: '0.8rem',
              background: 'transparent',
              border: '1px solid rgba(184, 115, 51, 0.3)',
              color: 'var(--color-copper)',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 500,
              transition: 'all 0.2s',
              textAlign: 'center',
              display: 'block'
            }}
          >
            Close Documentation
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{
        flex: 1,
        padding: '48px 64px',
        maxWidth: '1000px',
        margin: '0 auto',
        boxSizing: 'border-box',
        overflowY: 'auto',
        height: '100vh'
      }}>
        {/* Section: IDE Panels Guide */}
        <section id="ide-guide" style={{ marginBottom: '64px' }}>
          <h1 style={{ color: 'var(--color-gold)', fontSize: '2rem', borderBottom: '1px solid rgba(184, 115, 51, 0.25)', paddingBottom: '12px', marginTop: 0 }}>
            IDE Panel Guide
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px' }}>
            ScentComposer is structured as a three-pane developer environment built for high-density, real-time formula composition.
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '20px',
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-muted)',
            borderRadius: '8px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
          }}>
            <div>
              <h3 style={{ color: 'var(--color-copper)', margin: '0 0 12px 0', fontSize: '0.9rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                1. Olfactory Directory
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                The left-hand navigation console managing all workspace components:
              </p>
              <ul style={{ paddingLeft: '16px', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li><b>Note Blocks:</b> Reusable bases (e.g. accords) compiled proportionally.</li>
                <li><b>Formulas:</b> Final product targets containing target weights and bindings.</li>
                <li><b>Supplier Catalogs:</b> Supplier inventory directories showing pricing per gram.</li>
                <li><b>Concept Bindings:</b> Active bindings mapping abstract vibe placeholders.</li>
              </ul>
            </div>
            <div>
              <h3 style={{ color: 'var(--color-copper)', margin: '0 0 12px 0', fontSize: '0.9rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                2. Visual Composer
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                The visual interactive editing grid representing blocks as nodes:
              </p>
              <ul style={{ paddingLeft: '16px', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li><b>Proportion Sliders:</b> Visually tune part weights and amounts.</li>
                <li><b>Drag Reordering:</b> Adjust line hierarchy and structural flow.</li>
                <li><b>Real-Time Visual Paths:</b> Glowing connection arrows linking concepts and note blocks to formula rows.</li>
                <li><b>Local Write Buffer:</b> Edits cache in local state, saving to Firestore on <i>onBlur</i> or <i>Enter</i>.</li>
              </ul>
            </div>
            <div>
              <h3 style={{ color: 'var(--color-copper)', margin: '0 0 12px 0', fontSize: '0.9rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                3. Compiler Console
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                The evaluation terminal showing compiling logs and output formulations:
              </p>
              <ul style={{ paddingLeft: '16px', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li><b>Script Code Editor:</b> Live text view editing raw ChihuahuaScript syntax.</li>
                <li><b>Unrolled Compounding Sheet:</b> Scales relative parts to physical gram weights.</li>
                <li><b>DPG Carrier Tracker:</b> Automatically isolates active oils from solvent carriers.</li>
                <li><b>Finished Product Dilution:</b> Footnotes detailing alcohol additions for EDP/EDT strengths.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section: How to Use Workflows */}
        <section id="usage-workflows" style={{ marginBottom: '64px' }}>
          <h1 style={{ color: 'var(--color-gold)', fontSize: '1.6rem', borderBottom: '1px solid rgba(184, 115, 51, 0.25)', paddingBottom: '12px', marginTop: 0 }}>
            How to Use & Workflows
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Follow these workflow paradigms to compose fragrances algorithmically:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '20px' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 style={{ fontSize: '1rem', color: '#fff', margin: '0 0 6px 0' }}>Step 1: Build Reusable Accords (Bases)</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Create modular base blocks (e.g. <code>VelvetRose</code>, <code>CitrusTop</code>). Specify the relative parts proportions (e.g. PEA : 80, Geraniol : 20). This isolates structural accords so they can be modified once and updated across all formulas.
              </p>
            </div>
            
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 style={{ fontSize: '1rem', color: '#fff', margin: '0 0 6px 0' }}>Step 2: Add Abstract Concept Placeholders</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                In your formula, instead of referencing a specific raw material, reference an abstract concept placeholder like <code>NormalFloral</code> or <code>CleanWoodyVibe</code>. Define a default fallback material and strength override.
              </p>
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 style={{ fontSize: '1rem', color: '#fff', margin: '0 0 6px 0' }}>Step 3: Late-Bind Concepts to Materials</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Inside your active formula, add a Concept Binding block. Map the concept to a concrete ingredient or multi-material blend (e.g. <code>bind NormalFloral = Geraniol</code> or <code>bind NormalFloral = Geraniol : 80, Citronellol : 20</code>). Swap bindings in one click to alter the fragrance skeleton.
              </p>
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 style={{ fontSize: '1rem', color: '#fff', margin: '0 0 6px 0' }}>Step 4: Use Algebraic Proportions & Stochastic Variation</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Express ingredient amounts as mathematical equations relative to others (e.g. <code>Linalool : Bergamot * 0.15</code>). Introduce organic variation for generative batches using ranges (e.g. <code>Lemon : random(10%, 20%)</code>).
              </p>
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
              <h3 style={{ fontSize: '1rem', color: '#fff', margin: '0 0 6px 0' }}>Step 5: Verify Mismatch Badges & Save Transactions</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Watch the header's Bracket Monitor for brace warnings (e.g. <i>"Unmatched braces"</i>). To ensure smooth compiler performance during typing, all text edits update local state first, saving to Firestore database records on <code>onBlur</code> or when <code>Enter</code> is pressed.
              </p>
            </div>
          </div>
        </section>

        {/* Section: Calculations & Engine Math */}
        <section id="math-calculations" style={{ marginBottom: '64px', borderTop: '1px solid rgba(184, 115, 51, 0.2)', paddingTop: '48px' }}>
          <h1 style={{ color: 'var(--color-gold)', fontSize: '1.6rem', borderBottom: '1px solid rgba(184, 115, 51, 0.25)', paddingBottom: '12px', marginTop: 0 }}>
            Calculations & Engine Math
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px' }}>
            The ScentComposer compiler executes four distinct calculation passes to resolve dynamic ChihuahuaScript formulas into physical compounding directions:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Calculation 1 */}
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 8px 0' }}>1. Local Part Ratio Solver</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                For a given base or formula, ChihuahuaScript resolves variable amount expressions (constant parts, percentages, algebraic equations) into relative parts weights. First, direct numbers and percentages are solved. Then, algebraic equations are solved in topological order. To calculate the base total parts <i>T</i>:
              </p>
              <div style={{
                background: '#121216',
                padding: '16px',
                borderRadius: '6px',
                border: '1px solid rgba(184, 115, 51, 0.25)',
                fontFamily: 'monospace',
                fontSize: '0.88rem',
                textAlign: 'center',
                color: 'var(--color-gold)',
                margin: '12px 0'
              }}>
                T = ( Σ C<sub>i</sub> ) / ( 1 - Σ P<sub>i</sub> )
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Where <b>C<sub>i</sub></b> represents constant parts expressions, and <b>P<sub>i</sub></b> represents percentage share expressions (e.g. <code>15%</code>). Once total parts <i>T</i> is resolved, the absolute parts weight for each ingredient line is calculated as:
              </p>
              <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--color-copper)', marginTop: '6px', textAlign: 'center' }}>
                Resolved Parts (V<sub>i</sub>) = C<sub>i</sub> + ( P<sub>i</sub> × T )
              </div>
            </div>

            {/* Calculation 2 */}
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 8px 0' }}>2. Recursive Base Unrolling</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                Starting from the formula's target physical output weight (e.g., <code>10g</code>):
              </p>
              <ol style={{ paddingLeft: '20px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>The physical gram weight of each block line is scaled relative to the block's total parts.</li>
                <li>If a line is a **Base**, the unroller recursively enters the child base, scaling its internal elements to sum up to exactly the parent's scaled physical weight.</li>
                <li>If a line is a **Concept**, the unroller checks formula bindings, substituting the bound material or falling back to the concept's default value.</li>
                <li><b>Recursion Safeguard:</b> Loop unrolling is capped at a maximum of <b>5 levels</b> deep, or halts when a component's physical weight drops below <b>0.001g</b> to prevent circular reference compilation lockups.</li>
              </ol>
            </div>

            {/* Calculation 3 */}
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 8px 0' }}>3. Active Scent Oil & Solvent Carrier Resolution</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                Perfumers frequently compound with pre-diluted raw materials (e.g. <code>Oakmoss 10% in DPG</code>). During unrolling, ScentComposer resolves the active material contribution and solvent carrier weight fraction:
              </p>
              <div style={{
                background: '#121216',
                padding: '16px',
                borderRadius: '6px',
                border: '1px solid rgba(184, 115, 51, 0.25)',
                fontFamily: 'monospace',
                fontSize: '0.8rem',
                color: 'var(--color-gold)',
                margin: '12px 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div>Active Scent Oil Weight = Physical Weight × activePercent</div>
                <div>Solvent Carrier Weight = Physical Weight × ( 1 - activePercent )</div>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                The active scent weight resolves under the parent material entry for safety limit checks, while the remaining carrier weight compiles under the designated carrier solvent (defaulting to <code>DPG</code>).
              </p>
            </div>

            {/* Calculation 4 */}
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 8px 0' }}>4. Dilution-Aware Safety Audits</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                Safety limit constraints (e.g. <code>limit Oakmoss &lt;= 0.15%</code>) evaluate consolidated weights of **active scent oils** rather than matching raw physical dilution names exactly. The compliance engine sums the active weight fractions from all matching dilutions (e.g. Oakmoss 10% and Oakmoss 1% in DPG) across the entire unrolled formulation tree and measures it against the total batch weight:
              </p>
              <div style={{
                background: '#121216',
                padding: '16px',
                borderRadius: '6px',
                border: '1px solid rgba(184, 115, 51, 0.25)',
                fontFamily: 'monospace',
                fontSize: '0.82rem',
                color: 'var(--color-gold)',
                margin: '12px 0',
                textAlign: 'center'
              }}>
                Consolidated active % = ( Σ [ Physical Weight<sub>i</sub> × activePercent<sub>i</sub> ] ) / Total Weight
              </div>
            </div>

            {/* Calculation 5 */}
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 8px 0' }}>5. Finished Product Dilution Scaling</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                The footer dilution scaler calculates the additional ethanol volume required to dilute the raw concentrated batch into final commercial strengths: EDC (4%), EDT (8%), EDP (15%), or Extrait (20%).
              </p>
              <div style={{
                background: '#121216',
                padding: '16px',
                borderRadius: '6px',
                border: '1px solid rgba(184, 115, 51, 0.25)',
                fontFamily: 'monospace',
                fontSize: '0.8rem',
                color: 'var(--color-gold)',
                margin: '12px 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div>Target Finished Weight = Total Active Scent Oil Weight / targetConcentration %</div>
                <div>Ethanol to Add = Target Finished Weight - Total Current Physical Batch Weight</div>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                If the current physical batch weight is already greater than the calculated Target Finished Weight, the target concentration cannot be achieved (since the batch already contains more solvent carriers than the target dilution factor allows), triggering the warning: <code>Target concentration cannot be achieved.</code>
              </p>
            </div>

          </div>
        </section>

        {/* Section: ChihuahuaScript Syntax Cheat Sheet */}
        <section id="syntax-basics" style={{ marginBottom: '64px', borderTop: '1px solid rgba(184, 115, 51, 0.2)', paddingTop: '48px' }}>
          <h1 style={{ color: 'var(--color-gold)', fontSize: '1.6rem', borderBottom: '1px solid rgba(184, 115, 51, 0.25)', paddingBottom: '12px', marginTop: 0 }}>
            ChihuahuaScript Syntax & Cheat Sheet
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px' }}>
            A cheat sheet mapping ChihuahuaScript code declarations, delimiters, and operators.
          </p>

          <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 12px 0' }}>The Anatomy of an Ingredient Line</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 8px 0' }}>
            Lines are written using the colon (<code>:</code>) delimiter layout:
          </p>
          <pre style={{ background: '#121216', padding: '16px', borderRadius: '6px', border: '1px solid rgba(184, 115, 51, 0.2)', overflowX: 'auto', fontSize: '0.82rem', fontFamily: 'monospace', color: 'var(--color-gold)', marginBottom: '20px' }}>
{`Raw Material Name : AmountExpression : Supplier

// Examples:
Verdox : 60 : PerfumersWorld
Linalool : 30 * RoseToCitrusRatio : AromaChemicals`}
          </pre>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '24px' }}>
            Note: The pipe character (<code>|</code>) is fully backward-compatible with legacy scripts.
          </p>

          <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 12px 0' }}>Keywords Reference</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>const [Variable] = [ValueExpression]</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Declares global constants (e.g. <code>const RoseToCitrusRatio = 0.5</code>). Mapped globally across all base blocks.
              </div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>base [BlockName] &#123; ... &#125;</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Declares a reusable accord block (Note Block). Resolves relative parts proportions.
              </div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>formula [FormulaName] &#123; ... &#125;</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Declares the main compounding formula, specifying the target output weight (e.g. <code>target: 10g</code>) and bindings.
              </div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>concept [ConceptName] &#123; default: [RM]; strength: [Percent] &#125;</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Declares abstract placeholders representing notes or vibe parameters before assigning specific ingredients.
              </div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>bind [Concept] = [Target] @ [StrengthOverride]</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Maps an abstract concept to a concrete raw material or ratio (e.g., <code>bind WoodyVibe = Cedarwood</code> or <code>bind NormalFloral = Geraniol @ 50%</code>).
              </div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>limit [Material] &lt;= [Percent]</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Defines safety limit checks evaluated against consolidated active weights (e.g. <code>limit Lemon &lt;= 15%</code>).
              </div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
              <div style={{ color: 'var(--color-gold)', fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600 }}>limit ratio [MaterialA] : [MaterialB] == [Ratio]</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Specifies structural balance checks between ingredients (e.g. <code>limit ratio Eugenol : Benzyl Salicylate == 1:4</code>).
              </div>
            </div>

          </div>
        </section>

        {/* Section: Expressions Cheat Sheet */}
        <section id="expressions-cheat" style={{ marginBottom: '64px' }}>
          <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 12px 0' }}>ChihuahuaScript Expression Types</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left', background: 'var(--bg-panel)', border: '1px solid var(--border-muted)', borderRadius: '6px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid rgba(184, 115, 51, 0.3)', background: 'rgba(0,0,0,0.2)' }}>
                <th style={{ padding: '12px', color: 'var(--color-gold)' }}>Expression Type</th>
                <th style={{ padding: '12px', color: 'var(--color-gold)' }}>Example Code</th>
                <th style={{ padding: '12px', color: 'var(--color-gold)' }}>Compiler Resolution Logic</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid rgba(184, 115, 51, 0.1)' }}>
                <td style={{ padding: '12px', fontWeight: 600 }}>Constant Parts</td>
                <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--color-copper)' }}>120</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>A relative parts coefficient weight.</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(184, 115, 51, 0.1)' }}>
                <td style={{ padding: '12px', fontWeight: 600 }}>Percentage share</td>
                <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--color-copper)' }}>15%</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>Calculates a fixed weight percentage coefficient of the block's final solved parts.</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(184, 115, 51, 0.1)' }}>
                <td style={{ padding: '12px', fontWeight: 600 }}>Algebraic Relation</td>
                <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--color-copper)' }}>Bergamot * 0.15</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>Evaluates weight as a mathematical fraction of another block component's resolved parts.</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(184, 115, 51, 0.1)' }}>
                <td style={{ padding: '12px', fontWeight: 600 }}>Advanced Algebra</td>
                <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--color-copper)' }}>min(Bergamot, 80) * 1.5</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>Supports parenthetical expressions, complex math algorithms, and formulas.</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(184, 115, 51, 0.1)' }}>
                <td style={{ padding: '12px', fontWeight: 600 }}>Stochastic Variation</td>
                <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--color-copper)' }}>random(10%, 25%)</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>Resolves randomly within the designated range during compilation to introduce organic diversity.</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Section: Database Architecture Schema */}
        <section id="db-schema" style={{ marginBottom: '64px', borderTop: '1px solid rgba(184, 115, 51, 0.2)', paddingTop: '48px' }}>
          <h2 style={{ color: 'var(--color-gold)', fontSize: '1.5rem', margin: '0 0 8px 0' }}>
            Database Architecture & Schema
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
            The schematic map below details the Cloud Firestore database collections and TS document model mappings used in the ScentComposer workspace environment.
          </p>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-muted)',
            borderRadius: '8px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
          }}>
            <h3 style={{ color: 'var(--color-gold)', margin: '0 0 12px 0', fontSize: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '6px' }}>
              Firestore Collection Mappings
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              
              <div style={{ border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', padding: '14px' }}>
                <div style={{ color: 'var(--color-copper)', fontWeight: 600, fontSize: '0.85rem', marginBottom: '8px', fontFamily: 'monospace' }}>
                  users/&#123;uid&#125;
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>email: string</div>
                  <div>toggledSuppliers: string[]</div>
                  <div>activeProjectId?: string</div>
                </div>
              </div>

              <div style={{ border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', padding: '14px' }}>
                <div style={{ color: 'var(--color-copper)', fontWeight: 600, fontSize: '0.85rem', marginBottom: '8px', fontFamily: 'monospace' }}>
                  users/&#123;uid&#125;/composerProjects/&#123;projId&#125;
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>name: string</div>
                  <div>blocks: ScentBlock[]</div>
                  <div>concepts: ScentConcept[]</div>
                  <div>constants: GlobalConstant[]</div>
                </div>
              </div>

              <div style={{ border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', padding: '14px' }}>
                <div style={{ color: 'var(--color-copper)', fontWeight: 600, fontSize: '0.85rem', marginBottom: '8px', fontFamily: 'monospace' }}>
                  users/&#123;uid&#125;/rawMaterials/&#123;rmId&#125;
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>name: string</div>
                  <div>pricePerGram: number</div>
                  <div>isDilution: boolean</div>
                  <div>activePercent?: number</div>
                  <div>supplier: string</div>
                </div>
              </div>

              <div style={{ border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', padding: '14px' }}>
                <div style={{ color: 'var(--color-copper)', fontWeight: 600, fontSize: '0.85rem', marginBottom: '8px', fontFamily: 'monospace' }}>
                  publicRawMaterials/&#123;rmId&#125;
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>name: string</div>
                  <div>pricePerGram: number</div>
                  <div>isDilution: boolean</div>
                  <div>activePercent?: number</div>
                  <div>supplier: string</div>
                </div>
              </div>

            </div>

            <div style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              borderTop: '1px dashed rgba(255, 255, 255, 0.08)',
              paddingTop: '12px',
              marginTop: '12px'
            }}>
              <b>Inventory Resolution Rule:</b> Ingredient search matches exact Name + Supplier pairs in the supplier database, prioritizing the user's custom inventory sheets before falling back to the public catalog database.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
