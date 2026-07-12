import type { RawMaterial } from './types';

export interface AffinityMatch {
  name: string;
  score: number;
  reason: string;
}

export interface ScentSubstitution {
  name: string;
  reason: string;
}

// Olfactory Families
export const OlfactoryFamilies: { [materialPattern: string]: string } = {
  bergamot: 'Citrus',
  lemon: 'Citrus',
  citrus: 'Citrus',
  linalool: 'Floral-Fresh',
  linalyl: 'Floral-Fresh',
  pea: 'Floral-Rose',
  phenyl: 'Floral-Rose',
  geraniol: 'Floral-Rose',
  citronellol: 'Floral-Rose',
  florol: 'Floral-Muguet',
  helional: 'Floral-Watery',
  calone: 'Marine/Aquatic',
  aphermate: 'Marine/Ozonic',
  aquamate: 'Marine/Ozonic',
  floralozone: 'Marine/Floral',
  ambroxan: 'Amber-Mineral',
  cashmeran: 'Musky-Woody',
  galaxolide: 'Musk-Clean',
  ethylene: 'Musk-Warm',
  brassylate: 'Musk-Warm',
  oakmoss: 'Mossy-Woody',
  quinoline: 'Leathery-Green',
  isobutyl: 'Leathery-Green',
  isoe: 'Woody-Velvet',
  cedar: 'Woody-Dry',
  vertofix: 'Woody-Warm'
};

// Substitutes Map (Exact or clean name matching)
export const SubstitutesMap: { [materialClean: string]: ScentSubstitution[] } = {
  calone: [
    { name: 'Aquamate from PerfumersWorld', reason: 'Fresh ozonic pineapple-marine alternative' },
    { name: 'Floralozone from PerfumersWorld', reason: 'Diffusive green floral-marine alternative' }
  ],
  aquamate: [
    { name: 'Calone 10% in DPG from PerfumersWorld', reason: 'Classic marine sea-breeze alternative' },
    { name: 'Floralozone from PerfumersWorld', reason: 'Ozonic green alternative' }
  ],
  aphermate: [
    { name: 'Aquamate from PerfumersWorld', reason: 'Direct trade name synonym' },
    { name: 'Calone 10% in DPG from PerfumersWorld', reason: 'Ozonic alternative' }
  ],
  ambroxan: [
    { name: 'Iso E Super from PerfumersWorld', reason: 'Provides dry woody backing similar to Ambroxan amber facets' }
  ],
  isoe: [
    { name: 'Vertofix from PerfumersWorld', reason: 'Creamy amber-cedar substitute' },
    { name: 'Ambroxan from PerfumersWorld', reason: 'Enhances dry woody warmth' }
  ],
  bergamot: [
    { name: 'Lemon Essential Oil from PerfumersWorld', reason: 'Sparkling citrus substitute' },
    { name: 'Linalyl Acetate from PerfumersWorld', reason: 'Soft lavender-citrus facet maker' }
  ],
  linalool: [
    { name: 'Linalyl Acetate from PerfumersWorld', reason: 'Parallels sweet citrus-lavender floral tones' }
  ],
  pea: [
    { name: 'Geraniol from PerfumersWorld', reason: 'Bright rosy green isomer' },
    { name: 'CitronellOL from PerfumersWorld', reason: 'Waxy fresh rose-citrus note' }
  ],
  geraniol: [
    { name: 'Phenyl Ethyl Alcohol (PEA) from PerfumersWorld', reason: 'Honey-sweet deep rose backing' }
  ],
  galaxolide: [
    { name: 'Ethylene Brassylate from PerfumersWorld', reason: 'Warm, powdery macrocyclic musk substitute' }
  ],
  oakmoss: [
    { name: 'Isobutyl Quinoline 10% in DPG from PerfumersWorld', reason: 'Mossy leathery-green character substitute' }
  ]
};

// Affinity Matches database
export const AffinityAverages = [
  { matA: 'bergamot', matB: 'linalool', score: 96, reason: 'Classic Earl Grey Lavender-Citrus match' },
  { matA: 'bergamot', matB: 'linalyl', score: 94, reason: 'Natural citrus-lavender bouquet' },
  { matA: 'pea', matB: 'geraniol', score: 92, reason: 'Rose heart essential structural elements' },
  { matA: 'pea', matB: 'citronellol', score: 90, reason: 'Rose petal waxy freshness' },
  { matA: 'calone', matB: 'helional', score: 88, reason: 'Salty marine melon accord' },
  { matA: 'calone', matB: 'aphermate', score: 87, reason: 'Ozonic seashore ocean breeze' },
  { matA: 'calone', matB: 'aquamate', score: 87, reason: 'Ozonic seashore ocean breeze' },
  { matA: 'ambroxan', matB: 'isoe', score: 94, reason: 'Warm amber-wood base (molecule classic)' },
  { matA: 'ambroxan', matB: 'cashmeran', score: 88, reason: 'Velvety mineral ambergris' },
  { matA: 'oakmoss', matB: 'quinoline', score: 85, reason: 'Classic green leathery chypre backbone' }
];

// Helper to normalize material name
export function cleanMaterialName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+from\s+[a-zA-Z0-9_\s-]+/gi, '')
    .replace(/\b\d+%\s+in\s+[a-zA-Z0-9_-]+/gi, '')
    .replace(/\b\d+\s+dpg\b/gi, '')
    .replace(/[^a-z]/gi, '') // Keep only letters for family/affinity lookup
    .trim();
}

/**
 * Analyzes the list of active ingredients to generate recommendations
 */
export function analyzeHarmony(
  ingredients: Array<{ name: string; supplier?: string }>,
  rawMaterials: RawMaterial[]
): {
  detectedAccords: string[];
  pairingsSuggestions: AffinityMatch[];
  substitutions: { [ingredientName: string]: ScentSubstitution[] };
} {
  const detectedAccords: string[] = [];
  const pairingsSuggestions: AffinityMatch[] = [];
  const substitutions: { [ingredientName: string]: ScentSubstitution[] } = {};

  const cleanNames = ingredients.map(i => ({
    original: i.name,
    cleaned: cleanMaterialName(i.name)
  }));

  // 1. Detect Accords and Affinity Scores
  const presentCleanSet = new Set(cleanNames.map(c => c.cleaned));

  // Check rose accord
  if (presentCleanSet.has('pea') && (presentCleanSet.has('geraniol') || presentCleanSet.has('citronellol'))) {
    detectedAccords.push('Classic Rose Accord (Harmony: 92%)');
  }
  // Check citrus accord
  if (presentCleanSet.has('bergamot') && presentCleanSet.has('linalool')) {
    detectedAccords.push('Fresh Cologne Citrus Accord (Harmony: 95%)');
  }
  // Check marine accord
  if (presentCleanSet.has('calone') && (presentCleanSet.has('helional') || presentCleanSet.has('aphermate') || presentCleanSet.has('aquamate'))) {
    detectedAccords.push('Marine Salty Accord (Harmony: 88%)');
  }
  // Check woody base
  if (presentCleanSet.has('ambroxan') && presentCleanSet.has('isoe')) {
    detectedAccords.push('Mineral Amberwood Base (Harmony: 94%)');
  }

  // 2. Find missing pairings (Affinities)
  cleanNames.forEach(item => {
    AffinityAverages.forEach(aff => {
      let partner: string | null = null;
      if (aff.matA === item.cleaned) partner = aff.matB;
      else if (aff.matB === item.cleaned) partner = aff.matA;

      if (partner && !presentCleanSet.has(partner)) {
        // Find matching real raw material in database
        const dbMatch = rawMaterials.find(rm => cleanMaterialName(rm.name) === partner);
        if (dbMatch) {
          // Check if already suggested
          if (!pairingsSuggestions.some(p => p.name === dbMatch.name)) {
            pairingsSuggestions.push({
              name: dbMatch.name,
              score: aff.score,
              reason: `${aff.reason} (pairs with "${item.original}")`
            });
          }
        }
      }
    });
  });

  // 3. Find Substitutions
  cleanNames.forEach(item => {
    // Look up in SubstitutesMap
    let subs = SubstitutesMap[item.cleaned] || [];
    if (subs.length > 0) {
      substitutions[item.original] = subs;
    }
  });

  return {
    detectedAccords,
    pairingsSuggestions: pairingsSuggestions.slice(0, 4),
    substitutions
  };
}
