import { useState, useEffect, useMemo, useRef } from 'react';
import type { RawMaterial, ScentBlock, ScentConcept, IngredientLine, ScentBind, CompilerResult, ScentProject, ScentConstant } from './types';
import { parseScentScript, generateScentScript, compileScentScript, resolveBlockParts } from './compiler';
import { ToolboxPanel } from './components/ToolboxPanel';
import { WorkspacePanel } from './components/WorkspacePanel';
import { SolutionPanel } from './components/SolutionPanel';
import { ConsolePanel } from './components/ConsolePanel';
import { SimpleWorkspace } from './components/SimpleWorkspace';
import UNIFIED_RAW_MATERIALS from './assets/unified_raw_materials.json';
import { collection, onSnapshot, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth, googleProvider, isFirebaseConfigured } from './firebase';

const KNOWN_SUPPLIERS = [
  'Aroma & More', 'BASF', 'Bedoukian', 'Berje', 'Bestally', 'Biolandes',
  'Capua 1880', 'DRT', 'Duchaufour x Fraterworks', 'Firmenich', 'Flavex',
  'Floral Concept', 'Fraterworks', 'Fraterworks® Value', 'Givaudan', 'IFF',
  'Indesso', 'Kao', 'Kuraray', 'LMR', 'La Vecchia Distilleria', 'M.L. Ramnarain',
  'Mane', 'Miltitz', 'MySkinRecipes', 'Nelixia', 'Novorate Biotech', 'Payan Bertrand',
  'Penta', 'PerfumersWorld', 'Quintis', 'Robertet', 'SimpleScentsDIY', 'Symrise',
  'Synarome', 'TMV', 'Tadimety', 'Takasago', 'Users\' Created', 'Ventos', 'Vidara', 'Vigon'
];

function getMaterialSupplier(name: string, explicitSupplier?: string): string {
  if (explicitSupplier && explicitSupplier.trim()) {
    return explicitSupplier.trim();
  }
  const lowerName = name.toLowerCase();
  for (const supplier of KNOWN_SUPPLIERS) {
    if (lowerName.includes(`from ${supplier.toLowerCase()}`) || lowerName.includes(`/from ${supplier.toLowerCase()}`)) {
      return supplier;
    }
  }
  const match = name.match(/(?:from|\/\s*from)\s+([a-zA-Z0-9_\s&-]+)$/i);
  if (match) {
    return match[1].trim();
  }
  return "Other/Unknown";
}

// Seed initial projects
const initialProjects: ScentProject[] = [
  {
    id: 'proj_chypre',
    name: 'Chypre Floral Project',
    blocks: [
      {
        id: 'b_citrus_top',
        name: 'CitrusTop',
        type: 'base',
        docstring: '@name CitrusTop\n@vibe Classic sparkling citrus accord',
        lines: [
          { id: 'l_cit1', name: 'Bergamot Essential Oil from PerfumersWorld', type: 'RM', amountExpr: '60', supplier: 'PerfumersWorld' },
          { id: 'l_cit2', name: 'Lemon Essential Oil from PerfumersWorld', type: 'RM', amountExpr: '30', supplier: 'PerfumersWorld' },
          { id: 'l_cit3', name: 'Linalool Synthetic from PerfumersWorld', type: 'RM', amountExpr: '10', supplier: 'PerfumersWorld' }
        ]
      },
      {
        id: 'b_velvet_rose',
        name: 'VelvetRose',
        type: 'base',
        docstring: '@name VelvetRose\n@vibe Warm velvety rose base',
        lines: [
          { id: 'l_rose1', name: 'Phenyl Ethyl Alcohol (PEA) from PerfumersWorld', type: 'RM', amountExpr: '50', supplier: 'PerfumersWorld' },
          { id: 'l_rose2', name: 'Geraniol from PerfumersWorld', type: 'RM', amountExpr: '30', supplier: 'PerfumersWorld' },
          { id: 'l_rose3', name: 'CitronellOL from PerfumersWorld', type: 'RM', amountExpr: '20', supplier: 'PerfumersWorld' }
        ]
      },
      {
        id: 'f_chypre_skeleton',
        name: 'ChypreSkeleton',
        type: 'formula',
        docstring: '@name ChypreSkeleton\n@vibe Elegant structural blueprint',
        targetWeight: 10,
        lines: [
          { id: 'l_chy1', name: 'CitrusTop', type: 'Base', amountExpr: '120' },
          { id: 'l_chy2', name: 'VelvetRose', type: 'Base', amountExpr: 'CitrusTop * RoseToCitrusRatio' },
          { id: 'l_chy3', name: 'CleanWoodyVibe', type: 'Concept', amountExpr: '50' },
          { id: 'l_chy4', name: 'Oakmoss 10% in DPG from PerfumersWorld', type: 'RM', amountExpr: '15', supplier: 'PerfumersWorld' }
        ],
        binds: [
          { id: 'bnd_wood', conceptName: 'CleanWoodyVibe', targetName: 'Iso E Super from PerfumersWorld' }
        ],
        limits: [
          { id: 'lim_oakmoss', materialName: 'Oakmoss from PerfumersWorld', operator: '<=', value: '0.15%' }
        ]
      }
    ],
    concepts: [
      {
        id: 'c_woody',
        name: 'CleanWoodyVibe',
        defaultValue: 'Iso E Super from PerfumersWorld',
        docstring: '@vibe Dry clean cedarwood backing'
      }
    ],
    constants: [
      { id: 'c_rose_ratio', name: 'RoseToCitrusRatio', value: '0.5' }
    ]
  },
  {
    id: 'proj_aquatic',
    name: 'Aquatic Ocean Breeze Project',
    blocks: [
      {
        id: 'b_sea_breeze_top',
        name: 'SeaBreezeTop',
        type: 'base',
        docstring: '@name SeaBreezeTop\n@vibe Fresh marine top note accord',
        lines: [
          { id: 'l_aq1', name: 'Dihydro Myrcenol from PerfumersWorld', type: 'RM', amountExpr: '70', supplier: 'PerfumersWorld' },
          { id: 'l_aq2', name: 'Bergamot Essential Oil from PerfumersWorld', type: 'RM', amountExpr: '30', supplier: 'PerfumersWorld' }
        ]
      },
      {
        id: 'b_marine_moss_heart',
        name: 'MarineMossHeart',
        type: 'base',
        docstring: '@name MarineMossHeart\n@vibe Oceanic floral heart with mossy leather undertones\nHelional lends a dewy green floral lift.\nCalone 10% in DPG and Isobutyl Quinoline 10% in DPG represent dilutions where limits are automatically checked on active percentages.',
        lines: [
          { id: 'l_aqh1', name: 'Helional from PerfumersWorld', type: 'RM', amountExpr: '50', supplier: 'PerfumersWorld' },
          { id: 'l_aqh2', name: 'Calone 10% in DPG from PerfumersWorld', type: 'RM', amountExpr: '40', supplier: 'PerfumersWorld' },
          { id: 'l_aqh3', name: 'Isobutyl Quinoline 10% in DPG from PerfumersWorld', type: 'RM', amountExpr: '10', supplier: 'PerfumersWorld' }
        ]
      },
      {
        id: 'f_aquatic_skeleton',
        name: 'OceanBreezeParfum',
        type: 'formula',
        docstring: '@name OceanBreezeParfum\n@vibe Diffusive, salty marine scent with warm woody-amber drydown\nDemonstrates unrolling, active dilution auditing, and target scaling.',
        targetWeight: 10,
        lines: [
          { id: 'l_aqf1', name: 'SeaBreezeTop', type: 'Base', amountExpr: '100' },
          { id: 'l_aqf2', name: 'MarineMossHeart', type: 'Base', amountExpr: '120' },
          { id: 'l_aqf3', name: 'SeaSaltTexture', type: 'Concept', amountExpr: 'SeaBreezeTop * MarineBooster' },
          { id: 'l_aqf4', name: 'Cashmeran from PerfumersWorld', type: 'RM', amountExpr: '15', supplier: 'PerfumersWorld' }
        ],
        binds: [
          { id: 'bnd_aq_salt', conceptName: 'SeaSaltTexture', targetName: 'Ambroxan from PerfumersWorld' }
        ],
        limits: [
          { id: 'lim_aq_calone', materialName: 'Calone from PerfumersWorld', operator: '<=', value: '0.04%' },
          { id: 'lim_aq_ibq', materialName: 'Isobutyl Quinoline from PerfumersWorld', operator: '<=', value: '0.01%' }
        ]
      }
    ],
    concepts: [
      {
        id: 'c_aq_salt',
        name: 'SeaSaltTexture',
        defaultValue: 'Ambroxan from PerfumersWorld',
        docstring: '@vibe Salty mineral ocean spray texture'
      }
    ],
    constants: [
      { id: 'c_marine_booster', name: 'MarineBooster', value: '1.5' }
    ]
  }
];

export function App() {
  const hasLoadedProjectsRef = useRef(false);
  const hasLoadedUserDocRef = useRef(false);
  const hasLoadedProjectsFirstSnapshotRef = useRef(false);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(isFirebaseConfigured);

  const [projects, setProjects] = useState<ScentProject[]>(() => {
    const saved = localStorage.getItem('scent_projects_v10');
    return saved ? JSON.parse(saved) : initialProjects;
  });

  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    const saved = localStorage.getItem('selected_project_id_v10');
    return saved || initialProjects[1].id;
  });

  const activeProject = useMemo(() => {
    return projects.find(p => p.id === selectedProjectId) || projects[0] || initialProjects[1];
  }, [projects, selectedProjectId]);

  const blocks = activeProject.blocks;
  const concepts = activeProject.concepts;
  const constants = activeProject.constants;

  const [activeBlockId, setActiveBlockId] = useState<string | null>(() => {
    const saved = localStorage.getItem('active_block_id_v10');
    if (saved) return saved;
    return blocks.length > 0 ? blocks[blocks.length - 1].id : null;
  });

  // VB IDE layout toggles & parameters
  const [ideMode, setIdeMode] = useState<'pro' | 'simple'>('pro');
  const [activeMenu, setActiveMenu] = useState<'file' | 'edit' | 'view' | 'build' | 'help' | null>(null);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'designer' | 'code'>('designer');
  const [selectedPropertiesNode, setSelectedPropertiesNode] = useState<any>(null);
  const [showToolbox, setShowToolbox] = useState(false);
  const [showSolutionExplorer, setShowSolutionExplorer] = useState(false);
  const [showConsole, setShowConsole] = useState(true);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState<number>(1);
  const [activeConsoleTab, setActiveConsoleTab] = useState<'compounding' | 'safety' | 'harmony'>('compounding');
  const [showOpenProjectModal, setShowOpenProjectModal] = useState(false);
  const [openProjectSearchQuery, setOpenProjectSearchQuery] = useState('');

  const [compiledResult, setCompiledResult] = useState<CompilerResult>({ unrolled: [], hierarchy: null, warnings: [], audits: [] });
  const [scentScriptCode, setScentScriptCode] = useState('');
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [toggledSuppliers, setToggledSuppliers] = useState<string[]>(['PerfumersWorld', 'Fraterworks', "Users' Created", 'Other/Unknown']);

  // Real-time bracket matching status in header
  const bracketStatus = useMemo(() => {
    let openBraces = 0;
    let closeBraces = 0;
    for (let char of scentScriptCode) {
      if (char === '{') openBraces++;
      if (char === '}') closeBraces++;
    }
    const diff = Math.abs(openBraces - closeBraces);
    return {
      balanced: openBraces === closeBraces,
      diff,
      needed: openBraces > closeBraces ? '}' : '{'
    };
  }, [scentScriptCode]);

  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>(() => 
    (UNIFIED_RAW_MATERIALS as RawMaterial[]).map((rm, idx) => ({
      ...rm,
      supplier: getMaterialSupplier(rm.name, rm.supplier),
      id: `default_${idx}`
    }))
  );

  const handleWorkflowStepChange = (step: number) => {
    setActiveWorkflowStep(step);
    if (step === 1) {
      setShowToolbox(false);
      setShowSolutionExplorer(false);
      setShowConsole(false);
      setActiveWorkspaceTab('designer');
      setSelectedPropertiesNode({ type: 'project' });
    } else if (step === 2) {
      setShowToolbox(false);
      setShowSolutionExplorer(true);
      setShowConsole(false);
      setActiveWorkspaceTab('designer');
      if (concepts.length > 0) {
        setSelectedPropertiesNode({ type: 'concept', id: concepts[0].id });
      } else {
        setSelectedPropertiesNode(null);
      }
    } else if (step === 3) {
      setShowToolbox(false);
      setShowSolutionExplorer(true);
      setShowConsole(false);
      setActiveWorkspaceTab('designer');
      const baseBlock = blocks.find(b => b.type === 'base');
      if (baseBlock) {
        setActiveBlockId(baseBlock.id);
        setSelectedPropertiesNode({ type: 'block', id: baseBlock.id });
      }
    } else if (step === 4) {
      setShowToolbox(false);
      setShowSolutionExplorer(true);
      setShowConsole(false);
      setActiveWorkspaceTab('designer');
      const formulaBlock = blocks.find(b => b.type === 'formula');
      if (formulaBlock) {
        setActiveBlockId(formulaBlock.id);
        setSelectedPropertiesNode({ type: 'block', id: formulaBlock.id });
      }
    } else if (step === 5) {
      setShowToolbox(false);
      setShowSolutionExplorer(false);
      setShowConsole(false);
    }
  };

  const handleToggleSupplier = async (supplier: string) => {
    const nextToggled = toggledSuppliers.includes(supplier)
      ? toggledSuppliers.filter(s => s !== supplier)
      : [...toggledSuppliers, supplier];
    setToggledSuppliers(nextToggled);
    
    const user = auth.currentUser;
    if (user && isFirebaseConfigured) {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, { toggledSuppliers: nextToggled }, { merge: true });
    }
  };

  const handleClearSuppliers = async () => {
    setToggledSuppliers([]);
    const user = auth.currentUser;
    if (user && isFirebaseConfigured) {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, { toggledSuppliers: [] }, { merge: true });
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured) {
      console.log("Firebase is not configured, using static local raw materials.");
      return;
    }

    let unsubscribeUserRm: (() => void) | undefined;
    const publicRmCollRef = collection(db, "publicRawMaterials");

    // 1. Subscribe to Public Raw Materials
    console.log("Subscribing to publicRawMaterials from Firebase...");
    const unsubscribePublicRm = onSnapshot(publicRmCollRef, (snapshot) => {
      const publicList: RawMaterial[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const name = data.name || "Unnamed Material";
        publicList.push({
          id: docSnap.id,
          name,
          casNumber: data.casNumber || "",
          pricePerGram: typeof data.pricePerGram === "number" ? data.pricePerGram : 0,
          isDilution: !!data.isDilution,
          activeMaterial: data.activeMaterial || "",
          solvent: data.solvent || "",
          activePercent: typeof data.activePercent === "number" ? data.activePercent : 1,
          notes: data.notes || "",
          supplier: getMaterialSupplier(name, data.supplier)
        } as RawMaterial);
      });

      setRawMaterials(prev => {
        const defaults = prev.filter(rm => rm.id && rm.id.startsWith("default_"));
        const userSpecific = prev.filter(rm => rm.id && !rm.id.startsWith("default_") && !rm.id.startsWith("pub_") && !snapshot.docs.some(doc => doc.id === rm.id));
        return [...defaults, ...userSpecific, ...publicList];
      });
    }, (error) => {
      console.error("Firestore publicRawMaterials subscription error:", error);
    });

    let unsubscribeUserDoc: (() => void) | undefined;

    // 2. Subscribe to User Personal Raw Materials and Document
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeUserRm) {
        unsubscribeUserRm();
        unsubscribeUserRm = undefined;
      }
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = undefined;
      }

      if (user) {
        console.log(`User authenticated: ${user.uid}. Subscribing to user-specific raw materials...`);
        const userRmCollRef = collection(db, "users", user.uid, "rawMaterials");
        unsubscribeUserRm = onSnapshot(userRmCollRef, (snapshot) => {
          const userList: RawMaterial[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const name = data.name || "Unnamed Material";
            userList.push({
              id: docSnap.id,
              name,
              casNumber: data.casNumber || "",
              pricePerGram: typeof data.pricePerGram === "number" ? data.pricePerGram : 0,
              isDilution: !!data.isDilution,
              activeMaterial: data.activeMaterial || "",
              solvent: data.solvent || "",
              activePercent: typeof data.activePercent === "number" ? data.activePercent : 1,
              notes: data.notes || "",
              supplier: getMaterialSupplier(name, data.supplier)
            } as RawMaterial);
          });

          setRawMaterials(prev => {
            const defaultsAndPublic = prev.filter(rm => rm.id && (rm.id.startsWith("default_") || rm.id.startsWith("pub_")));
            return [...userList, ...defaultsAndPublic];
          });
        }, (error) => {
          console.error("Firestore user rawMaterials subscription error:", error);
        });

        const userDocRef = doc(db, "users", user.uid);
        unsubscribeUserDoc = onSnapshot(userDocRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data) {
              if (data.toggledSuppliers) {
                setToggledSuppliers(data.toggledSuppliers);
              }
              if (data.activeProjectId) {
                setSelectedProjectId(data.activeProjectId);
              }
              if (data.activeBlockId) {
                setActiveBlockId(data.activeBlockId);
              }
            }
          }
          hasLoadedUserDocRef.current = true;
          if (hasLoadedProjectsFirstSnapshotRef.current) {
            setIsWorkspaceLoading(false);
          }
        });
      } else {
        console.log("No user authenticated. Clearing user-specific raw materials and toggledSuppliers.");
        setRawMaterials(prev => prev.filter(rm => rm.id && (rm.id.startsWith("pub_") || rm.id.startsWith("default_"))));
        setToggledSuppliers(['PerfumersWorld', 'Fraterworks', "Users' Created", 'Other/Unknown']);
        hasLoadedProjectsRef.current = false;
        hasLoadedUserDocRef.current = false;
        setIsWorkspaceLoading(false);
      }
    });

    return () => {
      unsubscribePublicRm();
      unsubscribeAuth();
      if (unsubscribeUserRm) unsubscribeUserRm();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
    };
  }, []);

  // 1. Auth Listener
  const [currentUser, setCurrentUser] = useState<any>(null);
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // 2. Load projects from Firestore if logged in
  useEffect(() => {
    if (!isFirebaseConfigured || !currentUser) return;

    console.log(`Subscribing to composerProjects for user: ${currentUser.uid}`);
    const collRef = collection(db, "users", currentUser.uid, "composerProjects");
    const unsubscribe = onSnapshot(collRef, (snapshot) => {
      const remoteList: ScentProject[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        remoteList.push({
          id: docSnap.id,
          name: data.name || "Unnamed Project",
          blocks: data.blocks || [],
          concepts: data.concepts || [],
          constants: data.constants || []
        });
      });

      if (remoteList.length > 0) {
        setProjects(current => {
          const remoteStr = JSON.stringify(remoteList);
          const currentStr = JSON.stringify(current);
          if (remoteStr !== currentStr) {
            prevProjectsRef.current = remoteStr;
            return remoteList;
          }
          return current;
        });
      } else {
        console.log("Firestore empty. Initializing with local projects...");
        setProjects(current => {
          current.forEach(async (proj) => {
            const docRef = doc(db, "users", currentUser.uid, "composerProjects", proj.id);
            await setDoc(docRef, proj);
          });
          return current;
        });
      }
      hasLoadedProjectsRef.current = true;
      hasLoadedProjectsFirstSnapshotRef.current = true;
      if (hasLoadedUserDocRef.current) {
        setIsWorkspaceLoading(false);
      }
    }, (error) => {
      console.error("Firestore composerProjects subscription error:", error);
      setIsWorkspaceLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // 3. Sync changes from local state to LocalStorage or Firestore
  const prevProjectsRef = useRef<string>('');

  useEffect(() => {
    const projectsStr = JSON.stringify(projects);
    if (projectsStr === prevProjectsRef.current) return;
    prevProjectsRef.current = projectsStr;

    if (!currentUser) {
      localStorage.setItem('scent_projects_v10', projectsStr);
      localStorage.setItem('selected_project_id_v10', selectedProjectId);
    } else if (hasLoadedProjectsRef.current) {
      projects.forEach(async (proj) => {
        const docRef = doc(db, "users", currentUser.uid, "composerProjects", proj.id);
        await setDoc(docRef, proj);
      });
    }
  }, [projects, currentUser, selectedProjectId]);

  // 3.5. Sync view states
  useEffect(() => {
    if (!currentUser) {
      localStorage.setItem('selected_project_id_v10', selectedProjectId);
      if (activeBlockId) {
        localStorage.setItem('active_block_id_v10', activeBlockId);
      }
    } else if (hasLoadedUserDocRef.current) {
      const userDocRef = doc(db, "users", currentUser.uid);
      const updates: any = {};
      if (selectedProjectId) updates.activeProjectId = selectedProjectId;
      if (activeBlockId) updates.activeBlockId = activeBlockId;
      if (Object.keys(updates).length > 0) {
        setDoc(userDocRef, updates, { merge: true }).catch(err => {
          console.error("Failed to sync view states to Firestore", err);
        });
      }
    }
  }, [selectedProjectId, activeBlockId, currentUser]);

  // 4. Generate script code on changes
  useEffect(() => {
    const code = generateScentScript(blocks, concepts, constants, activeProject.imports);
    setScentScriptCode(code);
  }, [projects, selectedProjectId, blocks, concepts, constants, activeProject.imports]);

  // 5. Autocompilation compiler loop
  useEffect(() => {
    const activeBlock = blocks.find(b => b.id === activeBlockId);
    if (activeBlock && activeBlock.type === 'formula') {
      try {
        const result = compileScentScript(blocks, concepts, constants, activeBlock.id, rawMaterials, projects, activeProject.imports);
        result.warnings = [...parseWarnings, ...result.warnings];
        setCompiledResult(result);
      } catch (err) {
        setCompiledResult({
          unrolled: [],
          hierarchy: null,
          warnings: [`Compiler error: ${err instanceof Error ? err.message : err}`],
          audits: []
        });
      }
    } else if (activeBlock && activeBlock.type === 'base') {
      setCompiledResult({
        unrolled: activeBlock.lines.map((l: any) => ({
          name: l.name,
          supplier: l.supplier || 'Default',
          casNumber: '',
          weight: parseFloat(l.amountExpr) || 0,
          percentage: 0,
          cost: 0,
          notes: '',
          path: [activeBlock.name]
        })),
        hierarchy: null,
        warnings: parseWarnings,
        audits: []
      });
    } else {
      setCompiledResult({ unrolled: [], hierarchy: null, warnings: ['Select a formulation block to compile.'], audits: [] });
    }
  }, [blocks, concepts, constants, activeBlockId, rawMaterials, scentScriptCode, projects, activeProject.imports, parseWarnings]);

  // Compute resolved local parts
  const resolvedParts = useMemo(() => {
    const partsMap: { [blockId: string]: { [lineId: string]: number } } = {};
    blocks.forEach((b: ScentBlock) => {
      const warnings: string[] = [];
      partsMap[b.id] = resolveBlockParts(b, constants, warnings);
    });
    return partsMap;
  }, [blocks, constants]);

  // Project CRUD operations
  const handleAddProject = () => {
    const name = prompt('Enter project name:', 'New Project');
    if (!name || !name.trim()) return;
    const newProj: ScentProject = {
      id: `proj_${Date.now()}`,
      name: name.trim(),
      blocks: [
        {
          id: `b_${Date.now()}`,
          name: 'MyFormula',
          type: 'formula',
          targetWeight: 10,
          lines: []
        }
      ],
      concepts: [],
      constants: []
    };
    setProjects(prev => [...prev, newProj]);
    setSelectedProjectId(newProj.id);
    setActiveBlockId(newProj.blocks[0].id);
    setSelectedPropertiesNode({ type: 'block', id: newProj.blocks[0].id });
  };

  const handleDeleteProject = async (projId: string) => {
    if (projects.length <= 1) {
      alert('Must keep at least one project.');
      return;
    }
    const name = projects.find(p => p.id === projId)?.name;
    if (!confirm(`Are you sure you want to delete project "${name}"?`)) return;

    if (currentUser) {
      try {
        const docRef = doc(db, "users", currentUser.uid, "composerProjects", projId);
        await deleteDoc(docRef);
      } catch (e) {
        console.error("Failed to delete project from Firestore", e);
      }
    }

    const remaining = projects.filter(p => p.id !== projId);
    setProjects(remaining);
    if (selectedProjectId === projId) {
      const nextProj = remaining[remaining.length - 1];
      setSelectedProjectId(nextProj.id);
      setActiveBlockId(nextProj.blocks.length > 0 ? nextProj.blocks[nextProj.blocks.length - 1].id : null);
    }
  };

  // Block CRUD Operations
  const handleAddBlock = (type: 'base' | 'formula') => {
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    const name = type === 'formula' ? `Formula_${rand}` : `Base_${rand}`;
    const newBlock: ScentBlock = {
      id: `b_${Date.now()}`,
      name,
      type,
      lines: [],
      binds: [],
      limits: [],
      ...(type === 'formula' ? { targetWeight: 10 } : {})
    };
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return { ...p, blocks: [...p.blocks, newBlock] };
    }));
    setActiveBlockId(newBlock.id);
    setSelectedPropertiesNode({ type: 'block', id: newBlock.id });
  };

  const handleDeleteBlock = (id: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return { ...p, blocks: p.blocks.filter((b: ScentBlock) => b.id !== id) };
    }));
    if (activeBlockId === id) {
      const remaining = blocks.filter((b: ScentBlock) => b.id !== id);
      const nextBlockId = remaining.length > 0 ? remaining[remaining.length - 1].id : null;
      setActiveBlockId(nextBlockId);
      setSelectedPropertiesNode(nextBlockId ? { type: 'block', id: nextBlockId } : null);
    }
  };

  const handleCloneBlock = () => {
    const activeBlock = blocks.find(b => b.id === activeBlockId);
    if (!activeBlock) {
      alert('No active block selected to clone.');
      return;
    }
    const newName = prompt(`Enter new name for cloned block:`, `${activeBlock.name}_Copy`);
    if (!newName || !newName.trim()) return;
    const cleanName = newName.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    
    const clonedBlock: ScentBlock = {
      ...activeBlock,
      id: `b_${Date.now()}`,
      name: cleanName,
      lines: activeBlock.lines.map((l: any) => ({
        ...l,
        id: `l_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`
      }))
    };
    
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return { ...p, blocks: [...p.blocks, clonedBlock] };
    }));
    setActiveBlockId(clonedBlock.id);
    setSelectedPropertiesNode({ type: 'block', id: clonedBlock.id });
  };

  const handleUpdateProjectBrief = (brief: string) => {
    setProjects(prev => prev.map(p => p.id === selectedProjectId ? { ...p, brief } : p));
  };

  const handleUpdateProjectName = (name: string) => {
    setProjects(prev => prev.map(p => p.id === selectedProjectId ? { ...p, name } : p));
  };

  const handleUpdateBlock = (id: string, updates: Partial<ScentBlock>) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => b.id === id ? { ...b, ...updates } : b)
      };
    }));
  };

  // CRUD Line Operations
  const handleAddLine = (blockId: string) => {
    const newLine: IngredientLine = {
      id: `l_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: '',
      type: 'RM',
      amountExpr: '10'
    };
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => b.id === blockId ? { ...b, lines: [...b.lines, newLine] } : b)
      };
    }));
    setSelectedPropertiesNode({ type: 'line', blockId, lineId: newLine.id });
  };

  const handleUpdateLine = (blockId: string, lineId: string, updates: Partial<IngredientLine>) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            lines: b.lines.map((l: IngredientLine) => l.id === lineId ? { ...l, ...updates } : l)
          };
        })
      };
    }));
  };

  const handleCommitSuggestion = (sug: { targetBlockId: string; targetLineId: string; fieldName: 'amountExpr'; newValue: string }) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== sug.targetBlockId) return b;
          return {
            ...b,
            lines: b.lines.map((l: IngredientLine) => l.id === sug.targetLineId ? { ...l, [sug.fieldName]: sug.newValue } : l)
          };
        })
      };
    }));
  };

  const handleDeleteLine = (blockId: string, lineId: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          return { ...b, lines: b.lines.filter((l: IngredientLine) => l.id !== lineId) };
        })
      };
    }));
    if (selectedPropertiesNode?.type === 'line' && selectedPropertiesNode?.lineId === lineId) {
      setSelectedPropertiesNode({ type: 'block', id: blockId });
    }
  };

  const handleReorderLines = (blockId: string, startIndex: number, endIndex: number) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          const reordered = [...b.lines];
          const [removed] = reordered.splice(startIndex, 1);
          reordered.splice(endIndex, 0, removed);
          return { ...b, lines: reordered };
        })
      };
    }));
  };

  const handleAddIngredient = (name: string, type: 'RM' | 'Base' | 'Concept', supplier?: string) => {
    if (!activeBlockId) return;
    const newLine: IngredientLine = {
      id: `l_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name,
      type,
      amountExpr: type === 'Concept' ? '20' : type === 'Base' ? '10%' : '10',
      supplier
    };
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => b.id === activeBlockId ? { ...b, lines: [...b.lines, newLine] } : b)
      };
    }));
    setSelectedPropertiesNode({ type: 'line', blockId: activeBlockId, lineId: newLine.id });
  };

  // Bindings/Limits operations
  const handleAddBind = (blockId: string, conceptName: string, targetName: string, strength?: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          const binds = (b.binds || []).filter((x: ScentBind) => x.conceptName !== conceptName);
          const newBind: ScentBind = {
            id: `bind_${Date.now()}`,
            conceptName,
            targetName,
            strength
          };
          return { ...b, binds: [...binds, newBind] };
        })
      };
    }));
  };

  const handleUpdateBind = (blockId: string, id: string, updates: Partial<ScentBind>) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            binds: (b.binds || []).map((x: ScentBind) => x.id === id ? { ...x, ...updates } : x)
          };
        })
      };
    }));
  };

  const handleDeleteBind = (blockId: string, id: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            binds: (b.binds || []).filter((x: ScentBind) => x.id !== id)
          };
        })
      };
    }));
  };

  const handleAddLimit = (blockId: string, materialName: string, operator: '<=' | '>=' | '==', value: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          const newLimit = {
            id: `lim_${Date.now()}`,
            materialName,
            operator,
            value
          };
          return {
            ...b,
            limits: [...(b.limits || []), newLimit]
          };
        })
      };
    }));
  };

  const handleDeleteLimit = (blockId: string, limitId: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        blocks: p.blocks.map((b: ScentBlock) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            limits: (b.limits || []).filter((lim: any) => lim.id !== limitId)
          };
        })
      };
    }));
  };

  // Concepts handlers
  const handleAddConcept = (name: string, vibe?: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        concepts: [...p.concepts, {
          id: `concept_${Date.now()}`,
          name,
          defaultValue: 'Florosa',
          docstring: vibe
        }]
      };
    }));
  };

  const handleDeleteConcept = (id: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        concepts: p.concepts.filter((c: ScentConcept) => c.id !== id)
      };
    }));
    if (selectedPropertiesNode?.type === 'concept' && selectedPropertiesNode?.id === id) {
      setSelectedPropertiesNode(null);
    }
  };

  const handleUpdateConcept = (id: string, updates: Partial<ScentConcept>) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        concepts: p.concepts.map(c => c.id === id ? { ...c, ...updates } : c)
      };
    }));
  };

  const handleAddConstant = (name: string, value: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        constants: [...p.constants, { id: `const_${Date.now()}`, name, value }]
      };
    }));
  };

  const handleUpdateConstant = (id: string, updates: Partial<ScentConstant>) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        constants: p.constants.map(c => c.id === id ? { ...c, ...updates } : c)
      };
    }));
  };

  const handleDeleteConstant = (id: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== selectedProjectId) return p;
      return {
        ...p,
        constants: p.constants.filter(c => c.id !== id)
      };
    }));
    if (selectedPropertiesNode?.type === 'constant' && selectedPropertiesNode?.id === id) {
      setSelectedPropertiesNode(null);
    }
  };

  // Compile code tab script back to states
  const handleCodeChange = (newCode: string) => {
    setScentScriptCode(newCode);
  };

  const handleApplyCode = () => {
    try {
      const parsed = parseScentScript(scentScriptCode);
      setParseWarnings(parsed.warnings || []);
      if (parsed.blocks.length > 0) {
        setProjects(prev => prev.map(p => {
          if (p.id !== selectedProjectId) return p;
          return {
            ...p,
            blocks: parsed.blocks,
            concepts: parsed.concepts,
            constants: parsed.constants,
            imports: parsed.imports
          };
        }));
        
        const activeExists = parsed.blocks.some((b: any) => b.id === activeBlockId);
        if (!activeExists && parsed.blocks.length > 0) {
          const nextBlockId = parsed.blocks[parsed.blocks.length - 1].id;
          setActiveBlockId(nextBlockId);
          setSelectedPropertiesNode({ type: 'block', id: nextBlockId });
        }
      } else {
        alert('Invalid ScentScript code or no blocks found.');
      }
    } catch (err) {
      alert(`Parsing failed: ${err instanceof Error ? err.message : err}`);
    }
  };

  if (isWorkspaceLoading) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        background: 'var(--bg-app)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--gold-primary)',
        fontFamily: 'var(--font-main)'
      }}>
        <div style={{
          border: '1px solid var(--border-gold)',
          background: 'var(--bg-dropdown)',
          padding: '24px 32px',
          borderRadius: '4px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '24px',
            height: '24px',
            border: '2px solid rgba(212, 175, 55, 0.2)',
            borderTop: '2px solid var(--gold-primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}></div>
          <span style={{ fontSize: '0.75rem', letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Loading ScentComposer...
          </span>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', background: 'var(--bg-app)', color: 'var(--text-main)', overflow: 'hidden' }}>
      
      {/* Top Menu Bar */}
      <div className="vb-menu-bar" style={{
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-subtle)',
        height: '40px',
        fontSize: '0.82rem',
        userSelect: 'none',
        gap: '20px',
        position: 'relative',
        zIndex: 1000
      }}>
        <span style={{ fontWeight: 700, color: 'var(--gold-primary)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
          ScentComposer IDE v0.1.0
        </span>
        {!bracketStatus.balanced && (
          <span 
            style={{ 
              fontSize: '0.72rem', 
              padding: '2px 8px', 
              borderRadius: '4px', 
              background: 'rgba(255, 69, 58, 0.08)', 
              border: '1px solid var(--red-accent)',
              color: 'var(--red-accent)',
              fontWeight: 500,
              marginLeft: '4px'
            }}
          >
            Unmatched braces (needs {bracketStatus.diff} more {bracketStatus.needed})
          </span>
        )}
        
        <div style={{ display: 'flex', gap: '4px', height: '100%', alignItems: 'center' }}>
          {/* File Menu */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}
              style={{ border: 'none', background: 'transparent', color: activeMenu === 'file' ? 'var(--gold-primary)' : 'var(--text-main)', padding: '6px 12px', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              File
            </button>
            {activeMenu === 'file' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '2px',
                width: '160px',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column'
              }}>
                <button onClick={() => { setActiveMenu(null); handleAddProject(); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  New Project
                </button>
                <button onClick={() => { setActiveMenu(null); setShowOpenProjectModal(true); setOpenProjectSearchQuery(''); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  Load Project...
                </button>
                <button onClick={() => { setActiveMenu(null); handleDeleteProject(selectedProjectId); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--red-accent)', cursor: 'pointer' }}>
                  Delete Project
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setActiveMenu(activeMenu === 'edit' ? null : 'edit')}
              style={{ border: 'none', background: 'transparent', color: activeMenu === 'edit' ? 'var(--gold-primary)' : 'var(--text-main)', padding: '6px 12px', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              Edit
            </button>
            {activeMenu === 'edit' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '2px',
                width: '180px',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column'
              }}>
                <button onClick={() => { setActiveMenu(null); handleAddBlock('formula'); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  Add Finished Formula
                </button>
                <button onClick={() => { setActiveMenu(null); handleAddBlock('base'); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  Add Base / Note Block
                </button>
                <button onClick={() => { setActiveMenu(null); handleCloneBlock(); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  Save As (Clone Block...)
                </button>
              </div>
            )}
          </div>

          {/* View Menu */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setActiveMenu(activeMenu === 'view' ? null : 'view')}
              style={{ border: 'none', background: 'transparent', color: activeMenu === 'view' ? 'var(--gold-primary)' : 'var(--text-main)', padding: '6px 12px', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              View
            </button>
            {activeMenu === 'view' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '2px',
                width: '180px',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column'
              }}>
                <button onClick={() => { setActiveMenu(null); setShowToolbox(!showToolbox); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  {showToolbox ? 'Hide' : 'Show'} Raw Materials Catalog
                </button>
                <button onClick={() => { setActiveMenu(null); setShowSolutionExplorer(!showSolutionExplorer); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  {showSolutionExplorer ? 'Hide' : 'Show'} Formulation Portfolio
                </button>
                <button onClick={() => { setActiveMenu(null); setShowConsole(!showConsole); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  {showConsole ? 'Hide' : 'Show'} Safety & Audit Log
                </button>
              </div>
            )}
          </div>

          {/* Build Menu */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setActiveMenu(activeMenu === 'build' ? null : 'build')}
              style={{ border: 'none', background: 'transparent', color: activeMenu === 'build' ? 'var(--gold-primary)' : 'var(--text-main)', padding: '6px 12px', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              Build
            </button>
            {activeMenu === 'build' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '2px',
                width: '180px',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column'
              }}>
                <button onClick={() => { setActiveMenu(null); handleApplyCode(); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  Compile ChihuahuaScript
                </button>
              </div>
            )}
          </div>

          {/* Help Menu */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setActiveMenu(activeMenu === 'help' ? null : 'help')}
              style={{ border: 'none', background: 'transparent', color: activeMenu === 'help' ? 'var(--gold-primary)' : 'var(--text-main)', padding: '6px 12px', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              Help
            </button>
            {activeMenu === 'help' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '2px',
                width: '180px',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column'
              }}>
                <button onClick={() => { setActiveMenu(null); window.open(window.location.pathname + '?page=help', '_blank'); }} style={{ border: 'none', background: 'transparent', padding: '8px 12px', textAlign: 'left', color: 'var(--text-main)', cursor: 'pointer' }}>
                  Manual & API Schemas
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Workspace mode toggles */}
        <div style={{ marginLeft: 'auto', marginRight: '16px', display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            onClick={() => setIdeMode('pro')}
            style={{
              padding: '3px 8px',
              borderRadius: '3px',
              border: ideMode === 'pro' ? '1px solid var(--border-gold)' : '1px solid transparent',
              background: ideMode === 'pro' ? 'rgba(184, 115, 51, 0.15)' : 'transparent',
              color: ideMode === 'pro' ? 'var(--gold-primary)' : 'var(--text-muted)',
              fontSize: '0.72rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
          >
            Pro Workspace
          </button>
          <button
            onClick={() => setIdeMode('simple')}
            style={{
              padding: '3px 8px',
              borderRadius: '3px',
              border: ideMode === 'simple' ? '1px solid var(--border-gold)' : '1px solid transparent',
              background: ideMode === 'simple' ? 'rgba(184, 115, 51, 0.15)' : 'transparent',
              color: ideMode === 'simple' ? 'var(--gold-primary)' : 'var(--text-muted)',
              fontSize: '0.72rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
          >
            Simple Canvas
          </button>
        </div>

        {/* User profile / login button */}
        {isFirebaseConfigured && (
          <div style={{ marginLeft: '0px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            {currentUser ? (
              <>
                <img src={currentUser.photoURL || ''} alt="avatar" style={{ width: '22px', height: '22px', borderRadius: '50%', border: '1px solid var(--gold-primary)' }} />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{currentUser.displayName}</span>
                <button onClick={() => auth.signOut()} style={{ padding: '2px 8px', fontSize: '0.7rem' }}>Sign Out</button>
              </>
            ) : (
              <button 
                onClick={async () => {
                  try {
                    const { signInWithPopup } = await import('firebase/auth');
                    await signInWithPopup(auth, googleProvider);
                  } catch (e) {
                    console.error("Sign in failed", e);
                  }
                }} 
                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                className="primary"
              >
                Sign In
              </button>
            )}
          </div>
        )}
      </div>

      {/* Workflow Guide Bar */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(0,0,0,0.15)',
        borderBottom: '1px solid var(--border-subtle)',
        userSelect: 'none'
      }}>
        {/* Step Indicator Row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          height: '34px',
          padding: '0 16px',
          gap: '8px'
        }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '12px' }}>
            Workflow Guide:
          </span>
          {[
            { step: 1, label: '1. Setup & Brief' },
            { step: 2, label: '2. Concepts' },
            { step: 3, label: '3. Ideas & Bases' },
            { step: 4, label: '4. Main Formula' },
            { step: 5, label: '5. Audit & Safety' }
          ].map((item) => {
            const isActive = activeWorkflowStep === item.step;
            return (
              <button
                key={item.step}
                onClick={() => handleWorkflowStepChange(item.step)}
                style={{
                  border: 'none',
                  background: isActive ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                  color: isActive ? 'var(--gold-primary)' : 'var(--text-muted)',
                  fontSize: '0.72rem',
                  fontWeight: isActive ? 700 : 500,
                  padding: '4px 10px',
                  borderRadius: '3px',
                  cursor: 'pointer',
                  outline: 'none',
                  borderBottom: isActive ? '2px solid var(--gold-primary)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        
        {/* Contextual Sub-Tip Banner */}
        <div style={{
          background: 'rgba(0,0,0,0.3)',
          padding: '6px 16px',
          fontSize: '0.7rem',
          color: 'var(--gold-primary)',
          borderTop: '1px solid rgba(255,255,255,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Active Stage Instructions:</span>
          {activeWorkflowStep === 1 && "Create/select your project in the Formulation Portfolio, and write brief parameters in the Brief & Specifications panel."}
          {activeWorkflowStep === 2 && "Define creative concept placeholders (vibe tags) from your brief, and assign default fallback raw materials."}
          {activeWorkflowStep === 3 && "Build modular note blocks/bases. Select or add a base block, then click '+' on raw materials in the Raw Materials Catalog."}
          {activeWorkflowStep === 4 && "Design the main formula. Select your finished formula, then drag-and-drop your custom bases and concepts into it."}
          {activeWorkflowStep === 5 && "Review compliance. Check the Safety & Audit Log below for IFRA limit violations and run auto-fixes."}
        </div>
      </div>

      {/* Main Split Panels */}
      {ideMode === 'pro' ? (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        
        {/* Left Toolbox */}
        {showToolbox && (
          <div style={{ width: '300px', height: '100%', borderRight: '1px solid var(--border-subtle)' }}>
            <ToolboxPanel
              rawMaterials={rawMaterials}
              blocks={blocks}
              concepts={concepts}
              activeBlockId={activeBlockId}
              onAddIngredient={handleAddIngredient}
              selectedSuppliers={toggledSuppliers}
              onToggleSupplier={handleToggleSupplier}
              onClearSuppliers={handleClearSuppliers}
              onClose={() => setShowToolbox(false)}
            />
          </div>
        )}

        {/* Center Workspace (Form Designer / Code Editor) */}
        <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <WorkspacePanel
              activeBlockId={activeBlockId}
              blocks={blocks}
              rawMaterials={rawMaterials}
              concepts={concepts}
              resolvedParts={resolvedParts}
              compilerResult={compiledResult}
              onUpdateBlock={handleUpdateBlock}
              onUpdateLine={handleUpdateLine}
              onDeleteLine={handleDeleteLine}
              onAddLine={handleAddLine}
              onReorderLines={handleReorderLines}
              scentScriptCode={scentScriptCode}
              onCodeChange={handleCodeChange}
               onApplyCode={handleApplyCode}
              selectedPropertiesNode={selectedPropertiesNode}
              onSelectPropertiesNode={setSelectedPropertiesNode}
              activeWorkspaceTab={activeWorkspaceTab}
              onSetWorkspaceTab={setActiveWorkspaceTab}
              activeWorkflowStep={activeWorkflowStep}
              activeProject={activeProject}
              onUpdateProjectBrief={handleUpdateProjectBrief}
              onUpdateProjectName={handleUpdateProjectName}
              onAddBlock={handleAddBlock}
              onDeleteBlock={handleDeleteBlock}
              onAddConcept={handleAddConcept}
              onUpdateConcept={handleUpdateConcept}
              onDeleteConcept={handleDeleteConcept}
              onAddConstant={handleAddConstant}
              onUpdateConstant={handleUpdateConstant}
              onDeleteConstant={handleDeleteConstant}
              onAddBind={handleAddBind}
              onUpdateBind={handleUpdateBind}
              onDeleteBind={handleDeleteBind}
              onAddLimit={handleAddLimit}
              onDeleteLimit={handleDeleteLimit}
              showToolbox={showToolbox}
              setShowToolbox={setShowToolbox}
              showConsole={showConsole}
              setShowConsole={setShowConsole}
            />
          </div>

          {/* Bottom Console Panel */}
          {showConsole && (
            <div style={{ height: '240px', borderTop: '1px solid var(--border-subtle)' }}>
              <ConsolePanel
                compilerResult={compiledResult}
                rawMaterials={rawMaterials}
                activeBlockId={activeBlockId}
                blocks={blocks}
                onCommitSuggestion={handleCommitSuggestion}
                onAddIngredient={handleAddIngredient}
                onUpdateLine={handleUpdateLine}
                onClose={() => setShowConsole(false)}
                activeTab={activeConsoleTab}
                onTabChange={setActiveConsoleTab}
              />
            </div>
          )}
        </div>

        {/* Right Formulation Portfolio & Brief & Specifications Panel */}
        {showSolutionExplorer && (
          <div style={{ width: '320px', height: '100%', borderLeft: '1px solid var(--border-subtle)' }}>
            <SolutionPanel
              projects={projects}
              selectedProjectId={selectedProjectId}
              onSelectProject={setSelectedProjectId}
              onAddProject={handleAddProject}
              onDeleteProject={handleDeleteProject}
              blocks={blocks}
              concepts={concepts}
              rawMaterials={rawMaterials}
              activeBlockId={activeBlockId}
              onSelectBlock={(id) => {
                setActiveBlockId(id);
                setSelectedPropertiesNode({ type: 'block', id });
              }}
              onAddBlock={handleAddBlock}
              onDeleteBlock={handleDeleteBlock}
              onUpdateBlock={handleUpdateBlock}
              onAddConcept={handleAddConcept}
              onDeleteConcept={handleDeleteConcept}
              onUpdateConcept={handleUpdateConcept}
              onAddConstant={handleAddConstant}
              onUpdateConstant={handleUpdateConstant}
              onDeleteConstant={handleDeleteConstant}
              onAddBind={handleAddBind}
              onUpdateBind={handleUpdateBind}
              onDeleteBind={handleDeleteBind}
              onAddLimit={handleAddLimit}
              onDeleteLimit={handleDeleteLimit}
              selectedPropertiesNode={selectedPropertiesNode}
              onSelectPropertiesNode={setSelectedPropertiesNode}
              onUpdateLine={handleUpdateLine}
              activeWorkflowStep={activeWorkflowStep}
            />
          </div>
        )}
      </div>
      ) : (
        <SimpleWorkspace rawMaterials={rawMaterials} />
      )}
 
        {/* Open Project Search Modal */}
        {showOpenProjectModal && (() => {
          const filtered = projects.filter(p => p.name.toLowerCase().includes(openProjectSearchQuery.toLowerCase()));
          return (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0, 0, 0, 0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999
            }}>
              <div style={{
                background: 'var(--bg-dropdown)',
                border: '1px solid var(--border-gold)',
                borderRadius: '4px',
                width: '400px',
                padding: '16px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--gold-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Open Project
                  </span>
                  <button 
                    onClick={() => setShowOpenProjectModal(false)}
                    style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer', padding: '0 4px' }}
                  >
                    ×
                  </button>
                </div>
                
                <input 
                  type="text"
                  placeholder="Search projects..."
                  value={openProjectSearchQuery}
                  onChange={(e) => setOpenProjectSearchQuery(e.target.value)}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-main)',
                    fontSize: '0.8rem',
                    padding: '6px 10px',
                    borderRadius: '3px',
                    outline: 'none',
                    width: '100%'
                  }}
                  autoFocus
                />
                
                <div style={{ 
                  maxHeight: '240px', 
                  overflowY: 'auto', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '4px',
                  background: 'rgba(0,0,0,0.15)',
                  borderRadius: '3px',
                  padding: '4px',
                  border: '1px solid rgba(255,255,255,0.03)'
                }}>
                  {filtered.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        if (p.blocks && p.blocks.length > 0) {
                          setActiveBlockId(p.blocks[p.blocks.length - 1].id);
                          setSelectedPropertiesNode({ type: 'block', id: p.blocks[p.blocks.length - 1].id });
                        } else {
                          setActiveBlockId(null);
                          setSelectedPropertiesNode(null);
                        }
                        setShowOpenProjectModal(false);
                      }}
                      style={{
                        padding: '8px 10px',
                        fontSize: '0.78rem',
                        color: p.id === selectedProjectId ? 'var(--gold-primary)' : 'var(--text-main)',
                        background: p.id === selectedProjectId ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                        borderRadius: '3px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <span>{p.name}</span>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                        {p.blocks?.length || 0} items
                      </span>
                    </div>
                  ))}
                  {filtered.length === 0 && (
                    <div style={{ padding: '16px', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', fontStyle: 'italic' }}>
                      No projects match search query.
                    </div>
                  )}
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                  <button 
                    onClick={() => setShowOpenProjectModal(false)}
                    style={{ padding: '4px 12px', fontSize: '0.72rem' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

    </div>
  );
}

export default App;
