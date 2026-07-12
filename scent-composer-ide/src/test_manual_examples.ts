import { parseScentScript, compileScentScript } from './compiler';
import type { RawMaterial, ScentProject } from './types';
import UNIFIED_RAW_MATERIALS from './assets/unified_raw_materials.json';

const realRMs = UNIFIED_RAW_MATERIALS as RawMaterial[];

// Mock external projects list for imports
const mockProjects: ScentProject[] = [
  {
    id: 'proj_summer_accords',
    name: 'SummerAccords',
    concepts: [],
    constants: [],
    blocks: [
      {
        id: 'block_fresh_citrus',
        name: 'FreshCitrus',
        type: 'base',
        lines: [
          { id: 'l1', name: 'Bergamot Essential Oil from PerfumersWorld', type: 'RM', amountExpr: '75' },
          { id: 'l2', name: 'Lemon Essential Oil from PerfumersWorld', type: 'RM', amountExpr: '25' }
        ]
      }
    ]
  }
];

const steps = [
  {
    name: "Step 1: Linear Formula",
    code: `
formula ColoniaRosada {
  target: 10g
  Bergamot Essential Oil from PerfumersWorld : 60
  Lemon Essential Oil from PerfumersWorld : 20
  Rose de Mai Absolute from PerfumersWorld : 15
  Sandalwood Essential Oil from PerfumersWorld : 5
}
`
  },
  {
    name: "Step 2: Global Constants",
    code: `
const CitrusTotal = 80;
const RoseRatio = 0.75;

formula ColoniaRosada {
  target: 10g
  Bergamot Essential Oil from PerfumersWorld : CitrusTotal * 0.75
  Lemon Essential Oil from PerfumersWorld : CitrusTotal * 0.25
  Rose de Mai Absolute from PerfumersWorld : (100 - CitrusTotal) * RoseRatio
  Sandalwood Essential Oil from PerfumersWorld : (100 - CitrusTotal) * (1 - RoseRatio)
}
`
  },
  {
    name: "Step 3: Reusable Bases",
    code: `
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
`
  },
  {
    name: "Step 4: Abstract Concepts",
    code: `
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
`
  },
  {
    name: "Step 5: Concept Bindings & Strength Scaling",
    code: `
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
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
`
  },
  {
    name: "Step 6: Dilutions & Active Solvent Tracking",
    code: `
concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}

base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
}

base VelvetRose {
  Rose de Mai Absolute 10% in DPG from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
`
  },
  {
    name: "Step 7: Safety & Ratio Limits",
    code: `
concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}

base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
}

base VelvetRose {
  Rose de Mai Absolute 10% in DPG from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  limit Rose de Mai Absolute from PerfumersWorld <= 1.5%
  limit ratio FreshCitrus : VelvetRose <= 5.5
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
`
  },
  {
    name: "Step 8: Olfactory Relationships",
    code: `
concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}

base FreshCitrus {
  Bergamot Essential Oil from PerfumersWorld : 75
  Lemon Essential Oil from PerfumersWorld : 25
  relation Bergamot Essential Oil from PerfumersWorld -> Lemon Essential Oil from PerfumersWorld : Modifier
}

base VelvetRose {
  Rose de Mai Absolute 10% in DPG from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  limit Rose de Mai Absolute from PerfumersWorld <= 1.5%
  limit ratio FreshCitrus : VelvetRose <= 5.5
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
`
  },
  {
    name: "Step 9: Modular Imports",
    code: `
import { FreshCitrus } from "SummerAccords";

concept WoodNote {
  default: Sandalwood Essential Oil from PerfumersWorld
  strength: 100%
}

base VelvetRose {
  Rose de Mai Absolute 10% in DPG from PerfumersWorld : 80
  Phenyl Ethyl Alcohol (PEA) from PerfumersWorld : 20
}

formula ColoniaRosada {
  target: 10g
  bind WoodNote = Sandalwood Essential Oil from PerfumersWorld @ 150%
  limit Rose de Mai Absolute from PerfumersWorld <= 1.5%
  limit ratio FreshCitrus : VelvetRose <= 5.5
  FreshCitrus : 80
  VelvetRose : 15
  WoodNote : 5
}
`
  }
];

console.log("=== Compiling Progressive Manual Examples Against Real Database ===");

steps.forEach((step) => {
  console.log(`\nTesting ${step.name}...`);
  try {
    const parsed = parseScentScript(step.code);
    
    // Find active formula to compile
    const activeFormula = parsed.blocks.find(b => b.type === 'formula');
    if (!activeFormula) {
      throw new Error("No formula block found in parsed script.");
    }
    
    const compiled = compileScentScript(
      parsed.blocks,
      parsed.concepts,
      parsed.constants,
      activeFormula.id,
      realRMs,
      mockProjects,
      parsed.imports
    );
    
    if (compiled.warnings.length > 0) {
      console.log(`  Warnings detected (${compiled.warnings.length}):`);
      compiled.warnings.forEach(w => console.log(`    - ${w}`));
    } else {
      console.log("  Successfully compiled with 0 warnings!");
    }
    
    console.log(`  Unrolled Ingredients: ${compiled.unrolled.length}`);
    compiled.unrolled.forEach(item => {
      console.log(`    - ${item.name} (${item.supplier}): ${item.weight.toFixed(4)}g (${item.cost.toFixed(2)} cost)`);
    });
  } catch (err) {
    console.error(`  Compilation FAILED: ${err instanceof Error ? err.message : err}`);
    throw err;
  }
});

console.log("\nAll progressive manual examples successfully validated by the real compiler against the real database!");
