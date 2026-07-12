import { parseScentScript, compileScentScript, generateScentScript } from './compiler';
import type { RawMaterial } from './types';

// Mock raw materials library
const mockRMs: RawMaterial[] = [
  { name: 'PEA', casNumber: '60-12-8', pricePerGram: 0.05, supplier: 'Fraterworks' },
  { name: 'Geraniol', casNumber: '106-24-1', pricePerGram: 0.08, supplier: 'Fraterworks' },
  { name: 'Citronellol', casNumber: '106-22-9', pricePerGram: 0.07, supplier: 'Fraterworks' },
  { name: 'Bergamot', casNumber: '8007-75-8', pricePerGram: 0.25, supplier: 'Fraterworks' },
  { name: 'Lemon', casNumber: '8008-56-8', pricePerGram: 0.15, supplier: 'Fraterworks' },
  { name: 'Linalool', casNumber: '78-70-6', pricePerGram: 0.04, supplier: 'AromaMore' },
  { name: 'Hedione', casNumber: '24851-98-7', pricePerGram: 0.06, supplier: 'PerfumersApprentice' },
  { name: 'Ambroxan', casNumber: '6790-58-5', pricePerGram: 0.80, supplier: 'Fraterworks' },
  { name: 'Oakmoss', casNumber: '9000-50-4', pricePerGram: 0.60, supplier: 'Other/Unknown' },
  { name: 'Iso E Super', casNumber: '54464-57-2', pricePerGram: 0.07, supplier: 'PerfumersApprentice' },
  { name: 'Florosa', casNumber: '63500-71-0', pricePerGram: 0.12, supplier: 'Fraterworks' },
  { name: 'Floralozone', casNumber: '67634-15-5', pricePerGram: 0.14, supplier: 'AromaMore' }
];

// Test 1: Algebra & Built-in functions
const algebraScript = `
formula AlgebraTest {
  target: 10g
  
  Bergamot | 100
  Lemon | 50
  
  // Advanced algebra using expression library: min, multiplication, addition
  Hedione | min(Bergamot, 60) * 2 // min(100, 60) * 2 = 120 parts
  Linalool | Bergamot * 0.1 + Lemon * 0.2 // 100 * 0.1 + 50 * 0.2 = 10 + 10 = 20 parts
}
`;

// Test 2: Stochastic Math (Randomness)
const stochasticScript = `
formula StochasticTest {
  target: 10g
  
  Bergamot | random(40, 80)
  Linalool | random(5%, 15%)
}
`;

// Test 3: Fractal Recursion with Safeguards
const recursiveScript = `
base RoseCascade {
  PEA | 75%
  RoseCascade | 25%
}

formula CascadeTest {
  target: 10g
  RoseCascade | 100
}
`;

const bindsScript = `
concept WoodyVibe {
  default: Iso E Super
}

concept ComplexVibe {
  default: WoodyVibe
}

formula BindTest {
  target: 10g
  
  ComplexVibe | 100
  
  // Bind ConceptA to ConceptB
  bind ComplexVibe = WoodyVibe
  
  // Bind ConceptB to a dynamic blend with ratios
  bind WoodyVibe = PEA : 80, Geraniol : 20
}
`;

const ratioLimitScript = `
formula RatioLimitTest {
  target: 10g
  
  Eugenol | 1
  Benzyl Salicylate | 4
  
  limit ratio Eugenol : Benzyl Salicylate == 1:4
  limit ratio Eugenol : Benzyl Salicylate <= 0.25
}
`;

const strengthScript = `
concept StrongWood {
  default: Iso E Super
  strength: 1000% // 10 times stronger
}

concept NormalFloral {
  default: PEA
}

formula StrengthTest {
  target: 10g
  
  StrongWood | 50 // Intended 5g
  NormalFloral | 50 // Intended 5g
  
  bind NormalFloral = Geraniol @ 50% // Overridden to be 2 times weaker
}
`;

const dilutionTestScript = `
formula DilutionTest {
  target: 10g
  
  Oakmoss 10% in DPG : 1.0
  Oakmoss 1% in DPG : 10.0
  
  limit Oakmoss <= 0.1%
  limit ratio Oakmoss : DPG <= 0.05
}
`;

const spacesAlgebraScript = `
formula SpacesAlgebraTest {
  target: 10g
  
  Bergamot Essential Oil from PerfumersWorld : 100 : PerfumersWorld
  Linalool Synthetic from PerfumersWorld : Bergamot Essential Oil from PerfumersWorld * 0.15 : PerfumersWorld
}
`;

const relationsTestScript = `
formula RelationsTest {
  target: 10g
  Bergamot : 100
  Linalool : 50
  
  relation Bergamot -> Linalool : Blender
  relation Linalool -> Bergamot : Synergy / Enhancement
}
`;

const importTestScript = `
import "Rose Library"
import { Hedione, Jasmine } from "Floral Accords"

formula ImportedFormulaTest {
  target: 10g
  
  VelvetRose : 60
  Hedione : 40
}
`;


function runTests() {
  console.log("=== Running ChihuahuaScript Algebra & Recursion Tests ===");

  // 1. Verify Advanced Algebra & Functions
  console.log("\n--- Verification 1: Advanced algebra & min() ---");
  const parsedAlg = parseScentScript(algebraScript);
  const compiledAlg = compileScentScript(
    parsedAlg.blocks,
    parsedAlg.concepts,
    parsedAlg.constants,
    parsedAlg.blocks[0].id,
    mockRMs
  );

  console.log("Unrolled ingredients parts verification:");
  let bergamotParts = 0;
  let lemonParts = 0;
  let hedioneParts = 0;
  let linaloolParts = 0;

  // Let's trace hierarchy tree node resolved values
  const root = compiledAlg.hierarchy!;
  root.children?.forEach(c => {
    if (c.name === 'Bergamot') bergamotParts = c.resolvedParts || 0;
    if (c.name === 'Lemon') lemonParts = c.resolvedParts || 0;
    if (c.name === 'Hedione') hedioneParts = c.resolvedParts || 0;
    if (c.name === 'Linalool') linaloolParts = c.resolvedParts || 0;
    console.log(`  - ${c.name}: Parts=${c.resolvedParts}, Weight=${c.resolvedWeight?.toFixed(4)}g`);
  });

  if (bergamotParts !== 100 || lemonParts !== 50 || hedioneParts !== 120 || linaloolParts !== 20) {
    throw new Error(`Algebra resolution failed. Expected (100, 50, 120, 20), got (${bergamotParts}, ${lemonParts}, ${hedioneParts}, ${linaloolParts})`);
  }
  console.log("Advanced Algebra Test: PASSED");

  // 2. Verify Stochastic Expressions
  console.log("\n--- Verification 2: Stochastic random() ---");
  const parsedStoch = parseScentScript(stochasticScript);
  const compiledStoch = compileScentScript(
    parsedStoch.blocks,
    parsedStoch.concepts,
    parsedStoch.constants,
    parsedStoch.blocks[0].id,
    mockRMs
  );

  compiledStoch.hierarchy?.children?.forEach(c => {
    console.log(`  - ${c.name}: PartsExpr="${c.partsExpr}", ResolvedParts=${c.resolvedParts?.toFixed(3)}, Weight=${c.resolvedWeight?.toFixed(3)}g`);
  });
  console.log("Stochastic Test: PASSED");

  // 3. Verify Recursion depth limit
  console.log("\n--- Verification 3: Fractal Recursion Limit Safeguard ---");
  const parsedRec = parseScentScript(recursiveScript);
  const compiledRec = compileScentScript(
    parsedRec.blocks,
    parsedRec.concepts,
    parsedRec.constants,
    parsedRec.blocks.find((b: any) => b.type === 'formula')!.id,
    mockRMs
  );

  console.log("Recursion tree unrolled hierarchy:");
  const printTree = (node: any, depth = 0) => {
    const pad = "  ".repeat(depth);
    console.log(`${pad}- ${node.name} (${node.type}): Wt=${node.resolvedWeight?.toFixed(4)}g`);
    node.children?.forEach((c: any) => printTree(c, depth + 1));
  };
  printTree(compiledRec.hierarchy);

  // We expect PEA to be consolidated recursive cascade summing near 10g (99.9% of target)
  const peaCon = compiledRec.unrolled.find(u => u.name === 'PEA')!;
  console.log(`Consolidated PEA Weight: ${peaCon.weight.toFixed(4)}g (${peaCon.percentage.toFixed(2)}%)`);
  
  if (peaCon.weight < 9.9 || peaCon.weight > 10.0) {
    throw new Error(`Recursion calculation failed. Expected consolidated weight near 10g, got ${peaCon.weight}`);
  }
  console.log("Fractal Recursion Test: PASSED");

  // 4. Verify Transitive & Blend Concept Bindings
  console.log("\n--- Verification 4: Transitive Concept Bindings & Dynamic Blends ---");
  const parsedBinds = parseScentScript(bindsScript);
  const compiledBinds = compileScentScript(
    parsedBinds.blocks,
    parsedBinds.concepts,
    parsedBinds.constants,
    parsedBinds.blocks.find((b: any) => b.type === 'formula')!.id,
    mockRMs
  );

  console.log("Transitive / Blend tree unrolled hierarchy:");
  printTree(compiledBinds.hierarchy);

  const peaU = compiledBinds.unrolled.find(u => u.name === 'PEA')!;
  const gerU = compiledBinds.unrolled.find(u => u.name === 'Geraniol')!;
  
  console.log(`Unrolled PEA: ${peaU.weight.toFixed(4)}g`);
  console.log(`Unrolled Geraniol: ${gerU.weight.toFixed(4)}g`);

  if (!peaU || !gerU) {
    throw new Error("Transitive Concept and Blend Bindings unrolling failed. Missing PEA or Geraniol.");
  }
  
  const totalW = peaU.weight + gerU.weight;
  const peaRatio = peaU.weight / totalW;
  const gerRatio = gerU.weight / totalW;

  if (Math.abs(peaRatio - 0.8) > 0.01 || Math.abs(gerRatio - 0.2) > 0.01) {
    throw new Error(`Blend ratios incorrect. Expected 80/20, got ${(peaRatio*100).toFixed(1)}/${(gerRatio*100).toFixed(1)}`);
  }
  console.log("Transitive & Blend Concept Bindings Test: PASSED");

  // 5. Verify Ratio Limits & Auditing
  console.log("\n--- Verification 5: Ratio Limits & Auditing ---");
  const parsedRatio = parseScentScript(ratioLimitScript);
  const compiledRatio = compileScentScript(
    parsedRatio.blocks,
    parsedRatio.concepts,
    parsedRatio.constants,
    parsedRatio.blocks[0].id,
    mockRMs
  );

  console.log("Ratio audits results:");
  compiledRatio.audits.forEach(a => {
    console.log(`  - ${a.materialName}: operator=${a.operator}, expected=${a.limitValue}, actual=${a.actualValue.toFixed(4)}, passed=${a.passed}`);
  });

  const failedAudit = compiledRatio.audits.find(a => !a.passed);
  if (failedAudit) {
    throw new Error(`Ratio audit failed to pass correct constraints. Failed on: ${failedAudit.materialName}`);
  }
  console.log("Ratio Limits & Auditing Test: PASSED");

  // 6. Verify Odor Strength Scaling
  console.log("\n--- Verification 6: Odor Strength Scaling ---");
  const parsedStrength = parseScentScript(strengthScript);
  const compiledStrength = compileScentScript(
    parsedStrength.blocks,
    parsedStrength.concepts,
    parsedStrength.constants,
    parsedStrength.blocks[0].id,
    mockRMs
  );

  console.log("Unrolled strength results:");
  const isoCon = compiledStrength.unrolled.find(u => u.name === 'Iso E Super')!;
  const gerCon = compiledStrength.unrolled.find(u => u.name === 'Geraniol')!;
  
  console.log(`  - Iso E Super (strength: 1000%): physical weight=${isoCon.weight.toFixed(4)}g`);
  console.log(`  - Geraniol (override: 50%): physical weight=${gerCon.weight.toFixed(4)}g`);

  // Intended weights are 5g each (since target is 10g and parts are 50:50).
  // Iso E Super has strength 1000% -> physical weight should be 5 / 10 = 0.5g.
  // Geraniol has override 50% -> physical weight should be 5 / 0.5 = 10g.
  if (Math.abs(isoCon.weight - 0.5) > 0.01) {
    throw new Error(`Odor strength divisor failed for Iso E Super. Expected 0.5g, got ${isoCon.weight}`);
  }
  if (Math.abs(gerCon.weight - 10.0) > 0.1) {
    throw new Error(`Odor strength divisor failed for Geraniol override. Expected 10.0g, got ${gerCon.weight}`);
  }
  console.log("Odor Strength Scaling Test: PASSED");

  // 7. Verify Dilutions, active consolidation, and solvent tracking
  console.log("\n--- Verification 7: Dilutions, active consolidation, and solvent tracking ---");
  const parsedDilution = parseScentScript(dilutionTestScript);
  const compiledDilution = compileScentScript(
    parsedDilution.blocks,
    parsedDilution.concepts,
    parsedDilution.constants,
    parsedDilution.blocks[0].id,
    [
      ...mockRMs,
      { name: 'Oakmoss 10% in DPG', casNumber: '9000-50-4-dil', pricePerGram: 0.10, supplier: 'Fraterworks', isDilution: true, activeMaterial: 'Oakmoss', solvent: 'DPG', activePercent: 0.10 },
      { name: 'Oakmoss 1% in DPG', casNumber: '9000-50-4-dil2', pricePerGram: 0.02, supplier: 'Fraterworks', isDilution: true, activeMaterial: 'Oakmoss', solvent: 'DPG', activePercent: 0.01 },
      { name: 'DPG', casNumber: '25265-71-8', pricePerGram: 0.01, supplier: 'Fraterworks' }
    ]
  );

  console.log("Unrolled dilution weights:");
  compiledDilution.unrolled.forEach(u => {
    console.log(`  - ${u.name}: weight=${u.weight.toFixed(4)}g`);
  });

  console.log("Active components breakdown:");
  compiledDilution.activeBreakdown?.forEach(a => {
    console.log(`  - Active: ${a.name}, weight=${a.weight.toFixed(4)}g`);
  });

  console.log("Solvent carrier breakdown:");
  compiledDilution.solventBreakdown?.forEach(s => {
    console.log(`  - Solvent: ${s.name}, weight=${s.weight.toFixed(4)}g`);
  });

  console.log("Audits under dilution:");
  compiledDilution.audits.forEach(a => {
    console.log(`  - ${a.materialName}: expected=${a.limitValue}, actual=${a.actualValue.toFixed(4)}, passed=${a.passed}`);
  });

  const activeOakmoss = compiledDilution.activeBreakdown?.find(a => a.name === 'Oakmoss')?.weight || 0;
  const carrierDPG = compiledDilution.solventBreakdown?.find(s => s.name === 'DPG')?.weight || 0;

  if (Math.abs(activeOakmoss - 0.1818) > 0.005) {
    throw new Error(`Active components consolidation failed. Expected ~0.1818g active Oakmoss, got ${activeOakmoss}`);
  }
  if (Math.abs(carrierDPG - 9.8182) > 0.05) {
    throw new Error(`Carrier solvent tracking failed. Expected ~9.818g DPG, got ${carrierDPG}`);
  }

  const oakmossAudit = compiledDilution.audits.find(a => a.materialName === 'Oakmoss');
  if (!oakmossAudit || oakmossAudit.passed) {
    throw new Error("Diluted safety audit failed to flag exceeding active limit of Oakmoss.");
  }
  console.log("Dilution Safety & Solvent Consolidation Test: PASSED");

  // 8. Verify spaces and suppliers in algebraic expressions
  console.log("\n--- Verification 8: Spaces and suppliers in algebra ---");
  const parsedSpaces = parseScentScript(spacesAlgebraScript);
  const compiledSpaces = compileScentScript(
    parsedSpaces.blocks,
    parsedSpaces.concepts,
    parsedSpaces.constants,
    parsedSpaces.blocks[0].id,
    [
      ...mockRMs,
      { name: 'Bergamot Essential Oil from PerfumersWorld', casNumber: '8007-75-8', pricePerGram: 0.25, supplier: 'PerfumersWorld' },
      { name: 'Linalool Synthetic from PerfumersWorld', casNumber: '78-70-6', pricePerGram: 0.04, supplier: 'PerfumersWorld' }
    ]
  );

  let bergamotOilParts = 0;
  let linaloolSyntheticParts = 0;

  compiledSpaces.hierarchy?.children?.forEach(c => {
    if (c.name === 'Bergamot Essential Oil from PerfumersWorld') bergamotOilParts = c.resolvedParts || 0;
    if (c.name === 'Linalool Synthetic from PerfumersWorld') linaloolSyntheticParts = c.resolvedParts || 0;
    console.log(`  - ${c.name}: Parts=${c.resolvedParts}, Weight=${c.resolvedWeight?.toFixed(4)}g`);
  });

  if (bergamotOilParts !== 100 || linaloolSyntheticParts !== 15) {
    throw new Error(`Spaces in algebra failed to resolve. Expected (100, 15), got (${bergamotOilParts}, ${linaloolSyntheticParts})`);
  }
  console.log("Spaces in Algebra Test: PASSED");

  // 9. Verify Relationships parser and generation
  console.log("\n--- Verification 9: Olfactory relationships parsing and code generation ---");
  const parsedRel = parseScentScript(relationsTestScript);
  const block = parsedRel.blocks[0];
  console.log("Parsed relationships count:", block.relationships?.length);
  if (!block.relationships || block.relationships.length !== 2) {
    throw new Error(`Expected 2 relationships, got ${block.relationships?.length || 0}`);
  }
  const rel1 = block.relationships[0];
  const rel2 = block.relationships[1];
  console.log(`  - Relation 1: ${rel1.sourceName} -> ${rel1.targetName} (${rel1.type})`);
  console.log(`  - Relation 2: ${rel2.sourceName} -> ${rel2.targetName} (${rel2.type})`);
  if (rel1.sourceName !== 'Bergamot' || rel1.targetName !== 'Linalool' || rel1.type !== 'Blender') {
    throw new Error(`Relation 1 properties mismatch: got ${JSON.stringify(rel1)}`);
  }
  if (rel2.sourceName !== 'Linalool' || rel2.targetName !== 'Bergamot' || rel2.type !== 'Synergy / Enhancement') {
    throw new Error(`Relation 2 properties mismatch: got ${JSON.stringify(rel2)}`);
  }
  
  // Test code generation roundtrip
  const generatedCode = generateScentScript(parsedRel.blocks, parsedRel.concepts, parsedRel.constants);
  if (!generatedCode.includes("relation Bergamot -> Linalool : Blender") || !generatedCode.includes("relation Linalool -> Bergamot : Synergy / Enhancement")) {
    throw new Error("Generated script is missing relationship declarations");
  }
  console.log("Olfactory Relationships Test: PASSED");

  // 10. Verify Imports parsing, generation, and compiling
  console.log("\n--- Verification 10: Import parsing, generation, and multi-project unrolling ---");
  const parsedImports = parseScentScript(importTestScript);
  console.log("Parsed imports count:", parsedImports.imports?.length);
  if (!parsedImports.imports || parsedImports.imports.length !== 2) {
    throw new Error(`Expected 2 imports, got ${parsedImports.imports?.length || 0}`);
  }
  const imp1 = parsedImports.imports[0];
  const imp2 = parsedImports.imports[1];
  if (imp1.importPath !== 'Rose Library' || imp1.specifiers) {
    throw new Error(`Import 1 mismatch: got ${JSON.stringify(imp1)}`);
  }
  if (imp2.importPath !== 'Floral Accords' || !imp2.specifiers || imp2.specifiers.length !== 2) {
    throw new Error(`Import 2 mismatch: got ${JSON.stringify(imp2)}`);
  }
  if (imp2.specifiers[0] !== 'Hedione' || imp2.specifiers[1] !== 'Jasmine') {
    throw new Error(`Import 2 specifiers mismatch: got ${JSON.stringify(imp2.specifiers)}`);
  }

  // Verify code generation keeps imports
  const genImportCode = generateScentScript(parsedImports.blocks, parsedImports.concepts, parsedImports.constants, parsedImports.imports);
  if (!genImportCode.includes('import "Rose Library";') || !genImportCode.includes('import { Hedione, Jasmine } from "Floral Accords";')) {
    throw new Error(`Generated code missing imports: \n${genImportCode}`);
  }

  // Compile with multi-project lookups
  const externalProjects = [
    {
      id: 'proj_rose_lib',
      name: 'Rose Library',
      blocks: [
        {
          id: 'b_velvet_rose',
          name: 'VelvetRose',
          type: 'base' as const,
          lines: [
            { id: 'l_pea', name: 'PEA', type: 'RM' as const, amountExpr: '80', supplier: 'Fraterworks' },
            { id: 'l_ger', name: 'Geraniol', type: 'RM' as const, amountExpr: '20', supplier: 'Fraterworks' }
          ]
        }
      ],
      concepts: [],
      constants: []
    },
    {
      id: 'proj_floral_accords',
      name: 'Floral Accords',
      blocks: [
        {
          id: 'b_hedione',
          name: 'Hedione',
          type: 'base' as const,
          lines: [
            { id: 'l_hed_raw', name: 'Hedione Raw', type: 'RM' as const, amountExpr: '100' }
          ]
        },
        {
          id: 'b_jasmine',
          name: 'Jasmine',
          type: 'base' as const,
          lines: [
            { id: 'l_jas_raw', name: 'Jasmine Raw', type: 'RM' as const, amountExpr: '100' }
          ]
        }
      ],
      concepts: [],
      constants: []
    }
  ];

  const compileResult = compileScentScript(
    parsedImports.blocks,
    parsedImports.concepts,
    parsedImports.constants,
    parsedImports.blocks[0].id,
    [
      ...mockRMs,
      { name: 'PEA', casNumber: '60-12-8', pricePerGram: 0.05, supplier: 'Fraterworks' },
      { name: 'Geraniol', casNumber: '106-24-1', pricePerGram: 0.08, supplier: 'Fraterworks' },
      { name: 'Hedione Raw', casNumber: '24851-98-7', pricePerGram: 0.06 }
    ],
    externalProjects,
    parsedImports.imports
  );

  console.log("Compile result warnings:", compileResult.warnings);
  if (compileResult.warnings.length > 0) {
    throw new Error(`Compile failed with warnings: ${compileResult.warnings.join(', ')}`);
  }

  // Ensure VelvetRose and Hedione unrolled successfully
  const pea = compileResult.unrolled.find(u => u.name === 'PEA');
  const ger = compileResult.unrolled.find(u => u.name === 'Geraniol');
  const hedRaw = compileResult.unrolled.find(u => u.name === 'Hedione Raw');

  if (!pea || !ger || !hedRaw) {
    throw new Error(`Failed to unroll imported bases. pea=${!!pea}, ger=${!!ger}, hedRaw=${!!hedRaw}`);
  }

  // VelvetRose got 60% share (6g out of 10g), which splits into 80% PEA (4.8g) and 20% Geraniol (1.2g)
  // Hedione got 40% share (4g out of 10g), which unrolls into 100% Hedione Raw (4g)
  console.log(`  - Resolved PEA weight: ${pea.weight.toFixed(4)}g`);
  console.log(`  - Resolved Geraniol weight: ${ger.weight.toFixed(4)}g`);
  console.log(`  - Resolved Hedione Raw weight: ${hedRaw.weight.toFixed(4)}g`);

  if (Math.abs(pea.weight - 4.8) > 0.001 || Math.abs(ger.weight - 1.2) > 0.001 || Math.abs(hedRaw.weight - 4.0) > 0.001) {
    throw new Error("Resolved weights mismatch for imported components.");
  }

  console.log("Import Parsing, Gen, and Compile Test: PASSED");

  console.log("\nAll ChihuahuaScript advanced features completed successfully!");
}

runTests();

