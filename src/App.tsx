import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Sparkles, 
  BookOpen, 
  ArrowRight, 
  Download, 
  CheckCircle2, 
  Trash2, 
  History, 
  Check, 
  Loader2, 
  HelpCircle, 
  Info, 
  Copy, 
  X, 
  Split, 
  Combine,
  Bookmark,
  Share2,
  Search,
  Filter,
  Globe,
  Database,
  Scissors
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import diff_match_patch from "diff-match-patch";
import { PHILOLOGICAL_EXAMPLES, PhilologicalExample } from "./examples";
import { 
  DivergenceCategory, 
  DiffSegment, 
  DivergencePayload, 
  AnalysisResult, 
  SavedAnnotation 
} from "./types";

// Helper to parse Wikisource title structure into main work vs. specific subpage edition/chapter
function parseWikisourceTitle(title: string) {
  const parts = title.split("/");
  if (parts.length > 1) {
    return {
      work: parts[0],
      edition: parts.slice(1).join(" › "),
      isSubpage: true
    };
  }
  return {
    work: title,
    edition: "Édition de base principale",
    isSubpage: false
  };
}

// Clean unreadable MediaWiki templates, brackets, syntax from HTML snippet
function cleanWikisourceSnippet(snippet: string): string {
  if (!snippet) return "";
  
  // Clean highlights to HTML strong
  let text = snippet
    .replace(/<span class="searchmatch">/g, "<strong>")
    .replace(/<\/span>/g, "</strong>");

  // Recursively clean wiki templates like {{...}}, up to 3 levels
  for (let i = 0; i < 3; i++) {
    text = text.replace(/\{\{[^{}]*\}\}/g, "");
  }

  // Clean links [[...|...]] and [[...]]
  text = text
    .replace(/\[\[[^\]]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[[^\]]+\]\]/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]*>/g, (tag) => {
      if (tag.startsWith("<strong>") || tag.startsWith("</strong>") || tag.startsWith("<em>") || tag.startsWith("</em>") || tag.startsWith("<b>") || tag.startsWith("</b>")) {
        return tag;
      }
      return "";
    })
    .trim();

  // Remove multiple spaces/dots
  text = text.replace(/\s+/g, " ").replace(/\.\.+/g, "...");

  if (!text || text === "..." || text.replace(/[.\s]/g, "") === "") {
    return "Texte original disponible. Cliquez sur un témoin pour charger l'intégralité de l'édition puis sélectionnez un segment d'intérêt.";
  }

  return text;
}

export default function App() {
  // Document inputs
  const [text1, setText1] = useState<string>(PHILOLOGICAL_EXAMPLES[0].text1);
  const [text2, setText2] = useState<string>(PHILOLOGICAL_EXAMPLES[0].text2);
  const [label1, setLabel1] = useState<string>(PHILOLOGICAL_EXAMPLES[0].source1Label);
  const [label2, setLabel2] = useState<string>(PHILOLOGICAL_EXAMPLES[0].source2Label);

  // Corpus Search Engine and filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedEra, setSelectedEra] = useState<string>("all");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");

  // Collation options
  const [semanticCleanup, setSemanticCleanup] = useState<boolean>(true);
  const [ignoreCase, setIgnoreCase] = useState<boolean>(false);

  // View state
  const [activeTab, setActiveTab] = useState<"unified" | "sideBySide">("unified");
  
  // Diffs state
  const [diffs, setDiffs] = useState<[number, string][]>([]);
  const [hasCompared, setHasCompared] = useState<boolean>(false);

  // Highlight selection & analysis states
  const [selectedDivergence, setSelectedDivergence] = useState<DivergencePayload | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [customNotes, setCustomNotes] = useState<string>("");
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Selected example for paragraph/verse sampling mode
  const [selectedExampleForSampling, setSelectedExampleForSampling] = useState<PhilologicalExample | null>(null);
  const [samplingTab, setSamplingTab] = useState<"source1" | "source2">("source1");
  const [samplingSelection, setSamplingSelection] = useState<{
    text1Selected: string;
    text2Aligned: string;
    start1: number;
    end1: number;
  } | null>(null);

  // Digital repository: custom user additions saved in browser database (infinite scale expansion)
  const [userDbExamples, setUserDbExamples] = useState<PhilologicalExample[]>([]);
  const [isSaveExampleFormOpen, setIsSaveExampleFormOpen] = useState<boolean>(false);
  const [newExName, setNewExName] = useState<string>("");
  const [newExAuthor, setNewExAuthor] = useState<string>("");
  const [newExDesc, setNewExDesc] = useState<string>("");
  const [newExEra, setNewExEra] = useState<"Moyen Âge" | "Renaissance" | "Moderne" | "Antiquité">("Moderne");
  const [newExLang, setNewExLang] = useState<string>("Français");
  const [newExLabel1, setNewExLabel1] = useState<string>("");
  const [newExLabel2, setNewExLabel2] = useState<string>("");

  useEffect(() => {
    if (isSaveExampleFormOpen) {
      setNewExLabel1(label1);
      setNewExLabel2(label2);
    }
  }, [isSaveExampleFormOpen, label1, label2]);

  // Local storage for annotations
  const [savedAnnotations, setSavedAnnotations] = useState<SavedAnnotation[]>([]);

  // Wikisource integration (External APIs)
  const [searchSource, setSearchSource] = useState<"local" | "wikisource">("local");
  const [wikisourceResults, setWikisourceResults] = useState<{ title: string; snippet: string; pageid: number }[]>([]);
  const [isSearchingWikisource, setIsSearchingWikisource] = useState<boolean>(false);
  const [wikisourceError, setWikisourceError] = useState<string | null>(null);
  const [loadingPageTitle, setLoadingPageTitle] = useState<string | null>(null);
  const [detectedEditions, setDetectedEditions] = useState<{[key: string]: string[]}>({});
  const [loadingEditions, setLoadingEditions] = useState<{[key: string]: boolean}>({});

  const loadEditionsForWork = async (title: string) => {
    if (loadingEditions[title]) return;
    setLoadingEditions(prev => ({ ...prev, [title]: true }));
    try {
      const baseTitle = title.split("/")[0];
      
      // Query subpages via are prefix query on namespace 0
      const subpagesUrl = `https://fr.wikisource.org/w/api.php?action=query&list=allpages&apnamespace=0&apprefix=${encodeURIComponent(baseTitle)}/&aplimit=30&format=json&origin=*`;
      const res = await fetch(subpagesUrl);
      let subpages: string[] = [];
      if (res.ok) {
        const data = await res.json();
        const pages = data?.query?.allpages || [];
        subpages = pages.map((p: any) => p.title);
      }
      
      // Query standard search for base title editions to capture stray pages
      const searchUrl = `https://fr.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(baseTitle + " edition")}&utf8=&format=json&origin=*`;
      const searchRes = await fetch(searchUrl);
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        const searchResults = searchData?.query?.search || [];
        searchResults.forEach((r: any) => {
          if (!subpages.includes(r.title) && r.title.toLowerCase().includes(baseTitle.toLowerCase())) {
            subpages.push(r.title);
          }
        });
      }

      // Add base page itself if not present
      if (!subpages.includes(baseTitle)) {
        subpages.unshift(baseTitle);
      }

      const filtered = subpages.filter(t => {
        const lower = t.toLowerCase();
        return !lower.includes("discussion:") && 
               !lower.includes("catégorie:") && 
               !lower.includes("index:") && 
               !lower.includes("aide:") && 
               !lower.includes("auteur:") && 
               !lower.includes("portail:");
      });

      setDetectedEditions(prev => ({ ...prev, [title]: filtered }));
    } catch (err) {
      console.error("Erreur de détection d'éditions :", err);
    } finally {
      setLoadingEditions(prev => ({ ...prev, [title]: false }));
    }
  };

  useEffect(() => {
    if (searchSource !== "wikisource" || !searchQuery.trim()) {
      setWikisourceResults([]);
      setWikisourceError(null);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsSearchingWikisource(true);
      setWikisourceError(null);
      try {
        const url = `https://fr.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchQuery)}&utf8=&format=json&origin=*`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error("Impossible de se connecter à Wikisource.");
        }
        const data = await res.json();
        if (data?.query?.search) {
          const results = data.query.search.map((item: any) => ({
            title: item.title,
            snippet: item.snippet,
            pageid: item.pageid
          }));
          setWikisourceResults(results);
          // Automatically retrieve alternative editions / chapters in background for each search result
          results.forEach((r: any) => {
            loadEditionsForWork(r.title);
          });
        } else {
          setWikisourceResults([]);
        }
      } catch (err: any) {
        setWikisourceError(err.message || "Erreur de connexion.");
        setWikisourceResults([]);
      } finally {
        setIsSearchingWikisource(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, searchSource]);

  const handleAutoCollateTwo = async (title1: string, title2: string) => {
    setLoadingPageTitle(title1);
    setWikisourceError(null);
    try {
      const loadText = async (title: string) => {
        const parseUrl = `https://fr.wikisource.org/w/api.php?action=parse&prop=text&page=${encodeURIComponent(title)}&format=json&origin=*`;
        let text = "";
        try {
          const parseRes = await fetch(parseUrl);
          if (parseRes.ok) {
            const parseData = await parseRes.json();
            const rawHtml = parseData?.parse?.text?.["*"];
            if (rawHtml) {
              const tempDiv = document.createElement("div");
              tempDiv.innerHTML = rawHtml;
              const classesToRemove = [
                ".ws-page-header", ".ws-page-footer", ".printfooter", ".noprint", 
                ".caption", ".headertemplate", ".footertemplate", ".mw-editsection", 
                ".ws-noexport", ".ws-summary", ".vignette", ".pagenum", ".double", 
                "style", "script"
              ];
              classesToRemove.forEach(cls => {
                tempDiv.querySelectorAll(cls).forEach(el => el.remove());
              });
              const textContainer = tempDiv.querySelector(".mw-parser-output") || tempDiv;
              text = textContainer.textContent || "";
            }
          }
        } catch (e) {
          console.warn(e);
        }

        if (!text || text.trim() === "") {
          const queryUrl = `https://fr.wikisource.org/w/api.php?action=query&prop=extracts&explaintext=true&titles=${encodeURIComponent(title)}&format=json&origin=*`;
          const queryRes = await fetch(queryUrl);
          if (queryRes.ok) {
            const queryData = await queryRes.json();
            const pages = queryData?.query?.pages;
            if (pages) {
              const pageId = Object.keys(pages)[0];
              text = pages[pageId]?.extract || "";
            }
          }
        }
        return text ? text.replace(/\r\n/g, "\n").replace(/\n\s*\n\s*\n+/g, "\n\n").trim().slice(0, 12000) : "";
      };

      const t1 = await loadText(title1);
      if (!t1) throw new Error(`Échec du chargement de ${title1}`);
      
      setLoadingPageTitle(title2);
      const t2 = await loadText(title2);
      if (!t2) throw new Error(`Échec du chargement de ${title2}`);

      setText1(t1);
      setLabel1(`Wikisource : ${title1}`);
      setText2(t2);
      setLabel2(`Wikisource : ${title2}`);
      
      setTimeout(() => {
        handleCompare();
      }, 50);

    } catch (err: any) {
      setWikisourceError(err.message || "Erreur de chargement d'éditions.");
    } finally {
      setLoadingPageTitle(null);
    }
  };

  const handleLoadFromWikisource = async (title: string, destination: "source1" | "source2" | "both") => {
    setLoadingPageTitle(title);
    setWikisourceError(null);
    try {
      // 1. Try first to use "action=parse&prop=text" which is the golden standard to resolve transcluded works
      const parseUrl = `https://fr.wikisource.org/w/api.php?action=parse&prop=text&page=${encodeURIComponent(title)}&format=json&origin=*`;
      let text = "";
      
      try {
        const parseRes = await fetch(parseUrl);
        if (parseRes.ok) {
          const parseData = await parseRes.json();
          const rawHtml = parseData?.parse?.text?.["*"];
          if (rawHtml) {
            // Clean HTML via DOM parsing
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = rawHtml;
            
            // Remove navigation, page headers, footers, numbers, notes, style & script tags
            const classesToRemove = [
              ".ws-page-header", ".ws-page-footer", ".printfooter", ".noprint", 
              ".caption", ".headertemplate", ".footertemplate", ".mw-editsection", 
              ".ws-noexport", ".ws-summary", ".vignette", ".pagenum", ".double", 
              "style", "script"
            ];
            classesToRemove.forEach(cls => {
              tempDiv.querySelectorAll(cls).forEach(el => el.remove());
            });
            
            // Get content text
            const textContainer = tempDiv.querySelector(".mw-parser-output") || tempDiv;
            text = textContainer.textContent || "";
          }
        }
      } catch (e) {
        console.warn("Parse API failed, falling back to extracts query", e);
      }

      // 2. If parse text is empty or failed, fallback to "explaintext" extracts query
      if (!text || text.trim() === "") {
        const queryUrl = `https://fr.wikisource.org/w/api.php?action=query&prop=extracts&explaintext=true&titles=${encodeURIComponent(title)}&format=json&origin=*`;
        const queryRes = await fetch(queryUrl);
        if (queryRes.ok) {
          const queryData = await queryRes.json();
          const pages = queryData?.query?.pages;
          if (pages) {
            const pageId = Object.keys(pages)[0];
            text = pages[pageId]?.extract || "";
          }
        }
      }

      if (!text || text.trim() === "") {
        throw new Error("Cette page Wikisource est vide, protégée ou ne contient aucun texte exploitable directement.");
      }

      // Clean multiple consecutive newlines or page indicators
      let cleanedText = text
        ? text
            .replace(/\r\n/g, "\n")
            .replace(/\n\s*\n\s*\n+/g, "\n\n") // replace excessive spacing
            .trim()
        : "";

      // Truncate to first 12,000 characters for fluid browser reactivity
      cleanedText = cleanedText.slice(0, 12000);
      
      if (destination === "source1") {
        setText1(cleanedText);
        setLabel1(`Wikisource : ${title}`);
      } else if (destination === "source2") {
        setText2(cleanedText);
        setLabel2(`Wikisource : ${title}`);
      } else {
        setText1(cleanedText);
        setText2(cleanedText);
        setLabel1(`Wikisource : ${title}`);
        setLabel2(`Copie de ${title} (Variante)`);
      }
      
      // Delay to ensure rendering is ready prior to comparison
      setTimeout(() => {
        handleCompare();
      }, 50);

    } catch (err: any) {
      setWikisourceError(err.message || "Impossible de récupérer le contenu.");
    } finally {
      setLoadingPageTitle(null);
    }
  };

  // Merge built-in and user custom databases
  const allExamples = useMemo(() => {
    return [...userDbExamples, ...PHILOLOGICAL_EXAMPLES];
  }, [userDbExamples]);

  // Memoized filtered examples matching query, era, and language over merged database
  const filteredExamples = useMemo(() => {
    return allExamples.filter((example) => {
      // 1. Era filter
      if (selectedEra !== "all" && example.era !== selectedEra) {
        return false;
      }
      // 2. Language filter
      if (selectedLanguage !== "all") {
        const langLower = example.language.toLowerCase();
        const selLower = selectedLanguage.toLowerCase();
        if (!langLower.includes(selLower)) {
          return false;
        }
      }
      // 3. Text search query
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesName = example.name.toLowerCase().includes(query);
        const matchesDesc = example.description.toLowerCase().includes(query);
        const matchesAuthor = example.author.toLowerCase().includes(query);
        const matchesTexts = 
          example.text1.toLowerCase().includes(query) || 
          example.text2.toLowerCase().includes(query);
        return matchesName || matchesDesc || matchesAuthor || matchesTexts;
      }
      return true;
    });
  }, [allExamples, searchQuery, selectedEra, selectedLanguage]);

  // Map arbitrary character offset in Edition 1 (text1) to Edition 2 (text2) using diff algorithm
  const getMappedText2 = (fullText1: string, fullText2: string, start1: number, end1: number): string => {
    if (start1 === -1 || start1 >= fullText1.length) {
      return "";
    }
    const dmp = new diff_match_patch();
    const computed = dmp.diff_main(fullText1, fullText2);
    
    let char1 = 0;
    let char2 = 0;
    let start2 = -1;
    let end2 = -1;
    
    for (const [op, text] of computed) {
      const len = text.length;
      if (op === 0) { // Equal
        if (start2 === -1 && char1 <= start1 && start1 < char1 + len) {
          start2 = char2 + (start1 - char1);
        }
        if (end2 === -1 && char1 <= end1 && end1 <= char1 + len) {
          end2 = char2 + (end1 - char1);
        }
        char1 += len;
        char2 += len;
      } else if (op === -1) { // Delete (only in text1)
        if (start2 === -1 && char1 <= start1 && start1 < char1 + len) {
          start2 = char2;
        }
        if (end2 === -1 && char1 <= end1 && end1 <= char1 + len) {
          end2 = char2;
        }
        char1 += len;
      } else if (op === 1) { // Insert (only in text2)
        char2 += len;
      }
    }
    
    if (start2 === -1) start2 = 0;
    if (end2 === -1) end2 = fullText2.length;
    
    const finalStart = Math.max(0, Math.min(start2, fullText2.length));
    const finalEnd = Math.max(finalStart, Math.min(end2, fullText2.length));
    
    return fullText2.substring(finalStart, finalEnd);
  };

  // Expand browser selection boundaries node to nearest line feed
  const snapToLines = (text: string, start: number, end: number) => {
    let newStart = start;
    while (newStart > 0 && text[newStart - 1] !== "\n") {
      newStart--;
    }
    let newEnd = end;
    while (newEnd < text.length && text[newEnd] !== "\n") {
      newEnd++;
    }
    return { start: newStart, end: newEnd };
  };

  // Expand browser selection boundaries node to nearest punctuation marker
  const snapToSentences = (text: string, start: number, end: number) => {
    let newStart = start;
    while (newStart > 0 && !['.', '!', '?', '\n'].includes(text[newStart - 1])) {
      newStart--;
    }
    while (newStart < start && /\s/.test(text[newStart])) {
      newStart++;
    }
    let newEnd = end;
    while (newEnd < text.length && !['.', '!', '?', '\n'].includes(text[newEnd])) {
      newEnd++;
    }
    if (newEnd < text.length && ['.', '!', '?'].includes(text[newEnd])) {
      newEnd++;
    }
    return { start: newStart, end: newEnd };
  };

  // Initialize comparison on load
  useEffect(() => {
    handleCompare();
    
    // Load existing annotations
    const cached = localStorage.getItem("litera_annotations");
    if (cached) {
      try {
        setSavedAnnotations(JSON.parse(cached));
      } catch (e) {
        console.error("Impossible de charger les annotations cachées.");
      }
    }

    // Load custom repository items
    const idb = localStorage.getItem("litera_user_examples");
    if (idb) {
      try {
        setUserDbExamples(JSON.parse(idb));
      } catch (e) {
        console.error("Impossible de charger le corpus utilisateur.");
      }
    }
  }, []);

  // Compute diff and layout
  const handleCompare = () => {
    if (!text1.trim() && !text2.trim()) {
      setDiffs([]);
      setHasCompared(true);
      return;
    }

    const dmp = new diff_match_patch();
    
    // Manage casing option safely
    const source1 = ignoreCase ? text1.toLowerCase() : text1;
    const source2 = ignoreCase ? text2.toLowerCase() : text2;

    const computedDiffs = dmp.diff_main(source1, source2);

    if (semanticCleanup) {
      dmp.diff_cleanupSemantic(computedDiffs);
    }

    setDiffs(computedDiffs);
    setHasCompared(true);
    
    // Close sidebar on new collation to prevent misalignment
    setSelectedDivergence(null);
    setIsSidebarOpen(false);
  };

  // Save workspace inputs as a reusable study case in the local database
  const handleSaveCurrentToCorpus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim() || !text1.trim()) return;

    const newEx: PhilologicalExample = {
      id: "user-" + Date.now(),
      name: `Témoin Personnel — ${newExName}`,
      description: newExDesc || "Cas d'étude personnalisé enregistré en bibliothèque locale.",
      source1Label: newExLabel1 || "Édition critique A",
      source2Label: newExLabel2 || "Édition critique B",
      text1: text1,
      text2: text2,
      era: newExEra,
      author: newExAuthor || "Autographe anonyme",
      language: newExLang,
      isUserAdded: true
    };

    const updated = [newEx, ...userDbExamples];
    setUserDbExamples(updated);
    localStorage.setItem("litera_user_examples", JSON.stringify(updated));
    
    // Reset and close
    setNewExName("");
    setNewExAuthor("");
    setNewExDesc("");
    setIsSaveExampleFormOpen(false);
  };

  // Delete an item from the user's personal database backings
  const handleDeleteUserExample = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = userDbExamples.filter(x => x.id !== id);
    setUserDbExamples(updated);
    localStorage.setItem("litera_user_examples", JSON.stringify(updated));
  };

  // Select a preset example triggers sampling selector rather than brute insertion
  const handleLoadExample = (example: PhilologicalExample) => {
    setSelectedExampleForSampling(example);
    setSamplingSelection(null);
    setSamplingTab("source1");
  };

  // Handles standard mouse text selection (barre bleue) over the manuscript reader
  const handleReaderMouseUp = (isSource1: boolean) => {
    if (!selectedExampleForSampling) return;
    const selection = window.getSelection();
    if (!selection) return;
    const selectedText = selection.toString();
    if (!selectedText || selectedText.trim().length === 0) return;

    const fullText1 = selectedExampleForSampling.text1;
    const fullText2 = selectedExampleForSampling.text2;

    const currentText = isSource1 ? fullText1 : fullText2;
    const index = currentText.indexOf(selectedText);
    if (index === -1) return;

    let text1Selected = "";
    let text2Aligned = "";
    let start1 = -1;
    let end1 = -1;

    if (isSource1) {
      start1 = index;
      end1 = index + selectedText.length;
      text1Selected = selectedText;
      text2Aligned = getMappedText2(fullText1, fullText2, start1, end1);
    } else {
      const start2 = index;
      const end2 = index + selectedText.length;
      text2Aligned = selectedText;
      text1Selected = getMappedText2(fullText2, fullText1, start2, end2);
    }

    setSamplingSelection({
      text1Selected,
      text2Aligned,
      start1,
      end1
    });
  };

  // Set selected fragment into workbench inputs and run comparison
  const handleConfirmSamplingInput = (useEntireText: boolean) => {
    if (!selectedExampleForSampling) return;

    if (useEntireText) {
      setText1(selectedExampleForSampling.text1);
      setText2(selectedExampleForSampling.text2);
    } else if (samplingSelection) {
      setText1(samplingSelection.text1Selected);
      setText2(samplingSelection.text2Aligned);
    } else {
      return;
    }

    setLabel1(selectedExampleForSampling.source1Label);
    setLabel2(selectedExampleForSampling.source2Label);

    // Reset workspace state
    setSelectedDivergence(null);
    setIsSidebarOpen(false);
    setSelectedExampleForSampling(null);
    setSamplingSelection(null);

    // Timeout to make state update solid
    setTimeout(() => {
      handleCompare();
      // Scroll smoothly to workbench
      const workbench = document.getElementById("collation-workbench");
      if (workbench) {
        workbench.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  };

  // Structuring the raw diffs into semantic visual segments (grouping Delete + Insert into single Substitution)
  const visualBlocks = useMemo(() => {
    interface VisualBlock {
      key: string;
      type: "equal" | "delete" | "insert" | "substitution";
      text1: string; // From Source 1
      text2: string; // From Source 2
      index1: number; // Index in native diffs
      index2?: number; // Corresponding index in native diffs
    }

    const blocks: VisualBlock[] = [];
    let i = 0;
    while (i < diffs.length) {
      const current = diffs[i];
      const op = current[0]; // -1 Delete, 0 Equal, 1 Insert
      const text = current[1];

      if (op === -1) {
        // Checking if next block is a matching adjacent insertion
        if (i + 1 < diffs.length && diffs[i + 1][0] === 1) {
          const nextText = diffs[i + 1][1];
          blocks.push({
            key: `sub-${i}`,
            type: "substitution",
            text1: text,
            text2: nextText,
            index1: i,
            index2: i + 1
          });
          i += 2;
        } else {
          blocks.push({
            key: `del-${i}`,
            type: "delete",
            text1: text,
            text2: "",
            index1: i
          });
          i++;
        }
      } else if (op === 1) {
        // Isolated green insertion
        blocks.push({
          key: `ins-${i}`,
          type: "insert",
          text1: "",
          text2: text,
          index1: i
        });
        i++;
      } else {
        // Common unchanged block
        blocks.push({
          key: `eq-${i}`,
          type: "equal",
          text1: text,
          text2: text,
          index1: i
        });
        i++;
      }
    }
    return blocks;
  }, [diffs]);

  // Handler for clicking a highlighted gap
  const handleBlockClick = async (block: {
    type: "delete" | "insert" | "substitution";
    text1: string;
    text2: string;
    index1: number;
    index2?: number;
  }) => {
    const currentIndex = block.index1;

    // Get exact context before the segment
    let contextBefore = "";
    let j = currentIndex - 1;
    while (j >= 0 && contextBefore.length < 150) {
      contextBefore = diffs[j][1] + contextBefore;
      j--;
    }
    if (contextBefore.length > 100) {
      contextBefore = "..." + contextBefore.slice(-100);
    }

    // Get exact context after the segment
    const afterStartIndex = (block.index2 !== undefined ? block.index2 : currentIndex) + 1;
    let contextAfter = "";
    let k = afterStartIndex;
    while (k < diffs.length && contextAfter.length < 150) {
      contextAfter += diffs[k][1];
      k++;
    }
    if (contextAfter.length > 100) {
      contextAfter = contextAfter.slice(0, 100) + "...";
    }

    const payload: DivergencePayload = {
      segment1: block.text1,
      segment2: block.text2,
      contextBefore: contextBefore,
      contextAfter: contextAfter,
      index: currentIndex
    };

    setSelectedDivergence(payload);
    setIsSidebarOpen(true);
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setCustomNotes("");
    setSaveSuccess(false);

    try {
      const response = await fetch("/api/analyse-divergence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("Erreur serveur lors de la requête de collation.");
      }

      const result: AnalysisResult = await response.json();
      setAnalysisResult(result);
    } catch (err: any) {
      setAnalysisResult({
        classification: "Variante stylistique", // fallback empty indicator
        explanation: "",
        confidence: 0,
        error: err.message || "Impossible de contacter le moteur philologique."
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Save reviewed analysis to annotation history log
  const handleSaveAnnotation = () => {
    if (!selectedDivergence || !analysisResult) return;

    const newAnnotation: SavedAnnotation = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      segment1: selectedDivergence.segment1,
      segment2: selectedDivergence.segment2,
      contextBefore: selectedDivergence.contextBefore,
      contextAfter: selectedDivergence.contextAfter,
      classification: analysisResult.classification,
      explanation: analysisResult.explanation || "Classification manuelle ou réévaluée.",
      confidence: analysisResult.confidence,
      historicalContext: analysisResult.historicalContext,
      userNotes: customNotes,
      timestamp: Date.now()
    };

    const updated = [newAnnotation, ...savedAnnotations];
    setSavedAnnotations(updated);
    localStorage.setItem("litera_annotations", JSON.stringify(updated));
    setSaveSuccess(true);

    setTimeout(() => {
      setSaveSuccess(false);
    }, 2500);
  };

  // Delete an annotation from log
  const handleDeleteAnnotation = (id: string) => {
    const updated = savedAnnotations.filter(a => a.id !== id);
    setSavedAnnotations(updated);
    localStorage.setItem("litera_annotations", JSON.stringify(updated));
  };

  // Clear all annotations
  const handleClearAllAnnotations = () => {
    if (confirm("Voulez-vous supprimer tout le journal d'annotations ?")) {
      setSavedAnnotations([]);
      localStorage.removeItem("litera_annotations");
    }
  };

  // Export annotations as JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(savedAnnotations, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `critique-annotations-${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export annotations as CSV
  const handleExportCSV = () => {
    const headers = ["ID", "Segment Source 1", "Segment Source 2", "Classification", "Explication Philologique", "Indice Confiance (%)", "Notes Personnelles", "Contexte Historique / Censure", "Date"];
    const rows = savedAnnotations.map(anno => [
      anno.id,
      `"${anno.segment1.replace(/"/g, '""')}"`,
      `"${anno.segment2.replace(/"/g, '""')}"`,
      `"${anno.classification}"`,
      `"${anno.explanation.replace(/"/g, '""')}"`,
      anno.confidence,
      `"${anno.userNotes.replace(/"/g, '""')}"`,
      `"${(anno.historicalContext || "").replace(/"/g, '""')}"`,
      new Date(anno.timestamp).toLocaleDateString()
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", encodeURI(csvContent));
    downloadAnchor.setAttribute("download", `critique-annotations-${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Calculate statistics for collation overview panel
  const stats = useMemo(() => {
    let substitutions = 0;
    let deletions = 0;
    let insertions = 0;
    
    visualBlocks.forEach(b => {
      if (b.type === "substitution") substitutions++;
      else if (b.type === "delete") deletions++;
      else if (b.type === "insert") insertions++;
    });

    return { substitutions, deletions, insertions, totalVariants: substitutions + deletions + insertions };
  }, [visualBlocks]);

  return (
    <div className="min-h-screen bg-[#F9F8F3] text-[#2C2C2C] font-sans selection:bg-[#EAE5D9] flex flex-col antialiased">
      {/* Visual background page accent representing vintage critical edition margins */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#5A5A40]" />

      {/* Primary Header */}
      <header className="border-b border-[#E2E0D4] bg-white py-6 px-6 sm:px-12 relative z-10 transition-all duration-200">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-[#5A5A40]" />
              <h1 id="app-title" className="font-serif text-3xl font-light tracking-tight text-[#5A5A40]">
                Litera<span className="font-semibold text-[#8C8A76]">-Diff</span>
              </h1>
              <span className="text-xs font-sans uppercase tracking-widest text-[#A3A18F] border-l border-[#E2E0D4] pl-4 font-normal hidden sm:inline">
                Digital Humanities Tool v2.4
              </span>
            </div>
            <p className="text-sm text-[#8C8A76] font-serif italic max-w-2xl">
              Collation de témoins critiques et diagnostic herméneutique de divergences par l'intelligence artificielle.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2 text-sm font-sans text-[#5A5A40]">
            <span className="opacity-60 text-xs font-mono">Projet: Manuscrit d'Ambrosia</span>
            <span className="text-xs font-semibold underline decoration-[#D4D1C1] underline-offset-4 font-mono">Philologue Mode / AI</span>
          </div>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* Curated Historical Datasets Search Engine */}
        <section className="bg-white border border-[#E2E0D4] rounded-sm p-6 space-y-6 shadow-sm">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0EFE6]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#F4F3ED] rounded-sm text-[#5A5A40]">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-sans font-bold uppercase tracking-wider text-[#5A5A40] flex items-center gap-2">
                  <span>Explorateur & Moteur de Recherche de Corpus</span>
                  <span className="text-[10px] bg-[#5A5A40] text-white px-2 py-0.5 rounded-full font-mono lowercase">database active</span>
                </h2>
                <p className="text-xs text-[#8C8A76] font-serif italic">
                  Explorez notre base de témoins critiques et étendez-la sans limites avec vos propres archives de collation.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsSaveExampleFormOpen(!isSaveExampleFormOpen)}
                className="px-3 py-1.5 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-sans uppercase tracking-wide rounded-sm font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <span>+ Enregistrer un Témoin</span>
              </button>
              <div className="text-xs font-mono text-[#5A5A40] bg-[#F4F3ED] px-3 py-1.5 rounded-sm border border-[#E2E0D4] font-semibold">
                {filteredExamples.length} / {allExamples.length} cas en rayon
              </div>
            </div>
          </div>

          {/* Form to add a new study case to database */}
          <AnimatePresence>
            {isSaveExampleFormOpen && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleSaveCurrentToCorpus}
                className="p-5 border border-[#5A5A40] bg-[#FDFDFB] rounded-sm overflow-hidden space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#E2E0D4] pb-2">
                  <span className="text-xs font-sans font-bold uppercase tracking-widest text-[#5A5A40]">
                    📥 ENREGISTRER L'ÉTAT DU COMPILATEUR DIRECTEMENT EN BIBLIOTHÈQUE
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSaveExampleFormOpen(false)}
                    className="text-stone-400 hover:text-stone-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-stone-500 leading-relaxed font-sans">
                  Cette option capture les deux textes (Édition A et Édition B) saisis dans le bloc de travail ci-dessous, ainsi que leurs étiquettes d'origine, et les sauvegarde sur votre machine locale sous forme de notice réutilisable et filtrable à l'infini.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Titre du cas d'étude * :</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Hugo — Le mot de la fin (Manuscrit de Jersey)"
                      value={newExName}
                      onChange={(e) => setNewExName(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Nom de l'auteur :</label>
                    <input
                      type="text"
                      placeholder="Ex: Victor Hugo"
                      value={newExAuthor}
                      onChange={(e) => setNewExAuthor(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Intitulé de l'Édition / Témoin A (Source 1) :</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Édition Originale (1857)"
                      value={newExLabel1}
                      onChange={(e) => setNewExLabel1(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Intitulé de l'Édition / Témoin B (Source 2) :</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Édition Censurée (1861)"
                      value={newExLabel2}
                      onChange={(e) => setNewExLabel2(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Description / Contexte critique :</label>
                  <textarea
                    placeholder="Ex: Variantes stylistiques majeures retirées sur l'épreuve finale par peur de l'exil politique..."
                    value={newExDesc}
                    onChange={(e) => setNewExDesc(e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Classification de l'époque :</label>
                    <select
                      value={newExEra}
                      onChange={(e: any) => setNewExEra(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none"
                    >
                      <option value="Antiquité">Antiquité</option>
                      <option value="Moyen Âge">Moyen Âge</option>
                      <option value="Renaissance">Renaissance</option>
                      <option value="Moderne">Moderne</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-sans font-bold text-stone-700 uppercase">Langue / Idiome :</label>
                    <input
                      type="text"
                      placeholder="Ex: Français, Moyen Français, Latin..."
                      value={newExLang}
                      onChange={(e) => setNewExLang(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:ring-1 focus:ring-[#5A5A40] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsSaveExampleFormOpen(false)}
                    className="px-3 py-1.5 text-xs text-stone-500 hover:bg-stone-100 rounded-sm font-sans uppercase font-medium"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#5A5A40] hover:bg-[#484833] text-white text-xs font-sans uppercase font-bold tracking-wide rounded-sm transition-all"
                  >
                    Sauvegarder dans mon Corpus
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Search Inputs & Filters Controls */}
          <div className="space-y-4">
            {/* Database Switcher */}
            <div className="flex border-b border-[#F0EFE6] pb-1 gap-4">
              <button
                type="button"
                onClick={() => {
                  setSearchSource("local");
                  setSearchQuery("");
                }}
                className={`pb-2 text-xs uppercase tracking-wider font-sans font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                  searchSource === "local"
                    ? "border-[#5A5A40] text-[#5A5A40]"
                    : "border-transparent text-[#8C8A76] hover:text-[#5A5A40]"
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Corpus Philologique Interne ({allExamples.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchSource("wikisource");
                  setSearchQuery("");
                }}
                className={`pb-2 text-xs uppercase tracking-wider font-sans font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                  searchSource === "wikisource"
                    ? "border-[#5A5A40] text-[#5A5A40]"
                    : "border-transparent text-[#8C8A76] hover:text-[#5A5A40]"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Base de Données Wikisource Live (API)</span>
              </button>
            </div>

            {/* Search Input Row */}
            <div className="relative">
              <span className="absolute left-3.5 top-3.5 text-[#A3A18F]">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  searchSource === "local"
                    ? "Rechercher par œuvre, auteur, un mot spécifique, une variante..."
                    : "Rechercher en direct un auteur ou une œuvre sur Wikisource (ex: Hugo, Molière, Voltaire...)"
                }
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F9F8F3] border border-[#E2E0D4] rounded-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] focus:bg-white transition-all font-sans placeholder-[#A3A18F]"
                title={searchSource === "local" ? "Saisissez un mot-clé ou un nom d'auteur" : "Saisissez un auteur ou un titre d'œuvre à rechercher en direct"}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-2.5 text-[#8C8A76] hover:text-[#5A5A40] text-xs font-sans p-1 bg-[#F0EFE6] hover:bg-[#E2E0D4] rounded-sm transition-all"
                  title="Effacer la recherche"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filtering Tags Rows (Local Mode) */}
            {searchSource === "local" ? (
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-1">
                {/* Era Pills filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-sans font-bold text-[#A3A18F] uppercase tracking-wider mr-1">Époque :</span>
                  {[
                    { value: "all", label: "Tous les âges" },
                    { value: "Moyen Âge", label: "Moyen Âge (XIIe-XVe)" },
                    { value: "Renaissance", label: "Renaissance (XVIe)" },
                    { value: "Moderne", label: "Moderne (XVIIe-XXe)" }
                  ].map((eraOpt) => (
                    <button
                      key={eraOpt.value}
                      onClick={() => setSelectedEra(eraOpt.value)}
                      className={`px-3 py-1 text-xs rounded-full transition-all cursor-pointer font-sans border ${
                        selectedEra === eraOpt.value
                          ? "bg-[#5A5A40] text-white border-[#5A5A40] font-semibold"
                          : "bg-[#FBFBFA] text-[#8C8A76] border-[#E2E0D4] hover:bg-[#F4F3ED] hover:text-[#5A5A40]"
                      }`}
                    >
                      {eraOpt.label}
                    </button>
                  ))}
                </div>

                {/* Language Pills filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-sans font-bold text-[#A3A18F] uppercase tracking-wider mr-1">Idiome :</span>
                  {[
                    { value: "all", label: "Tous" },
                    { value: "Français", label: "Français" },
                    { value: "Moyen", label: "Moyen-Français" },
                    { value: "Latin", label: "Latin" }
                  ].map((langOpt) => (
                    <button
                      key={langOpt.value}
                      onClick={() => setSelectedLanguage(langOpt.value)}
                      className={`px-3 py-1 text-xs rounded-full transition-all cursor-pointer font-sans border ${
                        selectedLanguage === langOpt.value
                          ? "bg-[#5A5A40] text-white border-[#5A5A40] font-semibold"
                          : "bg-[#FBFBFA] text-[#8C8A76] border-[#E2E0D4] hover:bg-[#F4F3ED] hover:text-[#5A5A40]"
                      }`}
                    >
                      {langOpt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Suggestion Row (Wikisource Mode) */
              <div className="flex flex-wrap items-center gap-2 pt-1 font-sans">
                <span className="text-[10px] font-sans font-bold text-[#A3A18F] uppercase tracking-wider mr-1">Suggestions en direct :</span>
                {[
                  "Victor Hugo",
                  "Baudelaire",
                  "La Bruyère",
                  "Molière",
                  "Gérard de Nerval",
                  "Zola"
                ].map((sugg) => (
                  <button
                    key={sugg}
                    type="button"
                    onClick={() => setSearchQuery(sugg)}
                    className="px-2.5 py-1 text-[11px] rounded bg-[#F4F3ED] text-[#5A5A40] border border-[#E2E0D4] hover:bg-[#E2E0D4] transition-all cursor-pointer"
                  >
                    {sugg}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Inline Wikisource Loading/Error display */}
          {wikisourceError && (
            <div className="p-3 bg-[#FCF8F2] border border-[#EADCC5] text-amber-800 rounded-sm text-xs font-sans flex items-center gap-2">
              <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>{wikisourceError}</span>
            </div>
          )}

          {/* Conditioned list renderer */}
          {searchSource === "local" ? (
            /* LOCAL MODE RESULTS */
            filteredExamples.length === 0 ? (
              <div className="py-12 text-center bg-[#F9F8F3] rounded-sm border border-[#E2E0D4] border-dashed space-y-3">
                <Search className="w-8 h-8 text-[#A3A18F] mx-auto opacity-70" />
                <p className="font-serif italic text-sm text-[#8C8A76]">
                  Aucun témoin ne correspond à vos filtres de recherche actuels.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedEra("all");
                    setSelectedLanguage("all");
                  }}
                  className="px-4 py-1.5 bg-[#5A5A40] hover:bg-[#484833] text-white font-sans text-xs uppercase tracking-wide rounded-sm shadow-sm transition-all cursor-pointer"
                >
                  Réinitialiser la recherche
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                {filteredExamples.map((example) => (
                  <div
                    key={example.id}
                    id={`btn-example-${example.id}`}
                    onClick={() => handleLoadExample(example)}
                    className="text-left p-4 rounded-sm border border-[#E2E0D4] bg-[#FBFBFA] hover:bg-[#F4F3ED] hover:border-[#5A5A40] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between h-full group focus:ring-1 focus:ring-[#5A5A40] relative overflow-hidden"
                  >
                    {example.isUserAdded && (
                      <button
                        onClick={(e) => handleDeleteUserExample(example.id, e)}
                        className="absolute top-3 right-3 p-1.5 text-stone-400 hover:text-red-600 bg-stone-100 hover:bg-red-50 rounded-sm transition-all z-20"
                        title="Supprimer ce témoin d'étude"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1.5 pr-8">
                        <span className={`text-[9px] font-sans font-bold uppercase px-2 py-0.5 rounded-full border ${
                          example.era === "Moyen Âge"
                            ? "bg-[#FFEAEA] text-[#C48484] border-[#FFC1C1]"
                            : example.era === "Renaissance"
                            ? "bg-[#F5EFEB] text-[#8C7055] border-[#D8CFC4]"
                            : "bg-[#E8F0E8] text-[#4A634A] border-[#B5D1B5]"
                        }`}>
                          {example.era}
                        </span>
                        <span className="text-[9px] font-mono text-[#8C8A76] bg-[#F0EFE6] px-1.5 py-0.5 rounded-sm">
                          {example.language}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <h3 className="font-serif text-sm font-semibold text-stone-800 line-clamp-1 flex items-center justify-between">
                          <span>{example.name.replace(/.* — /, "")}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#8C8A76] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                        </h3>
                        <p className="text-[10px] text-[#8C8A76] font-sans font-medium">
                          Auteur : {example.author}
                        </p>
                      </div>

                      <p className="text-[11px] text-stone-500 leading-relaxed font-sans line-clamp-3">
                        {example.description}
                      </p>
                    </div>

                    {/* Micro Witness snippet summary */}
                    <div className="mt-4 pt-3 border-t border-[#F0EFE6] flex items-center justify-between text-[9px] text-[#8C8A76] font-mono">
                      <span>Source : {example.text1.length} car.</span>
                      <span className="text-[#A3A18F] group-hover:text-[#5A5A40] font-sans font-semibold uppercase tracking-widest text-[8px]">
                        {example.text1.length > 200 ? "Sélecteur de fragment" : "Charger tout"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* WIKISOURCE LIVE MODE RESULTS */
            <div className="space-y-4 pt-2">
              {!isSearchingWikisource && wikisourceResults.length > 0 && (
                <div className="bg-[#F4F3ED] border border-[#E2E0D4] p-3.5 text-[11px] font-sans text-[#5A5A40] rounded-sm flex items-start gap-2.5 shadow-sm leading-relaxed">
                  <span className="bg-[#5A5A40] text-white font-bold px-1.5 py-0.5 rounded text-[8px] uppercase mt-0.5 font-mono flex-shrink-0">Collation d'Éditions</span>
                  <p>
                    <strong>Astuce de comparaison</strong> : Recherchez la première édition d'un texte ou d'un poème (ex: <em>"Les Fleurs du Mal 1857"</em>) et chargez-la dans le <strong>Témoin 1</strong>. Recherchez ensuite l'édition révisée ou augmentée de l'auteur, ou la version de la maison d'édition (ex: <em>"Les Fleurs du Mal 1861"</em>) et chargez-la dans le <strong>Témoin 2</strong> pour comparer l'évolution textuelle et les variantes critiques en temps réel !
                  </p>
                </div>
              )}

              {isSearchingWikisource ? (
                <div className="py-12 text-center bg-[#F9F8F3] rounded-sm border border-[#E2E0D4] border-dashed space-y-3">
                  <Loader2 className="w-8 h-8 text-[#5A5A40] animate-spin mx-auto animate-infinite" />
                  <p className="font-serif italic text-sm text-[#8C8A76]">
                    Recherche active des œuvres et éditions en temps réel sur l'API Wikisource française...
                  </p>
                </div>
              ) : wikisourceResults.length === 0 ? (
                <div className="py-12 text-center bg-[#F9F8F3] rounded-sm border border-[#E2E0D4] border-dashed space-y-3">
                  <Globe className="w-8 h-8 text-[#A3A18F] mx-auto opacity-70" />
                  <p className="font-serif italic text-sm text-[#8C8A76]">
                    {searchQuery.trim().length < 2 
                      ? "Saisissez au moins 2 caractères pour lancer une recherche instantanée dans Wikisource."
                      : "Aucune œuvre ni manuscrit trouvé pour ce mot-clé sur Wikisource."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  {wikisourceResults.map((result) => (
                    <div
                      key={result.pageid}
                      className="p-4 rounded-sm border border-[#E2E0D4] bg-[#FBFBFA] flex flex-col justify-between h-full hover:shadow-md transition-all relative overflow-hidden group border-l-2 border-l-[#5A5A40]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[9px] font-sans font-bold uppercase px-2 py-0.5 rounded-full border bg-stone-100 text-stone-600 border-stone-200 flex items-center gap-1">
                            <Globe className="w-2.5 h-2.5 text-[#5A5A40]" />
                            <span>Wikisource Live</span>
                          </span>
                          <span className="text-[9px] font-mono text-stone-400 bg-stone-50 px-1.5 py-0.5 rounded-sm">
                            ID: {result.pageid}
                          </span>
                        </div>

                      <div className="space-y-1">
                        {(() => {
                          const { work, edition, isSubpage } = parseWikisourceTitle(result.title);
                          const cleanSnippet = cleanWikisourceSnippet(result.snippet);
                          return (
                            <>
                              {isSubpage ? (
                                <>
                                  <div className="text-[9px] font-mono font-bold tracking-wider text-stone-400 uppercase break-words leading-tight" title={`Œuvre : ${work}`}>
                                    📚 {work}
                                  </div>
                                  <h3 className="font-serif text-[12.5px] font-bold text-[#5A5A40] leading-snug break-words" title={result.title}>
                                    {edition}
                                  </h3>
                                </>
                              ) : (
                                <>
                                  <div className="text-[9px] font-mono font-bold tracking-wider text-stone-500 uppercase leading-tight">
                                    📖 Édition de base
                                  </div>
                                  <h3 className="font-serif text-[14.5px] font-bold text-stone-800 leading-snug break-words" title={result.title}>
                                    {work}
                                  </h3>
                                </>
                              )}
                              <p 
                                className="text-[11px] text-stone-600 leading-relaxed font-serif line-clamp-3 bg-stone-50/50 p-2.5 rounded-sm italic border-l border-stone-200"
                                dangerouslySetInnerHTML={{ __html: cleanSnippet }}
                              />
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Controls to LOAD this wikisource content directly in working editors */}
                    <div className="mt-4 pt-3 border-t border-[#F0EFE6] space-y-2">
                      <p className="text-[9px] font-sans font-bold text-[#8C8A76] uppercase tracking-wider">
                        Charger cette édition dans :
                      </p>
                      
                      {loadingPageTitle === result.title ? (
                        <div className="flex items-center justify-center py-2 text-xs text-[#5A5A40] font-sans font-medium gap-1.5 bg-[#FAF9F5] rounded border border-[#E2E0D4] w-full">
                          <Loader2 className="w-4 h-4 animate-spin text-[#5A5A40]" />
                          <span>Calcul du manuscrit...</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLoadFromWikisource(result.title, "source1")}
                            className="px-2 py-1.5 bg-[#FFF0F0] hover:bg-[#FFE0E0] text-[#A00000] font-sans text-[10.5px] font-bold rounded-sm transition-all cursor-pointer flex items-center justify-center gap-1 border border-[#FFC1C1] text-center"
                            title="Placer dans le Témoin 1 (Édition A)"
                          >
                            🖍️ Témoin 1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadFromWikisource(result.title, "source2")}
                            className="px-2 py-1.5 bg-[#F0FDF4] hover:bg-[#E2FBE9] text-[#006000] font-sans text-[10.5px] font-bold rounded-sm transition-all cursor-pointer flex items-center justify-center gap-1 border border-[#B5D1B5] text-center"
                            title="Placer dans le Témoin 2 (Édition B)"
                          >
                            🖍️ Témoin 2
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Discovery of Alternative editions / variants on Wikisource */}
                    <div className="mt-3.5 pt-3 border-t border-[#E2E0D4] space-y-2">
                      {detectedEditions[result.title] ? (
                        <div className="space-y-1.5 bg-[#F9F8F3] p-2.5 rounded border border-[#E2E0D4] font-sans">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-sans font-extrabold text-[#5A5A40] uppercase tracking-wider flex items-center gap-1">
                              <Database className="w-2.5 h-2.5" />
                              <span>Versions & Chapitres ({detectedEditions[result.title].length})</span>
                            </span>
                            <span className="text-[8px] font-mono text-stone-400">Prêt</span>
                          </div>
                          {detectedEditions[result.title].length <= 1 ? (
                            <p className="text-[9px] text-stone-500 italic font-sans leading-tight">
                              Aucun autre chapitre ou édition annexe détecté.
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                              {detectedEditions[result.title].map((editionItem, idx) => {
                                const friendlyName = editionItem.replace(result.title.split("/")[0] + "/", "");
                                const isCurrent = editionItem === result.title;
                                
                                return (
                                  <div 
                                    key={idx} 
                                    className={`flex flex-col gap-1 p-1.5 rounded-sm border transition-colors ${
                                      isCurrent 
                                        ? "bg-[#FAF9F5] border-[#5A5A40]" 
                                        : "bg-white border-stone-200 hover:border-[#5A5A40]"
                                    }`}
                                  >
                                    <div className="flex justify-between items-start gap-1">
                                      <span className="text-[9.5px] font-serif font-semibold text-stone-800 break-words leading-tight" title={editionItem}>
                                        📄 {friendlyName || "Édition de base principale"}
                                      </span>
                                      {isCurrent && (
                                        <span className="text-[7.5px] bg-[#5A5A40] text-white px-1 font-mono rounded-sm font-bold uppercase shrink-0">
                                          Actif
                                        </span>
                                      )}
                                    </div>
                                    {loadingPageTitle === editionItem ? (
                                      <span className="text-[8.5px] text-[#5A5A40] font-sans italic flex items-center gap-1.5 py-0.5">
                                        <Loader2 className="w-2.5 h-2.5 animate-spin text-[#5A5A40]" /> Téléchargement...
                                      </span>
                                    ) : (
                                      <div className="grid grid-cols-2 gap-1 text-[8.5px] font-sans mt-0.5">
                                        <button
                                          type="button"
                                          onClick={() => handleLoadFromWikisource(editionItem, "source1")}
                                          className="px-1 py-0.5 bg-[#FFF0F0] text-red-900 hover:bg-[#FFD2D2] rounded-sm border border-[#FFD2D2] transition-colors cursor-pointer text-center font-medium"
                                          title={`Placer dans Témoin 1`}
                                        >
                                          Témoin 1
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleLoadFromWikisource(editionItem, "source2")}
                                          className="px-1 py-0.5 bg-[#F0FDF4] text-green-900 hover:bg-[#DCFCE7] rounded-sm border border-[#BBF7D0] transition-colors cursor-pointer text-center font-medium"
                                          title={`Placer dans Témoin 2`}
                                        >
                                          Témoin 2
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={loadingEditions[result.title]}
                          onClick={() => loadEditionsForWork(result.title)}
                          className="w-full text-[9px] font-sans font-bold text-[#5A5A40] hover:text-[#484833] bg-[#F4F3ED] hover:bg-[#E2E0D4] py-1 px-2 rounded-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-[#E2E0D4] hover:border-[#5A5A40]"
                        >
                          {loadingEditions[result.title] ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5A5A40]" />
                              <span>Détection active...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3 text-[#5A5A40]" />
                              <span>Rechercher les chapitres & versions</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

        {/* Side-by-Side Dual Source Inputs */}
        <section id="collation-inputs" className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
          
          {/* Source Text 1 Wrapper */}
          <div className="flex flex-col bg-white border border-[#E2E0D4] rounded-sm p-5 space-y-3.5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F0EFE6] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFEAEA] border border-[#FFC1C1]" />
                <input
                  type="text"
                  value={label1}
                  onChange={(e) => setLabel1(e.target.value)}
                  className="font-sans text-sm font-semibold text-[#5A5A40] max-w-full focus:outline-none focus:border-b focus:border-[#5A5A40] py-0.5 bg-transparent"
                  title="Modifier l'intitulé du témoin 1"
                />
              </div>
              <span className="text-[10px] text-[#8C8A76] font-mono bg-[#F4F3ED] px-2 py-0.5 rounded-sm">
                {text1.trim().split(/\s+/).filter(Boolean).length} Mots • {text1.length} Caractères
              </span>
            </div>
            <textarea
              id="textarea-source-1"
              value={text1}
              onChange={(e) => {
                setText1(e.target.value);
                // Instant update
                setTimeout(() => handleCompare(), 10);
              }}
              placeholder="Collez ou rédigez ici le texte source de base (témoin original)..."
              className="w-full h-44 text-sm font-serif leading-relaxed text-[#2C2C2C] bg-stone-50/20 p-3.5 rounded-sm border border-[#E2E0D4] focus:bg-white focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] transition-all resize-none outline-none"
            />
          </div>

          {/* Source Text 2 Wrapper */}
          <div className="flex flex-col bg-white border border-[#E2E0D4] rounded-sm p-5 space-y-3.5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F0EFE6] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E8F0E8] border border-[#B5D1B5]" />
                <input
                  type="text"
                  value={label2}
                  onChange={(e) => setLabel2(e.target.value)}
                  className="font-sans text-sm font-semibold text-[#5A5A40] max-w-full focus:outline-none focus:border-b focus:border-[#5A5A40] py-0.5 bg-transparent"
                  title="Modifier l'intitulé du témoin 2"
                />
              </div>
              <span className="text-[10px] text-[#8C8A76] font-mono bg-[#F4F3ED] px-2 py-0.5 rounded-sm">
                {text2.trim().split(/\s+/).filter(Boolean).length} Mots • {text2.length} Caractères
              </span>
            </div>
            <textarea
              id="textarea-source-2"
              value={text2}
              onChange={(e) => {
                setText2(e.target.value);
                // Instant update
                setTimeout(() => handleCompare(), 10);
              }}
              placeholder="Collez ou rédigez ici le texte témoin divergent à collationner..."
              className="w-full h-44 text-sm font-serif leading-relaxed text-[#2C2C2C] bg-stone-50/20 p-3.5 rounded-sm border border-[#E2E0D4] focus:bg-white focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] transition-all resize-none outline-none"
            />
          </div>

        </section>

        {/* Dynamic Chapter / Segment Selection Tool for loaded witnesses */}
        {text1.trim() && text2.trim() && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-[#FAF9F5] border border-[#E2E0D4] rounded-sm gap-3 shadow-xs">
            <div className="space-y-0.5 text-left">
              <h4 className="font-serif text-xs font-bold text-[#5A5A40] flex items-center gap-1.5">
                <Scissors className="w-3.5 h-3.5" />
                <span>Sélecteur de Passage & Alignement de Chapitres précis</span>
              </h4>
              <p className="text-[10px] text-stone-500 font-sans">
                Ces éditions de Wikisource ou vos documents sont longs ? Surlignez un extrait précisément pour l'aligner et cibler l'étude.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const cleanLbl1 = label1.replace("Wikisource : ", "");
                const cleanLbl2 = label2.replace("Wikisource : ", "");
                const tempExample: PhilologicalExample = {
                  id: "temp_active_sampling",
                  name: `${cleanLbl1} vs ${cleanLbl2}`,
                  description: "Surlignez un vers, un paragraphe ou un chapitre précis à la souris pour extraire et analyser l'extrait aligné.",
                  source1Label: label1,
                  source2Label: label2,
                  text1: text1,
                  text2: text2,
                  era: "Moderne",
                  author: "Documents Actifs",
                  language: "Français"
                };
                setSelectedExampleForSampling(tempExample);
                setSamplingSelection(null);
                setSamplingTab("source1");
              }}
              className="px-4 py-2 bg-[#5A5A40] text-stone-100 hover:bg-[#484833] text-xs font-sans font-bold rounded-sm border border-transparent shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:translate-y-0.5"
              title="Découper et aligner un sous-ensemble/chapitre précis de vos textes chargés"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Cibler un chapitre / extrait ✂️</span>
            </button>
          </div>
        )}

        {/* Algorithm Configuration & Collation Trigger Bar */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded bg-[#F4F3ED] border border-[#E2E0D4]">
          
          {/* Checkbox Parameters */}
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-mono font-medium text-[#5A5A40] select-none cursor-pointer">
              <input
                id="checkbox-semantic-cleanup"
                type="checkbox"
                checked={semanticCleanup}
                onChange={(e) => {
                  setSemanticCleanup(e.target.checked);
                  // Instant update upon toggling option
                  setTimeout(() => handleCompare(), 50);
                }}
                className="w-4 h-4 accent-[#5A5A40] rounded border-[#E2E0D4] text-[#5A5A40]"
              />
              Nettoyage sémantique (simplification humaine)
            </label>

            <label className="flex items-center gap-2 text-xs font-mono font-medium text-[#5A5A40] select-none cursor-pointer">
              <input
                id="checkbox-ignore-case"
                type="checkbox"
                checked={ignoreCase}
                onChange={(e) => {
                  setIgnoreCase(e.target.checked);
                  // Instant update upon toggling option
                  setTimeout(() => handleCompare(), 50);
                }}
                className="w-4 h-4 accent-[#5A5A40] rounded border-[#E2E0D4] text-[#5A5A40]"
              />
              Ignorer la casse (A ≠ a)
            </label>
          </div>

          {/* Central Trigger Button */}
          <button
            id="btn-trigger-collation"
            onClick={handleCompare}
            className="px-10 py-3 bg-[#5A5A40] text-white rounded-full font-sans text-xs tracking-widest uppercase hover:bg-[#484833] transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
          >
            <span>Analyser les divergences</span>
          </button>
        </section>

        {/* Dynamic Comparison Visualizer Panel */}
        {hasCompared && (
          <section id="collation-output-panel" className="bg-white border border-[#E2E0D4] rounded-sm shadow-sm overflow-hidden flex flex-col">
            
            {/* Visualizer Header Controls */}
            <div className="bg-[#FBFBFA] border-b border-[#E2E0D4] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5A5A40]/70 animate-pulse" />
                <h3 className="text-xs font-sans font-bold tracking-wider uppercase text-[#5A5A40]">
                  Résultat de Collation Instantanée
                </h3>
              </div>

              {/* View Toggles */}
              <div className="flex items-center space-x-1.5 self-start">
                <button
                  id="tab-view-unified"
                  onClick={() => setActiveTab("unified")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all text-stone-700 cursor-pointer ${
                    activeTab === "unified" 
                      ? "bg-[#5A5A40] text-white font-semibold shadow-sm" 
                      : "text-[#5A5A40] hover:bg-[#F0EFE6]"
                  }`}
                >
                  <Combine className="w-3.5 h-3.5" />
                  <span>Flux Synoptique Combiné</span>
                </button>
                <button
                  id="tab-view-sidebyside"
                  onClick={() => setActiveTab("sideBySide")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all text-stone-700 cursor-pointer ${
                    activeTab === "sideBySide" 
                      ? "bg-[#5A5A40] text-white font-semibold shadow-sm" 
                      : "text-[#5A5A40] hover:bg-[#F0EFE6]"
                  }`}
                >
                  <Split className="w-3.5 h-3.5" />
                  <span>Alignement des Deux Témoins</span>
                </button>
              </div>
            </div>

            {/* Quick Stats overview */}
            <div className="bg-stone-50/60 border-b border-[#F0EFE6] px-5 py-2.5 flex flex-wrap gap-4 text-[10px] text-[#2C2C2C] font-mono">
              <span className="text-[#4A634A] bg-[#E8F0E8] border border-[#B5D1B5] px-2.5 py-0.5 rounded-sm font-semibold">
                {stats.insertions} Additions
              </span>
              <span className="text-[#C48484] bg-[#FFEAEA] border border-[#FFC1C1] px-2.5 py-0.5 rounded-sm font-semibold">
                {stats.deletions} Omissions
              </span>
              <span className="text-[#8C7055] bg-[#F5EFEB] border border-[#D8CFC4] px-2.5 py-0.5 rounded-sm font-semibold">
                {stats.substitutions} Substitutions
              </span>
              <span className="text-[#5A5A40] border border-[#E2E0D4] px-2 py-0.5 rounded-sm ml-auto bg-white font-semibold">
                {stats.totalVariants} Divergences Détectées
              </span>
            </div>

            {/* Render Tab Contents */}
            <div className="p-6 md:p-8 space-y-6">
              
              {/* No differences message */}
              {stats.totalVariants === 0 ? (
                <div id="no-diff-banner" className="py-12 text-center text-stone-500 max-w-md mx-auto space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto stroke-1" />
                  <p className="font-serif text-sm">
                    Aucune divergence formelle décelée entre les témoins spécifiés.
                  </p>
                  <p className="text-xs text-stone-400 leading-relaxed font-sans">
                    Les deux textes sont absolument identiques. Modifiez-les ou testez l'un des cas d'études ci-dessus pour lancer le collationneur de variantes.
                  </p>
                </div>
              ) : (
                <>
                  <div className="text-xs text-stone-400 leading-relaxed max-w-2xl font-mono">
                    💡 <span className="font-semibold text-stone-500">Astuce de chercheur :</span> Les blocs surlignés représentent les écarts. <span className="font-semibold text-[#8C7A5B]">Cliquez sur un terme surligné</span> pour convoquer la critique philologique assistée par IA de Gemini.
                  </div>

                  {activeTab === "unified" ? (
                    /* TAB 1: UNIFIED FLUX COMBINE */
                    <div id="view-unified-container" className="prose prose-stone max-w-none text-[#2C2C2C] leading-loose text-base font-serif bg-stone-50/10 p-5 rounded-sm border border-[#E2E0D4] select-text">
                      <div className="flex flex-wrap items-center">
                        {visualBlocks.map((block) => {
                          if (block.type === "equal") {
                            return <span key={block.key} className="whitespace-pre-wrap">{block.text1}</span>;
                          }

                          if (block.type === "delete") {
                            return (
                              <span
                                key={block.key}
                                onClick={() => handleBlockClick(block)}
                                className="inline bg-[#FFEAEA] text-[#C48484] border-b-2 border-[#FFC1C1] rounded px-1.5 py-0.5 mx-0.5 cursor-pointer hover:bg-[#FFE0E0] hover:border-red-400 select-all transition-all font-serif italic mx-1"
                                title="Omission détectée dans le Témoin 2. Cliquez pour analyser."
                              >
                                {block.text1}
                                <span className="text-[9px] font-mono select-none text-[#C48484]/80 align-super ml-0.5">[-]</span>
                              </span>
                            );
                          }

                          if (block.type === "insert") {
                            return (
                              <span
                                key={block.key}
                                onClick={() => handleBlockClick(block)}
                                className="inline bg-[#E8F0E8] text-[#4A634A] border-b-2 border-[#B5D1B5] rounded px-1.5 py-0.5 mx-0.5 cursor-pointer hover:bg-[#DFEDDF] hover:border-emerald-500 select-all transition-all font-serif mx-1"
                                title="Addition détectée dans le Témoin 2. Cliquez pour analyser."
                              >
                                {block.text2}
                                <span className="text-[9px] font-mono select-none text-[#4A634A]/80 align-super ml-0.5">[+]</span>
                              </span>
                            );
                          }

                          /* Connected substitution block */
                          return (
                            <span 
                              key={block.key}
                              onClick={() => handleBlockClick(block)}
                              className="inline-flex items-center gap-1.5 bg-[#F5EFEB] hover:bg-[#EEE4DB] border-b-2 border-[#D8CFC4] px-2 py-0.5 rounded cursor-pointer transition-all duration-150 align-middle my-0.5 mx-1 font-serif select-none"
                              title="Variation philologique détectée. Cliquez pour analyser la cause."
                            >
                              <span className="line-through text-[#C48484] text-sm">{block.text1}</span>
                              <span className="text-[#8C8A76] text-[10px] font-mono select-none">→</span>
                              <span className="text-[#4A634A] text-base font-semibold">{block.text2}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* TAB 2: SIDE BY SIDE ALIGNMENT */
                    <div id="view-sidebyside-container" className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      
                      {/* Left align: Witness 1 */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 pb-1 border-b border-[#E2E0D4]">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FFEAEA] border border-[#FFC1C1]" />
                          <span className="text-xs font-mono font-bold uppercase text-[#8C8A76]">{label1}</span>
                        </div>
                        <div className="text-[#2C2C2C] leading-relaxed text-base font-serif bg-stone-50/20 p-4 rounded-sm border border-[#E2E0D4] min-h-36 whitespace-pre-wrap">
                          {visualBlocks.map((block, index) => {
                            if (block.type === "equal") {
                              return <span key={`s1-${index}`}>{block.text1}</span>;
                            }
                            if (block.type === "delete" || block.type === "substitution") {
                              return (
                                <span
                                  key={`s1-${index}`}
                                  onClick={() => handleBlockClick(block)}
                                  className="inline bg-[#FFEAEA] text-[#C48484] border-b-2 border-[#FFC1C1] rounded px-1 py-0.5 cursor-pointer hover:bg-[#FFE0E0] select-all transition-all font-serif italic"
                                  title="Terme modifié ou omis. Cliquez pour analyser."
                                >
                                  {block.text1}
                                </span>
                              );
                            }
                            // Silent placeholder for alignments
                            return null;
                          })}
                        </div>
                      </div>

                      {/* Right align: Witness 2 */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 pb-1 border-b border-[#E2E0D4]">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#E8F0E8] border border-[#B5D1B5]" />
                          <span className="text-xs font-mono font-bold uppercase text-[#8C8A76]">{label2}</span>
                        </div>
                        <div className="text-[#2C2C2C] leading-relaxed text-base font-serif bg-stone-50/20 p-4 rounded-sm border border-[#E2E0D4] min-h-36 whitespace-pre-wrap">
                          {visualBlocks.map((block, index) => {
                            if (block.type === "equal") {
                              return <span key={`s2-${index}`}>{block.text2}</span>;
                            }
                            if (block.type === "insert" || block.type === "substitution") {
                              return (
                                <span
                                  key={`s2-${index}`}
                                  onClick={() => handleBlockClick(block)}
                                  className="inline bg-[#E8F0E8] text-[#4A634A] border-b-2 border-[#B5D1B5] rounded px-1 py-0.5 cursor-pointer hover:bg-[#DFEDDF] select-all transition-all font-serif font-medium"
                                  title="Terme inséré ou modernisé. Cliquez pour analyser."
                                >
                                  {block.text2}
                                </span>
                              );
                            }
                            // Silent placeholder for alignments
                            return null;
                          })}
                        </div>
                      </div>

                    </div>
                  )}
                </>
              )}

            </div>
          </section>
        )}

        {/* Saved Annotations Journal of Research */}
        <section id="annotations-journal" className="bg-[#FBFBFA] border border-[#E2E0D4] rounded-sm p-6 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-[#E2E0D4] gap-4">
            <div className="flex items-center gap-3">
              <Bookmark className="w-5 h-5 text-[#5A5A40]" />
              <div>
                <h3 className="font-serif text-lg font-bold text-stone-900">
                  Journal des Variations Annotées
                </h3>
                <p className="text-xs text-[#8C8A76] font-sans">
                  Consultez, amendez et exportez l'historique des assertions validées.
                </p>
              </div>
            </div>

            {/* Export Actions if saved annotations exist */}
            {savedAnnotations.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  id="btn-export-csv"
                  onClick={handleExportCSV}
                  className="px-3 py-1.5 rounded-sm border border-[#E2E0D4] hover:bg-white text-xs font-mono font-medium text-[#5A5A40] flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Télécharger l'apparat critique complet en CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  id="btn-export-json"
                  onClick={handleExportJSON}
                  className="px-3 py-1.5 rounded-sm border border-[#E2E0D4] hover:bg-white text-xs font-mono font-medium text-[#5A5A40] flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Exporter les annotations au format brut JSON"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>JSON Metadata</span>
                </button>
                <button
                  id="btn-clear-annotations"
                  onClick={handleClearAllAnnotations}
                  className="p-1 px-2 py-1.5 hover:bg-[#FFEAEA] border border-transparent hover:border-[#FFC1C1] hover:text-[#C48484] rounded-sm text-[#8C8A76] text-xs font-mono transition-all flex items-center gap-1 cursor-pointer"
                  title="Effacer tout l'historique d'annotation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Effacer</span>
                </button>
              </div>
            )}
          </div>

          {savedAnnotations.length === 0 ? (
            <div className="py-10 text-center text-stone-400 space-y-2 border border-dashed border-[#E2E0D4] bg-[#FAF9F5]/40 rounded-sm">
              <History className="w-8 h-8 text-[#A3A18F] mx-auto stroke-1" />
              <p className="font-serif text-xs italic text-[#8C8A76]">
                Aucune annotation validée dans l'apparat critique local.
              </p>
              <p className="text-[10px] text-[#A3A18F] max-w-md mx-auto">
                Cliquez sur n'importe quel divergence surlignée ci-dessus, affichez le résultat de l'IA, ajoutez eventuellement vos notes et cliquez sur "Enregistrer de l'assertion philologique".
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#E2E0D4] rounded-sm bg-white">
              <table className="w-full text-left text-xs border-collapse font-sans">
                <thead>
                  <tr className="bg-[#F4F3ED] text-[#5A5A40] uppercase tracking-wide font-mono text-[10px] border-b border-[#E2E0D4]">
                    <th className="p-3.5 font-bold">Lexèmes (Tém. 1 → Tém. 2)</th>
                    <th className="p-3.5 font-bold">Catégorisation IA</th>
                    <th className="p-3.5 font-bold">Diag. Philologique</th>
                    <th className="p-3.5 font-bold">Confiance</th>
                    <th className="p-3.5 font-bold">Notes de Recherche</th>
                    <th className="p-3.5 font-bold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E0D4] text-stone-700">
                  {savedAnnotations.map((anno) => (
                    <tr key={anno.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="p-3.5 font-serif font-semibold text-stone-900">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="line-through text-[#C48484] opacity-80">{anno.segment1 || "ø"}</span>
                          <span className="text-[#8C8A76] font-mono text-[9px]">→</span>
                          <span className="text-[#4A634A]">{anno.segment2 || "ø"}</span>
                        </div>
                        <div className="text-[9px] text-[#8C8A76] font-serif leading-relaxed line-clamp-1 mt-1 font-normal italic">
                          {anno.contextBefore} [{anno.segment1 || "?"}] {anno.contextAfter}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className={`inline-block px-2.5 py-1 text-[9px] font-mono rounded-full font-semibold border ${
                          anno.classification === "Erreur d'OCR" 
                            ? "bg-[#FFEAEA] text-amber-900 border-[#FFC1C1]"
                            : anno.classification === "Modernisation"
                            ? "bg-indigo-50 text-indigo-900 border-indigo-200"
                            : anno.classification === "Silence éditorial"
                            ? "bg-stone-100 text-stone-800 border-stone-200"
                            : "bg-teal-50 text-teal-900 border-teal-200"
                        }`}>
                          {anno.classification}
                        </span>
                      </td>
                      <td className="p-3.5 text-stone-600 font-serif leading-relaxed italic max-w-xs transition-all">
                        <p>« {anno.explanation} »</p>
                        {anno.historicalContext && anno.historicalContext.trim() !== "" && (
                          <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/60 rounded px-2.5 py-1.5 mt-1.5 font-serif italic max-w-xs leading-normal shadow-xs">
                            <span className="font-sans font-bold text-[8px] uppercase tracking-wider block text-amber-900 mb-0.5">Clef Historique & Littéraire :</span>
                            {anno.historicalContext}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-stone-600">
                        <div className="flex items-center gap-1">
                          <div className="w-12 bg-stone-100 h-1.5 rounded-full overflow-hidden inline-block align-middle">
                            <div className="bg-[#5A5A40] h-full" style={{ width: `${anno.confidence}%` }} />
                          </div>
                          <span>{anno.confidence}%</span>
                        </div>
                      </td>
                      <td className="p-3.5 prose text-stone-600 font-sans max-w-xs truncate" title={anno.userNotes}>
                        {anno.userNotes ? anno.userNotes : <span className="text-stone-400 italic">Sans note rattachée</span>}
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => handleDeleteAnnotation(anno.id)}
                          className="p-1 px-2 text-[#8C8A76] hover:text-[#C48484] hover:bg-[#FFEAEA] rounded transition-all cursor-pointer inline-flex items-center justify-center align-middle"
                          title="Supprimer l'annotation du journal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>

      {/* Dynamic Slide-in Scholarly Annotation Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && selectedDivergence && (
          <>
            {/* Backdrop element */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-stone-950 z-40 cursor-pointer"
            />

            {/* Sidebar content */}
            <motion.aside
              id="critical-analysis-sidebar"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full sm:w-[480px] bg-white border-l border-[#E2E0D4] shadow-2xl z-50 overflow-y-auto flex flex-col"
            >
              
              {/* Sidebar Header */}
              <div className="bg-[#FBFBFA] border-b border-[#F0EFE6] p-6 flex items-center justify-[#E2E0D4] justify-between sticky top-0 z-10">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#5A5A40]" />
                    <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-[#5A5A40]">
                      Analyse Philologue
                    </h2>
                  </div>
                  <p className="text-xs italic text-[#8C8A76]">
                    Moteur Heuristique Actif
                  </p>
                </div>
                <button
                  id="btn-close-sidebar"
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1.5 hover:bg-stone-100 rounded text-[#8C8A76] hover:text-stone-800 transition-all cursor-pointer"
                  aria-label="Fermer le panneau d'analyse"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Sidebar Body */}
              <div className="p-6 flex-1 space-y-6">
                
                {/* Visual Comparative Frame */}
                <div className="space-y-3.5 p-4 rounded-sm bg-[#F9F8F3] border border-[#E2E0D4]">
                  <span className="text-[10px] uppercase font-sans font-bold text-[#A3A18F] tracking-wide block">
                    Élément Sélectionné
                  </span>
                  
                  <div className="space-y-3">
                    {/* Witness 1 segment view */}
                    <div className="text-xs">
                      <span className="font-mono text-[9px] text-[#C48484] bg-[#FFEAEA] px-1.5 py-0.5 rounded-sm mr-2 uppercase tracking-wide border border-[#FFC1C1]">
                        Source 1 (Tém. 1)
                      </span>
                      <p className="font-serif mt-1 text-sm text-stone-800 leading-relaxed pl-1">
                        {selectedDivergence.contextBefore}
                        <span className="font-bold underline text-rose-950 bg-[#FFEAEA] p-0.5 px-1 rounded-sm">
                          {selectedDivergence.segment1 || "ø (Omission)"}
                        </span>
                        {selectedDivergence.contextAfter}
                      </p>
                    </div>

                    {/* Divider dotted line */}
                    <div className="border-t border-dashed border-[#D4D1C1] my-2" />

                    {/* Witness 2 segment view */}
                    <div className="text-xs">
                      <span className="font-mono text-[9px] text-[#4A634A] bg-[#E8F0E8] px-1.5 py-0.5 rounded-sm mr-2 uppercase tracking-wide border border-[#B5D1B5]">
                        Source 2 (Tém. 2)
                      </span>
                      <p className="font-serif mt-1 text-sm text-[#2C2C2C] leading-relaxed pl-1">
                        {selectedDivergence.contextBefore}
                        <span className="font-bold underline text-emerald-950 bg-[#E8F0E8] p-0.5 px-1 rounded-sm">
                          {selectedDivergence.segment2 || "ø (Omission)"}
                        </span>
                        {selectedDivergence.contextAfter}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Analysis Outcomes display wrapper */}
                <div className="space-y-6">
                  {isAnalyzing ? (
                    /* SKELETON SCREEN FOR AI LOADING STATE */
                    <div className="space-y-4 py-8 text-center animate-pulse">
                      <Loader2 className="w-8 h-8 text-[#5A5A40] animate-spin mx-auto stroke-1" />
                      <div className="space-y-1">
                        <p className="font-serif text-sm font-semibold tracking-wide text-stone-700">
                          Examen philologique en cours...
                        </p>
                        <p className="text-[10px] text-stone-500 font-sans px-6 leading-relaxed">
                          L'IA examine l'appareil critique d'après les gloses préconisées et détermine l'origine heuristique de l'écart.
                        </p>
                      </div>
                      <div className="space-y-2 px-10 pt-4">
                        <div className="h-4 bg-stone-100 rounded w-2/3 mx-auto" />
                        <div className="h-3 bg-stone-100 rounded w-5/6 mx-auto" />
                        <div className="h-3 bg-stone-100 rounded w-1/2 mx-auto" />
                      </div>
                    </div>
                  ) : analysisResult ? (
                    analysisResult.error ? (
                      /* ERROR STATE DISPLAY */
                      <div className="p-4 bg-rose-50 border border-[#FFC1C1] rounded-sm text-rose-800 text-xs text-center space-y-2 font-mono">
                        <Info className="w-5 h-5 text-[#C48484] mx-auto" />
                        <p className="font-semibold">L'analyse a échoué</p>
                        <p className="text-[10px] leading-relaxed text-rose-600">
                          {analysisResult.error}
                        </p>
                        <p className="text-[10px] text-stone-500 pt-1 leading-relaxed">
                          Veuillez vérifier que les clés API Gemini sont correctement configurées sous le menu Secrets de Google AI Studio.
                        </p>
                      </div>
                    ) : (
                      /* SUCCESSFUL AI OUTPUT */
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-5"
                      >
                        {analysisResult.offlineFallback && (
                          <div className="p-3 bg-amber-50/80 border border-amber-200/60 rounded text-amber-900 text-[10.5px] space-y-1 font-sans leading-normal">
                            <p className="font-bold flex items-center gap-1 text-amber-900">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              L'IA a atteint son quota — Moteur de secours actif
                            </p>
                            <p className="text-amber-800 leading-normal font-serif italic text-[11px]">
                              Le quota de requêtes de l'API est temporairement saturé. Un algorithme critique local a pris le relais pour vous fournir les classifications et explications détaillées de secours.
                            </p>
                          </div>
                        )}

                        <div className="space-y-2 border-b border-[#F0EFE6] pb-4">
                          <span className="text-[10px] uppercase font-sans font-bold text-[#A3A18F] tracking-wide block">
                            Classification
                          </span>
                          
                          <div className="flex items-center justify-between gap-3 pt-1">
                            {/* Color-Coded Category Label */}
                            <div className={`px-3 py-1.5 rounded-full font-sans text-xs bg-[#F4F3ED] text-[#5A5A40] border border-[#D4D1C1] font-semibold`}>
                              {analysisResult.classification}
                            </div>

                            {/* Confidence indicators gauge */}
                            <div className="flex-1 max-w-[160px] space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-sans font-bold text-[#A3A18F]">
                                <span>CONFIANCE</span>
                                <span className="font-sans font-bold text-[#5A5A40]">
                                  {analysisResult.confidence}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-[#F0EFE6] rounded-full overflow-hidden">
                                <div className="h-full bg-[#5A5A40]" style={{ width: `${analysisResult.confidence}%` }}></div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Scholarly Brief Sentence */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] uppercase font-sans font-bold text-[#A3A18F] tracking-wide block">
                            Explication
                          </span>
                          <blockquote className="text-sm leading-relaxed italic text-[#4A4A4A] p-4 border-l-2 border-[#5A5A40] bg-[#FBFBFA] rounded-r">
                            « {analysisResult.explanation || "Réduction de la forme archaïque pour correspondre à l'usage de l'édition critique."} »
                          </blockquote>
                        </div>

                        {/* Historical context / Censorship Highlight Box */}
                        {analysisResult.historicalContext && analysisResult.historicalContext.trim() !== "" && (
                          <motion.div 
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="p-4 bg-amber-50 border border-amber-200 rounded-sm space-y-1.5 relative overflow-hidden shadow-xs"
                          >
                            <div className="flex items-center gap-1.5 text-amber-955 font-sans font-bold text-[10px] uppercase tracking-wider">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                              <span>Arrière-Plan Historique, Biographique & Politique</span>
                            </div>
                            <p className="text-xs text-[#4A2E12] font-serif leading-relaxed italic">
                              « {analysisResult.historicalContext} »
                            </p>
                          </motion.div>
                        )}

                        {/* Scholar Annotations Form */}
                        <div className="space-y-3.5 pt-2 border-t border-[#F0EFE6]">
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase font-sans font-bold text-[#A3A18F] tracking-wide block">
                              Notes du chercheur (Optionnel)
                            </label>
                            <p className="text-[9px] text-[#8C8A76] leading-normal">
                              Enrichissez la sentence d'IA par vos propres constatations paléographiques ou herméneutiques.
                            </p>
                          </div>
                          
                          <textarea
                            value={customNotes}
                            onChange={(e) => setCustomNotes(e.target.value)}
                            placeholder="Saisissez vos annotations personnelles sur cette variante..."
                            className="w-full h-20 text-xs font-sans leading-relaxed text-[#2C2C2C] p-2.5 rounded-sm border border-[#E2E0D4] focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] transition-all resize-none outline-none"
                          />
                          
                          {/* Save Trigger Button */}
                          <button
                            id="btn-save-annotation"
                            onClick={handleSaveAnnotation}
                            className={`w-full py-3 rounded-full text-xs font-semibold uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                              saveSuccess 
                                ? "bg-emerald-600 text-white" 
                                : "bg-[#5A5A40] hover:bg-[#484833] text-white active:scale-[0.99]"
                            }`}
                          >
                            {saveSuccess ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Annotation Validée & Archivée</span>
                              </>
                            ) : (
                              <>
                                <Bookmark className="w-3.5 h-3.5" />
                                <span>Enregistrer de l'assertion philologique</span>
                              </>
                            )}
                          </button>
                        </div>
                      </motion.div>
                    )
                  ) : (
                    /* EMPTY CONTEXT INSIDE SIDEBAR */
                    <div className="text-center py-10 text-stone-400 italic font-serif text-xs">
                      Aucune divergence analysée pour l'instant.
                    </div>
                  )}
                </div>

              </div>
              
              {/* Sidebar Footer badge */}
              <div className="p-6 border-t border-[#F0EFE6] bg-[#FBFBFA]">
                <button 
                  onClick={handleSaveAnnotation}
                  disabled={!analysisResult}
                  className="w-full py-2 border border-[#5A5A40] text-[#5A5A40] rounded text-[10px] uppercase font-sans font-bold tracking-widest hover:bg-[#F0EFE6] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Valider assertions critiques
                </button>
              </div>

            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Dynamic Fullscreen Scholar Sampling Portal */}
      <AnimatePresence>
        {selectedExampleForSampling && (
          <>
            {/* Full Screen Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-stone-900/90 backdrop-blur-md z-50 cursor-pointer"
              onClick={() => {
                setSelectedExampleForSampling(null);
                setSamplingSelection(null);
              }}
            />

            {/* Center Panel Container */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed inset-4 md:inset-10 bg-[#FCFAF5] border border-[#5A5A40] shadow-2xl z-50 rounded-sm flex flex-col overflow-hidden max-w-5xl mx-auto"
            >
              {/* Modal Header */}
              <div className="bg-[#5A5A40] text-stone-100 p-5 flex items-center justify-between border-b border-[#484833]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-stone-300" />
                    <h2 className="font-serif text-lg font-bold tracking-tight">
                      Sélecteur de Passage Philologique
                    </h2>
                  </div>
                  <p className="text-xs text-stone-200 font-sans">
                    {selectedExampleForSampling.author} — {selectedExampleForSampling.name} ({selectedExampleForSampling.era})
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedExampleForSampling(null);
                    setSamplingSelection(null);
                  }}
                  className="p-1.5 hover:bg-white/10 text-stone-300 hover:text-white rounded transition-all cursor-pointer"
                  title="Fermer sans charger"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Split View */}
              <div className="flex-1 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-stone-200 overflow-hidden">
                
                {/* Left Column: Reader Area where user highlights with standard cursor blue bar */}
                <div className="flex-1 flex flex-col p-6 space-y-4 overflow-y-auto">
                  
                  {/* Instruction Card */}
                  <div className="p-4 bg-white border border-[#E2E0D4] rounded-sm space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-sans font-bold text-[#5A5A40] uppercase">
                      <Info className="w-3.5 h-3.5" />
                      <span>Comment procéder à la sélection ?</span>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed font-sans">
                      Surlignez simplement à la souris (<span className="font-medium underline text-[#5A5A40]">sélection bleue standard</span>) n'importe quel vers, membre de phrase ou strophe dans la boîte ci-dessous. Notre moteur d'alignement philologique extraira dynamiquement le passage exact de l'autre édition.
                    </p>
                  </div>

                  {/* Selector for which edition to highlight */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
                    <span className="text-[10px] font-sans font-bold text-stone-500 uppercase">
                      Édition à lire et surligner :
                    </span>
                    <div className="flex gap-2">
                      <button
                         type="button"
                         onClick={() => {
                           setSamplingTab("source1");
                           setSamplingSelection(null);
                         }}
                         className={`px-3 py-1.5 text-xs rounded transition-all font-sans cursor-pointer border ${
                           samplingTab === "source1"
                             ? "bg-[#5A5A40] text-white border-[#5A5A40] font-semibold"
                             : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
                         }`}
                      >
                        {selectedExampleForSampling.source1Label}
                      </button>
                      <button
                         type="button"
                         onClick={() => {
                           setSamplingTab("source2");
                           setSamplingSelection(null);
                         }}
                         className={`px-3 py-1.5 text-xs rounded transition-all font-sans cursor-pointer border ${
                           samplingTab === "source2"
                             ? "bg-[#5A5A40] text-white border-[#5A5A40] font-semibold"
                             : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
                         }`}
                      >
                        {selectedExampleForSampling.source2Label}
                      </button>
                    </div>
                  </div>

                  {/* Main Interactive Manuscript Reader */}
                  <div className="relative flex-1 bg-white border border-[#E2E0D4] rounded-sm p-6 overflow-y-auto shadow-inner">
                    <div className="absolute top-2 right-2 text-[9px] font-mono text-stone-400 select-none">
                      Zone de surlignage active (barre bleue)
                    </div>
                    <div 
                      onMouseUp={() => handleReaderMouseUp(samplingTab === "source1")}
                      className="font-serif text-lg md:text-xl text-stone-800 leading-relaxed whitespace-pre-wrap select-text selection:bg-blue-100 selection:text-blue-900 focus:outline-none p-2 rounded-xs"
                      aria-label="Manuscrit de collation"
                    >
                      {samplingTab === "source1" ? selectedExampleForSampling.text1 : selectedExampleForSampling.text2}
                    </div>
                  </div>

                  {/* Shortcut Full-Document Trigger */}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-stone-500 font-sans italic">
                      Ou comparez l'intégralité du texte si vous préférez.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleConfirmSamplingInput(true)}
                      className="px-3.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-sans uppercase font-medium rounded transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <span>Comparer l'œuvre entière</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Right Column: Dynamic Realtime Alignment Result & Actions Preview */}
                <div className="w-full md:w-[325px] bg-stone-50 p-6 flex flex-col justify-between overflow-y-auto">
                  
                  <div className="space-y-6">
                    <span className="text-[10px] font-sans font-bold text-stone-500 uppercase tracking-wider block">
                      Variante Détectée en Temps Réel
                    </span>

                    {/* Dynamic outcome container depending on whether selection exists */}
                    {samplingSelection ? (
                      <div className="space-y-4">
                        
                        {/* Highlighted Extract A view */}
                        <div className="p-3 bg-white border border-stone-200 rounded text-xs space-y-1.5 shadow-sm">
                          <span className="text-[8px] font-mono font-bold text-[#C48484] bg-[#FFEAEA] px-1.5 py-0.5 rounded uppercase block border border-[#FFC1C1] w-max">
                            Extrait choisi ({samplingTab === "source1" ? "A" : "B"})
                          </span>
                          <p className="font-serif italic text-stone-800 leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap border-l-2 border-[#C48484] pl-2">
                            {samplingTab === "source1" ? samplingSelection.text1Selected : samplingSelection.text2Aligned}
                          </p>
                        </div>

                        {/* Computed Matching Extract B view */}
                        <div className="p-3 bg-white border border-stone-200 rounded text-xs space-y-1.5 shadow-sm">
                          <span className="text-[8px] font-mono font-bold text-[#4A634A] bg-[#E8F0E8] px-1.5 py-0.5 rounded uppercase block border border-[#B5D1B5] w-max">
                            Passage aligné automatiquement ({samplingTab === "source1" ? "B" : "A"})
                          </span>
                          <p className="font-serif italic text-stone-800 leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap border-l-2 border-[#4A634A] pl-2">
                            {(samplingTab === "source1" ? samplingSelection.text2Aligned : samplingSelection.text1Selected) || (
                              <span className="text-stone-400 italic font-sans">(Omission ou passage absent)</span>
                            )}
                          </p>
                        </div>

                      </div>
                    ) : (
                      /* Empty state waiting for dragging */
                      <div className="border border-dashed border-stone-300 rounded p-6 text-center text-stone-400 space-y-3">
                        <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mx-auto text-stone-300">
                          <BookOpen className="w-6 h-6" />
                        </div>
                        <p className="font-serif italic text-xs leading-relaxed text-stone-500">
                          « Glissez votre curseur sur le texte de gauche pour déceler l'alignement critique. »
                        </p>
                        <p className="text-[9px] font-sans text-stone-400">
                          L'ombrage bleu définit la zone de travail.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Confirmation trigger box */}
                  <div className="space-y-3 pt-4 border-t border-stone-200">
                    <button
                      type="button"
                      onClick={() => handleConfirmSamplingInput(false)}
                      disabled={!samplingSelection}
                      className="w-full py-3 bg-[#5A5A40] hover:bg-[#484833] disabled:bg-stone-300 disabled:cursor-not-allowed text-stone-100 disabled:text-stone-500 text-xs font-sans uppercase font-bold tracking-widest rounded transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Charger ce fragment</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedExampleForSampling(null);
                        setSamplingSelection(null);
                      }}
                      className="w-full py-2 bg-clear hover:bg-stone-200 text-stone-600 rounded text-[10px] uppercase font-sans font-semibold tracking-wider transition-all"
                    >
                      Annuler
                    </button>
                  </div>

                </div>

              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modern Scholarly Footer */}
      <footer className="border-t border-[#E2E0D4] bg-[#5A5A40] py-8 text-center text-xs text-[#FAF9F5] font-mono space-y-1.5 mt-auto">
        <p className="font-serif italic text-[#F9F8F3] text-sm">
          « Habent sua fata libelli » — Les livres ont leur propre destin.
        </p>
        <p className="text-[#D4D1C1]">
          Litera-Diff © {new Date().getFullYear()} — Conçu pour les Chercheurs en Philologie et Humanités Numériques.
        </p>
        <p className="text-[9px] text-[#A3A18F]">
          Intégré avec Gemini 3.5-flash & diff-match-patch algorithmique • 2026 Digital Humanities Lab.
        </p>
      </footer>
    </div>
  );
}
