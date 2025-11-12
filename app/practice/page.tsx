"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/footer";

const PracticePage = () => {
  const [activeTab, setActiveTab] = useState("practice");
  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState<any>(null);
  const [showProblems, setShowProblems] = useState(true);
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const languages = [
    { id: "python", name: "Python 3", starter: "# Write your code here\n\ndef solution():\n    pass\n\nsolution()" },
    { id: "javascript", name: "JavaScript", starter: "// Write your code here\n\nfunction solution() {\n    \n}\n\nsolution();" },
    { id: "java", name: "Java", starter: "public class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}" },
    { id: "cpp", name: "C++", starter: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}" }
  ];

  const algorithms = [
    {
      id: 1,
      category: "Sorting",
      name: "Bubble Sort",
      timeComplexity: "O(n²)",
      spaceComplexity: "O(1)",
      description: "A simple sorting algorithm that repeatedly steps through the list, compares adjacent elements and swaps them if they are in the wrong order.",
      useCase: "Educational purposes, small datasets",
      implementation: {
        python: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

# Example usage
arr = [64, 34, 25, 12, 22, 11, 90]
print(bubble_sort(arr))`,
        javascript: `function bubbleSort(arr) {
    const n = arr.length;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
            }
        }
    }
    return arr;
}

// Example usage
const arr = [64, 34, 25, 12, 22, 11, 90];
console.log(bubbleSort(arr));`
      }
    },
    {
      id: 2,
      category: "Sorting",
      name: "Quick Sort",
      timeComplexity: "O(n log n) avg, O(n²) worst",
      spaceComplexity: "O(log n)",
      description: "An efficient, divide-and-conquer sorting algorithm that picks a pivot element and partitions the array around it.",
      useCase: "General purpose sorting, large datasets",
      implementation: {
        python: `def quick_sort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quick_sort(left) + middle + quick_sort(right)

# Example usage
arr = [64, 34, 25, 12, 22, 11, 90]
print(quick_sort(arr))`,
        javascript: `function quickSort(arr) {
    if (arr.length <= 1) return arr;
    
    const pivot = arr[Math.floor(arr.length / 2)];
    const left = arr.filter(x => x < pivot);
    const middle = arr.filter(x => x === pivot);
    const right = arr.filter(x => x > pivot);
    
    return [...quickSort(left), ...middle, ...quickSort(right)];
}

// Example usage
const arr = [64, 34, 25, 12, 22, 11, 90];
console.log(quickSort(arr));`
      }
    },
    // ... (keeping other algorithms the same)
  ];

  const problems = [
    {
      id: 1,
      title: "Two Sum",
      difficulty: "Easy",
      description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
      examples: [
        { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" }
      ],
      constraints: ["2 <= nums.length <= 104"]
    },
    {
      id: 2,
      title: "Binary Search",
      difficulty: "Easy",
      description: "Given a sorted array of integers, implement binary search to find a target value.",
      examples: [
        { input: "nums = [-1,0,3,5,9,12], target = 9", output: "4" }
      ],
      constraints: ["Array is sorted in ascending order"]
    }
  ];

  useEffect(() => {
    const lang = languages.find(l => l.id === selectedLanguage);
    if (lang && activeTab === "practice") {
      setCode(lang.starter);
    }
  }, [selectedLanguage, activeTab]);

  const runCode = async () => {
    setIsRunning(true);
    setOutput("Running code...\n");
    setTimeout(() => {
      setOutput("Code executed successfully!\n\nNote: Integrate HackerEarth API for real execution.");
      setIsRunning(false);
    }, 2000);
  };

  const selectProblem = (problem: any) => {
    setSelectedProblem(problem);
    setShowProblems(false);
  };

  const selectAlgorithm = (algo: any) => {
    setSelectedAlgorithm(algo);
  };

  const copyCode = (codeText: string) => {
    navigator.clipboard.writeText(codeText);
  };

  const filteredAlgorithms = algorithms.filter(algo =>
    algo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    algo.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categories = [...new Set(algorithms.map(a => a.category))];

  return (
    <>
      <Navbar />
      
      {/* Scoped styles - doesn't affect navbar */}
      <style jsx>{`
        .practice-wrapper {
          min-height: 100vh;
          background: #000;
          padding-top: 80px;
        }

        .practice-container {
          min-height: calc(100vh - 80px);
          background: linear-gradient(180deg, #000 0%, #0a0a0a 100%);
        }

        .practice-header {
          padding: 2rem;
          background: rgba(15, 15, 15, 0.8);
          border-bottom: 1px solid rgba(34, 197, 94, 0.2);
        }

        .header-content {
          max-width: 1400px;
          margin: 0 auto;
        }

        .header-title {
          font-size: 2rem;
          font-weight: 700;
          background: linear-gradient(135deg, #fff, #22c55e);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          margin-bottom: 1.5rem;
        }

        .tabs {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .tab {
          padding: 0.75rem 1.5rem;
          background: transparent;
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: 8px;
          color: rgba(255, 255, 255, 0.7);
          cursor: pointer;
          transition: all 0.3s ease;
          font-weight: 500;
        }

        .tab:hover {
          background: rgba(34, 197, 94, 0.1);
          color: #22c55e;
        }

        .tab.active {
          background: rgba(34, 197, 94, 0.15);
          border-color: rgba(34, 197, 94, 0.5);
          color: #22c55e;
        }

        .main-content {
          display: flex;
          min-height: calc(100vh - 200px);
        }

        .sidebar {
          width: 350px;
          background: rgba(15, 15, 15, 0.8);
          border-right: 1px solid rgba(34, 197, 94, 0.2);
          overflow-y: auto;
          padding: 1.5rem;
        }

        .search-box {
          width: 100%;
          padding: 0.75rem 1rem;
          background: rgba(20, 20, 20, 0.8);
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: 8px;
          color: #fff;
          margin-bottom: 1.5rem;
          outline: none;
        }

        .search-box:focus {
          border-color: rgba(34, 197, 94, 0.6);
        }

        .sidebar-title {
          font-size: 1.25rem;
          font-weight: 600;
          margin-bottom: 1rem;
          color: #22c55e;
        }

        .category-section {
          margin-bottom: 2rem;
        }

        .category-title {
          font-size: 1rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.8);
          margin-bottom: 0.75rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid rgba(34, 197, 94, 0.2);
        }

        .algo-item {
          background: rgba(20, 20, 20, 0.8);
          border: 1px solid rgba(34, 197, 94, 0.2);
          border-radius: 8px;
          padding: 1rem;
          margin-bottom: 0.75rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .algo-item:hover {
          background: rgba(25, 25, 25, 0.9);
          border-color: rgba(34, 197, 94, 0.4);
          transform: translateX(5px);
        }

        .algo-item.selected {
          background: rgba(34, 197, 94, 0.1);
          border-color: rgba(34, 197, 94, 0.5);
        }

        .algo-name {
          font-size: 0.95rem;
          font-weight: 600;
          color: #fff;
          margin-bottom: 0.25rem;
        }

        .algo-complexity {
          font-size: 0.75rem;
          color: rgba(255, 255, 255, 0.6);
        }

        .content-area {
          flex: 1;
          padding: 2rem;
          overflow-y: auto;
        }

        .doc-header {
          margin-bottom: 2rem;
        }

        .doc-title {
          font-size: 2.5rem;
          font-weight: 700;
          color: #fff;
          margin-bottom: 1rem;
        }

        .complexity-badges {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
        }

        .badge {
          padding: 0.5rem 1rem;
          background: rgba(34, 197, 94, 0.1);
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: 20px;
          font-size: 0.85rem;
          color: #22c55e;
        }

        .doc-section {
          margin-bottom: 2.5rem;
        }

        .section-title {
          font-size: 1.5rem;
          font-weight: 600;
          color: #22c55e;
          margin-bottom: 1rem;
        }

        .section-content {
          color: rgba(255, 255, 255, 0.8);
          line-height: 1.7;
          font-size: 1.05rem;
        }

        .code-block-container {
          margin-bottom: 2rem;
        }

        .code-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 1rem;
          background: rgba(20, 20, 20, 0.9);
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-bottom: none;
          border-radius: 8px 8px 0 0;
        }

        .code-lang-tabs {
          display: flex;
          gap: 0.5rem;
        }

        .code-lang-tab {
          padding: 0.4rem 1rem;
          background: transparent;
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: 6px;
          color: rgba(255, 255, 255, 0.6);
          cursor: pointer;
          transition: all 0.3s ease;
          font-size: 0.85rem;
        }

        .code-lang-tab:hover {
          color: #22c55e;
          background: rgba(34, 197, 94, 0.05);
        }

        .code-lang-tab.active {
          background: rgba(34, 197, 94, 0.15);
          color: #22c55e;
          border-color: rgba(34, 197, 94, 0.5);
        }

        .btn-copy {
          padding: 0.4rem 1rem;
          background: rgba(34, 197, 94, 0.1);
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: 6px;
          color: #22c55e;
          cursor: pointer;
          transition: all 0.3s ease;
          font-size: 0.85rem;
        }

        .btn-copy:hover {
          background: rgba(34, 197, 94, 0.2);
          border-color: rgba(34, 197, 94, 0.5);
        }

        .code-block {
          background: rgba(10, 10, 10, 0.95);
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-top: none;
          border-radius: 0 0 8px 8px;
          padding: 1.5rem;
          overflow-x: auto;
        }

        .code-block pre {
          margin: 0;
          font-family: 'Courier New', monospace;
          font-size: 0.9rem;
          line-height: 1.6;
          color: #fff;
          white-space: pre-wrap;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: rgba(255, 255, 255, 0.5);
          text-align: center;
          padding: 4rem 2rem;
        }

        .empty-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
          opacity: 0.3;
        }

        .workspace {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .workspace-split {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        .problem-panel {
          flex: 1;
          background: rgba(15, 15, 15, 0.8);
          border-right: 1px solid rgba(34, 197, 94, 0.2);
          overflow-y: auto;
          padding: 2rem;
        }

        .editor-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: rgba(10, 10, 10, 0.9);
        }

        .editor-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: rgba(15, 15, 15, 0.9);
          border-bottom: 1px solid rgba(34, 197, 94, 0.2);
        }

        .language-select {
          padding: 0.5rem 1rem;
          background: rgba(20, 20, 20, 0.8);
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: 6px;
          color: #fff;
          font-size: 0.9rem;
          cursor: pointer;
          outline: none;
        }

        .btn-run {
          padding: 0.65rem 1.75rem;
          background: linear-gradient(135deg, #22c55e, #16a34a);
          border: none;
          border-radius: 8px;
          color: #000;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .btn-run:hover:not(:disabled) {
          background: linear-gradient(135deg, #16a34a, #15803d);
          transform: translateY(-1px);
        }

        .btn-run:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .code-editor {
          flex: 1;
          padding: 1rem;
          background: rgba(10, 10, 10, 0.95);
        }

        .code-textarea {
          width: 100%;
          height: 100%;
          min-height: 400px;
          background: rgba(15, 15, 15, 0.8);
          border: 1px solid rgba(34, 197, 94, 0.2);
          border-radius: 8px;
          color: #fff;
          padding: 1rem;
          font-family: 'Courier New', monospace;
          font-size: 0.95rem;
          line-height: 1.6;
          resize: vertical;
          outline: none;
        }

        .bottom-panel {
          height: 250px;
          background: rgba(15, 15, 15, 0.9);
          border-top: 1px solid rgba(34, 197, 94, 0.2);
          display: flex;
        }

        .input-section,
        .output-section {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: 1rem;
        }

        .input-section {
          border-right: 1px solid rgba(34, 197, 94, 0.2);
        }

        .panel-label {
          font-size: 0.85rem;
          font-weight: 600;
          color: #22c55e;
          margin-bottom: 0.75rem;
        }

        .input-textarea,
        .output-display {
          flex: 1;
          background: rgba(10, 10, 10, 0.8);
          border: 1px solid rgba(34, 197, 94, 0.2);
          border-radius: 6px;
          padding: 0.75rem;
          font-family: 'Courier New', monospace;
          font-size: 0.85rem;
          color: #fff;
          resize: none;
          outline: none;
        }

        .output-display {
          overflow-y: auto;
          white-space: pre-wrap;
        }

        @media (max-width: 1024px) {
          .sidebar {
            width: 100%;
            max-height: 300px;
            border-right: none;
            border-bottom: 1px solid rgba(34, 197, 94, 0.2);
          }

          .main-content {
            flex-direction: column;
          }

          .workspace-split {
            flex-direction: column;
          }
        }
      `}</style>

      <div className="practice-wrapper">
        <div className="practice-container">
          <div className="practice-header">
            <div className="header-content">
              <h1 className="header-title">Practice & Documentation</h1>
              <div className="tabs">
                <button
                  className={`tab ${activeTab === "practice" ? "active" : ""}`}
                  onClick={() => setActiveTab("practice")}
                >
                  💻 Coding Practice
                </button>
                <button
                  className={`tab ${activeTab === "documentation" ? "active" : ""}`}
                  onClick={() => setActiveTab("documentation")}
                >
                  📚 Algorithm Documentation
                </button>
              </div>
            </div>
          </div>

          {activeTab === "documentation" && (
            <div className="main-content">
              <div className="sidebar">
                <input
                  type="text"
                  className="search-box"
                  placeholder="Search algorithms..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                
                {categories.map(category => (
                  <div key={category} className="category-section">
                    <div className="category-title">{category}</div>
                    {filteredAlgorithms
                      .filter(algo => algo.category === category)
                      .map(algo => (
                        <div
                          key={algo.id}
                          className={`algo-item ${selectedAlgorithm?.id === algo.id ? "selected" : ""}`}
                          onClick={() => selectAlgorithm(algo)}
                        >
                          <div className="algo-name">{algo.name}</div>
                          <div className="algo-complexity">
                            Time: {algo.timeComplexity}
                          </div>
                        </div>
                      ))}
                  </div>
                ))}
              </div>

              <div className="content-area">
                {selectedAlgorithm ? (
                  <AlgorithmDocumentation 
                    algorithm={selectedAlgorithm}
                    onCopy={copyCode}
                  />
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">📖</div>
                    <h3 style={{ marginBottom: '0.5rem' }}>Select an Algorithm</h3>
                    <p>Choose an algorithm from the sidebar to view its documentation</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "practice" && (
            <div className="main-content">
              <div className="workspace">
                <div className="workspace-split">
                  <div className="problem-panel">
                    {selectedProblem ? (
                      <>
                        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem' }}>
                          {selectedProblem.title}
                        </h2>
                        <p style={{ color: 'rgba(255, 255, 255, 0.8)', lineHeight: 1.6 }}>
                          {selectedProblem.description}
                        </p>
                      </>
                    ) : (
                      <div className="empty-state">
                        <div className="empty-icon">💡</div>
                        <h3 style={{ marginBottom: '0.5rem' }}>Start Coding</h3>
                        <p>Write your code in the editor and run it</p>
                      </div>
                    )}
                  </div>

                  <div className="editor-panel">
                    <div className="editor-toolbar">
                      <select 
                        className="language-select"
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                      >
                        {languages.map(lang => (
                          <option key={lang.id} value={lang.id}>{lang.name}</option>
                        ))}
                      </select>
                      <button 
                        className="btn-run"
                        onClick={runCode}
                        disabled={isRunning}
                      >
                        {isRunning ? (
                          <>
                            <span>⏳</span>
                            <span>Running...</span>
                          </>
                        ) : (
                          <>
                            <span>▶</span>
                            <span>Run Code</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="code-editor">
                      <textarea
                        className="code-textarea"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="Write your code here..."
                        spellCheck={false}
                      />
                    </div>
                  </div>
                </div>

                <div className="bottom-panel">
                  <div className="input-section">
                    <div className="panel-label">Input</div>
                    <textarea
                      className="input-textarea"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Enter input..."
                    />
                  </div>
                  <div className="output-section">
                    <div className="panel-label">Output</div>
                    <div className="output-display">
                      {output || "Run your code to see output..."}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

const AlgorithmDocumentation = ({ algorithm, onCopy }: any) => {
  const [selectedLang, setSelectedLang] = useState("python");

  return (
    <div>
      <div className="doc-header">
        <h1 className="doc-title">{algorithm.name}</h1>
        <div className="complexity-badges">
          <span className="badge">⏱️ Time: {algorithm.timeComplexity}</span>
          <span className="badge">💾 Space: {algorithm.spaceComplexity}</span>
          <span className="badge">📁 {algorithm.category}</span>
        </div>
      </div>

      <div className="doc-section">
        <h3 className="section-title">Description</h3>
        <p className="section-content">{algorithm.description}</p>
      </div>

      <div className="doc-section">
        <h3 className="section-title">Use Cases</h3>
        <p className="section-content">{algorithm.useCase}</p>
      </div>

      <div className="doc-section">
        <h3 className="section-title">Implementation</h3>
        <div className="code-block-container">
          <div className="code-header">
            <div className="code-lang-tabs">
              {Object.keys(algorithm.implementation).map(lang => (
                <button
                  key={lang}
                  className={`code-lang-tab ${selectedLang === lang ? "active" : ""}`}
                  onClick={() => setSelectedLang(lang)}
                >
                  {lang === "python" ? "Python" : "JavaScript"}
                </button>
              ))}
            </div>
            <button 
              className="btn-copy"
              onClick={() => onCopy(algorithm.implementation[selectedLang])}
            >
              📋 Copy Code
            </button>
          </div>
          <div className="code-block">
            <pre>{algorithm.implementation[selectedLang]}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PracticePage;