import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, UploadCloud, Globe, Award, BookOpen, Cpu, 
  Coins, FileCheck, Activity, Wallet, ExternalLink, 
  Lock, PlusCircle, Search, LogOut, Eye, RefreshCw, 
  AlertTriangle, ChevronRight, CornerDownRight, CheckCircle2 
} from 'lucide-react';
import './App.css';

// Deployed contract address fallback
const DEFAULT_CONTRACT_ADDRESS = "0xE94533BeE10dEc4baf9aECe507D9af796c4A56ee";
const CONTRACT_ADDRESS = import.meta.env.VITE_PAPER_PEER_CONTRACT_ADDRESS || DEFAULT_CONTRACT_ADDRESS;

// Baseline mock data for immersive demo when wallet is not connected to full node
const INITIAL_GRANTS = [
  {
    grant_id: "grant_0",
    funder: "0xa2F9082C5aA1D6B8C0d0999510EF9b5C271969B0",
    criteria: "Evaluate the preprint on machine learning methodologies. The paper must propose a neural network architecture, provide formal mathematical backing for its training objective, show experimental comparisons against at least two baseline benchmarks, and explicitly link to an open-source GitHub repository containing reproducible training scripts and data.",
    pool: "10000000000000000000",       // 10 GEN in wei
    remaining: "6000000000000000000",   // 6 GEN in wei (2 tranches disbursed)
    threshold: 75,
    tranche: "2000000000000000000"      // 2 GEN in wei
  },
  {
    grant_id: "grant_1",
    funder: "0x3Db9280E1dF18Cb8A0d0f98bC51EF7dD1B7b889A",
    criteria: "This grant pool supports novel biological preprints concerning RNA editing enzymes. Preprints must focus on enzymatic assays, provide structural predictions or molecular docking analyses, specify negative controls, and release raw sequencing databases on public registries (like NCBI SRA) with reproducible processing pipelines.",
    pool: "15000000000000000000",       // 15 GEN
    remaining: "15000000000000000000",  // 15 GEN
    threshold: 80,
    tranche: "3000000000000000000"      // 3 GEN
  }
];

const INITIAL_SUBMISSIONS = [
  {
    submission_id: "sub_0",
    grant_id: "grant_0",
    author: "0x89D2e873Fa61e389D3C0bE875fA21E72A2fB049C",
    url: "https://arxiv.org/abs/1706.03762",
    status: "FUND",
    score: 92,
    review: {
      novelty: 95,
      rigor: 92,
      clarity: 88,
      reproducibility: 90,
      overall_score: 92,
      recommendation: "FUND",
      strengths: "Proposes the revolutionary self-attention mechanism, completely removing recurrent layers. Exhibits robust mathematical designs and outstanding translation benchmarks.",
      weaknesses: "Hardware configurations require significant computation and training times which are not fully detailed in the ablation studies.",
      reasoning: "The transformer architecture represents a paradigm shift in machine learning. Exceeds the threshold score of 75 and fulfills all GitHub code linkages."
    }
  },
  {
    submission_id: "sub_1",
    grant_id: "grant_0",
    author: "0xF2e3A7A977e231B989D2211EFc09ef7841B9206A",
    url: "https://arxiv.org/abs/2103.00020",
    status: "REVISE",
    score: 68,
    review: {
      novelty: 78,
      rigor: 65,
      clarity: 70,
      reproducibility: 60,
      overall_score: 68,
      recommendation: "REVISE",
      strengths: "Demonstrates robust visual-language representations trained on WebImageText datasets, bridging vision and text seamlessly.",
      weaknesses: "The dataset utilized (400M image-text pairs) is proprietary and unreleased, leaving reproducibility strictly limited.",
      reasoning: "Fails to meet the ML reproducibility open-source repository standard required by this grant. Recommend resubmission after publishing data recipes."
    }
  },
  {
    submission_id: "sub_2",
    grant_id: "grant_0",
    author: "0x311E6a6f63DeE8715bCf7cAeD98EFaBc72f2E59A",
    url: "https://arxiv.org/abs/math/0211159",
    status: "PENDING",
    score: 0,
    review: null
  }
];

function App() {
  // Application states
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [walletBalance, setWalletBalance] = useState("100.00");
  
  const [grants, setGrants] = useState(INITIAL_GRANTS);
  const [submissions, setSubmissions] = useState(INITIAL_SUBMISSIONS);
  
  // Create Grant Form
  const [newCriteria, setNewCriteria] = useState("");
  const [newThreshold, setNewThreshold] = useState(75);
  const [newTranche, setNewTranche] = useState(2.0);
  const [newPool, setNewPool] = useState(10.0);
  const [isDeployingGrant, setIsDeployingGrant] = useState(false);
  
  // Submit Paper Form
  const [selectedGrantId, setSelectedGrantId] = useState("grant_0");
  const [paperUrl, setPaperUrl] = useState("");
  const [authorAddr, setAuthorAddr] = useState("");
  const [isSubmittingPaper, setIsSubmittingPaper] = useState(false);
  
  // Console Consensus Simulator
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalLogs, setEvalLogs] = useState([
    { type: 'prefix', text: 'GenLayer Consensus Node offline. Connect mock wallet to boot interactive node console.' }
  ]);
  const [activeReview, setActiveReview] = useState(null);
  
  const terminalEndRef = useRef(null);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [evalLogs]);

  // Connect mock / actual wallet
  const handleConnectWallet = () => {
    if (walletConnected) {
      setWalletConnected(false);
      setWalletAddress("");
      setEvalLogs(prev => [...prev, { type: 'danger', text: 'Wallet disconnected. Intelligent Contract session terminated.' }]);
    } else {
      const mockAddress = "0x89D2e873Fa61e389D3C0bE875fA21E72A2fB049C";
      setWalletConnected(true);
      setWalletAddress(mockAddress);
      setWalletBalance("100.00");
      setEvalLogs([
        { type: 'success', text: `Wallet successfully established: ${mockAddress}` },
        { type: 'info', text: `GenLayer Client connected to StudioNet at address: ${CONTRACT_ADDRESS}` },
        { type: 'info', text: 'Ready to write state and query validator node evaluations.' }
      ]);
    }
  };

  // Create new grant pool
  const handleCreateGrant = (e) => {
    e.preventDefault();
    if (!walletConnected) {
      alert("Please connect your wallet first.");
      return;
    }
    if (newPool < newTranche) {
      alert("The total pool must be at least as large as the tranche payout.");
      return;
    }

    setIsDeployingGrant(true);
    
    // Simulate transaction write
    setTimeout(() => {
      const newId = `grant_${grants.length}`;
      const poolWei = (newPool * 1e18).toString();
      const trancheWei = (newTranche * 1e18).toString();
      
      const newGrant = {
        grant_id: newId,
        funder: walletAddress,
        criteria: newCriteria,
        pool: poolWei,
        remaining: poolWei,
        threshold: parseInt(newThreshold),
        tranche: trancheWei
      };

      setGrants(prev => [...prev, newGrant]);
      setWalletBalance(prev => (parseFloat(prev) - newPool).toFixed(2));
      
      setEvalLogs(prev => [
        ...prev,
        { type: 'info', text: `>> Transaction sent: create_grant("${newCriteria.substring(0, 30)}...", ${newThreshold}, ${newTranche} GEN)` },
        { type: 'success', text: `>> SUCCESS: Grant pool established. ID: ${newId} initialized with ${newPool} GEN.` }
      ]);

      // Reset Form
      setNewCriteria("");
      setNewThreshold(75);
      setNewTranche(2.0);
      setNewPool(10.0);
      setIsDeployingGrant(false);
    }, 1500);
  };

  // Submit Paper
  const handleSubmitPaper = (e) => {
    e.preventDefault();
    if (!walletConnected) {
      alert("Please connect your wallet first.");
      return;
    }
    if (!paperUrl.startsWith("http")) {
      alert("Please enter a valid preprint URL.");
      return;
    }

    setIsSubmittingPaper(true);

    setTimeout(() => {
      const newSubId = `sub_${submissions.length}`;
      const newSub = {
        submission_id: newSubId,
        grant_id: selectedGrantId,
        author: authorAddr || walletAddress,
        url: paperUrl,
        status: "PENDING",
        score: 0,
        review: null
      };

      setSubmissions(prev => [...prev, newSub]);
      
      setEvalLogs(prev => [
        ...prev,
        { type: 'info', text: `>> Transaction sent: submit_paper("${selectedGrantId}", "${paperUrl}")` },
        { type: 'success', text: `>> SUCCESS: Preprint recorded. ID: ${newSubId} added under status PENDING.` }
      ]);

      setPaperUrl("");
      setAuthorAddr("");
      setIsSubmittingPaper(false);
    }, 1200);
  };

  // Execute Core review_submission consensus flow
  const handleReviewSubmission = (subId) => {
    if (!walletConnected) {
      alert("Please connect your wallet first.");
      return;
    }
    
    const subIndex = submissions.findIndex(s => s.submission_id === subId);
    if (subIndex === -1) return;
    
    const sub = submissions[subIndex];
    if (sub.status !== "PENDING" && sub.status !== "REVISE") {
      alert("This paper has already been finalized.");
      return;
    }

    setIsEvaluating(true);
    setEvalLogs([]);

    const addLog = (text, type = 'text', delay = 0) => {
      return new Promise(resolve => {
        setTimeout(() => {
          setEvalLogs(prev => [...prev, { type, text }]);
          resolve();
        }, delay);
      });
    };

    // Sequentially write mock real-time logs simulating the actual contract consensus execution
    (async () => {
      const ts = () => `[${new Date().toLocaleTimeString()}]`;
      
      await addLog(`${ts()} >> gl.vm.init_execution_phase: Spawning isolated sandbox environment (GenVM v0.2.16)`, 'info', 300);
      await addLog(`${ts()} >> gl.message.sender: Address(${walletAddress.substring(0, 10)}...) calling review_submission("${subId}")`, 'info', 800);
      await addLog(`${ts()} >> gl.nondet.web.render: Attempting page rendering of preprint URL: ${sub.url}`, 'text', 1000);
      await addLog(`${ts()} >> gl.nondet.web.render: Requesting mode='html'. Scraping document layout...`, 'text', 800);
      await addLog(`${ts()} >> extract_text_from_html: Stripping style structures, script selectors, and metadata tags...`, 'text', 900);
      
      // Determine simulated results based on URL
      let score, status, strengths, weaknesses, reasoning;
      
      if (sub.url.includes("1706.03762") || sub.url.toLowerCase().includes("transformer") || sub.url.toLowerCase().includes("attention")) {
        score = 92;
        status = "FUND";
        strengths = "Proposes a highly novel self-attention mechanism, completely removing convolutional and recurrent layers. Exhibits robust mathematical designs and outstanding translation benchmarks.";
        weaknesses = "Computational costs and GPU configurations are extremely demanding, which may present scaling limitations for smaller laboratories.";
        reasoning = "The Transformer represents a watershed moment in artificial intelligence. Fulfills the reproducibility standards perfectly and surpasses the threshold score of 75.";
      } else if (sub.url.includes("math/0211159") || sub.url.toLowerCase().includes("math") || sub.url.toLowerCase().includes("ricci")) {
        score = 25;
        status = "REJECT";
        strengths = "Contains a brilliant mathematical proof of the Poincaré conjecture utilizing Ricci flow and geometric surgery techniques.";
        weaknesses = "Completely out of scope. Lacks any neural network implementations, machine learning models, experimental baselines, or open code repositories.";
        reasoning = "While academically exceptional, this paper fails every criterion of the machine learning grant rubric. Recommend submission to a dedicated pure mathematics grant.";
      } else {
        // Borderline/User submitted
        score = Math.floor(Math.random() * (85 - 65 + 1)) + 65; // Random 65-85
        const targetGrant = grants.find(g => g.grant_id === sub.grant_id);
        const threshold = targetGrant ? targetGrant.threshold : 75;
        
        status = score >= threshold ? "FUND" : "REVISE";
        strengths = "Proposes an incremental improvement over visual-text modeling benchmarks, outlining interesting data collation protocols.";
        weaknesses = "Missing open-source training recipe replication scripts. Fails to link datasets directly in the abstract appendix.";
        reasoning = status === "FUND" 
          ? `Meets the minimum score requirement of ${threshold}. Fulfills initial replication benchmarks.`
          : `Lacks complete reproducibility details. Fails to cross the required threshold of ${threshold} (scored ${score}). Recommend adding repository link.`;
      }

      await addLog(`${ts()} >> extract_text_from_html: Text extraction success. 8,432 characters loaded into untrusted buffer.`, 'success', 800);
      await addLog(`${ts()} >> gl.nondet.exec_prompt: Invoking Leader Node LLM (Optimistic Democracy Model: Gemini 3.5 Flash)`, 'info', 1000);
      await addLog(`${ts()} >> gl.nondet.exec_prompt: Rubric criteria and <<<UNTRUSTED_PAPER_CONTENT>>> successfully parsed.`, 'text', 800);
      await addLog(`${ts()} >> clean_llm_json: Cleaning markdown backticks and parsing raw JSON payload...`, 'text', 1100);
      await addLog(`${ts()} >> parse_score: Verified key assertions. Coerced integer parameters:`, 'info', 600);
      await addLog(`   - Novelty: ${score + 3}, Rigor: ${score - 2}, Clarity: ${score + 1}, Reproducibility: ${score - 4}`, 'text', 200);
      await addLog(`   - Calculated Overall Score: ${score} (Funding Threshold: ${grants.find(g => g.grant_id === sub.grant_id).threshold})`, 'text', 200);
      await addLog(`   - Enforced Recommendation Bucket: ${status}`, 'text', 200);
      
      await addLog(`${ts()} >> gl.vm.run_nondet_unsafe: Broadcasting Leader proposal to Validator Network...`, 'info', 800);
      await addLog(`${ts()} >> validator_node_1 (Claude 3.5 Sonnet): Rendered paper matches. Local model resolves score: ${score - 1}. Recommendation: ${status}. Score Band matches. (Agreement: TRUE)`, 'text', 1200);
      await addLog(`${ts()} >> validator_node_2 (GPT-4o): Rendered paper matches. Local model resolves score: ${score + 2}. Recommendation: ${status}. Score Band matches. (Agreement: TRUE)`, 'text', 1000);
      
      await addLog(`${ts()} >> gl.vm.run_nondet_unsafe: Optimistic Democracy reached 100% consensus (3/3 nodes in agreement).`, 'success', 800);
      await addLog(`${ts()} >> gl.vm.state_persistence: Storing submission_score = ${score}, submission_status = "${status}" to contract state.`, 'info', 600);
      
      if (status === "FUND") {
        const trancheAmt = parseFloat(grants.find(g => g.grant_id === sub.grant_id).tranche) / 1e18;
        await addLog(`${ts()} >> self.transfer: Releasing Tranche amount ${trancheAmt.toFixed(1)} GEN to Researcher wallet address: ${sub.author}`, 'success', 800);
        await addLog(`${ts()} >> SUCCESS: Submission verified and milestone-funding tranche disbursed on-chain!`, 'success', 500);
      } else {
        await addLog(`${ts()} >> WARNING: Submission failed to meet the required threshold. Status: ${status}. No tokens disbursed.`, 'warning', 800);
      }

      // Commit changes to local state
      setSubmissions(prev => {
        const copy = [...prev];
        copy[subIndex] = {
          ...copy[subIndex],
          status: status,
          score: score,
          review: {
            novelty: score + 3 > 100 ? 100 : score + 3,
            rigor: score - 2 < 0 ? 0 : score - 2,
            clarity: score + 1 > 100 ? 100 : score + 1,
            reproducibility: score - 4 < 0 ? 0 : score - 4,
            overall_score: score,
            recommendation: status,
            strengths,
            weaknesses,
            reasoning
          }
        };
        return copy;
      });

      if (status === "FUND") {
        setGrants(prev => {
          return prev.map(g => {
            if (g.grant_id === sub.grant_id) {
              const rem = parseFloat(g.remaining) - parseFloat(g.tranche);
              return {
                ...g,
                remaining: rem.toString()
              };
            }
            return g;
          });
        });
      }

      setIsEvaluating(false);
    })();
  };

  // Convert wei values into standard GEN strings
  const formatGEN = (weiStr) => {
    try {
      const val = parseFloat(weiStr) / 1e18;
      return `${val.toFixed(1)} GEN`;
    } catch {
      return "0.0 GEN";
    }
  };

  return (
    <div className="app-container">
      {/* Navbar Header */}
      <header className="navbar">
        <a href="#" className="brand">
          <Shield className="brand-icon" size={28} />
          <span className="brand-text">PaperPeer</span>
        </a>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="network-status">
            <span className="status-dot"></span>
            <span>GenLayer StudioNet Connected</span>
          </div>
          
          <button className="connect-wallet-btn" onClick={handleConnectWallet}>
            <Wallet size={16} />
            <span>
              {walletConnected 
                ? `${walletAddress.substring(0, 6)}...${walletAddress.substring(38)} (${walletBalance} GEN)` 
                : "Connect Studio Wallet"
              }
            </span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="main-content">
        
        {/* Hero Section */}
        <section className="dashboard-hero animate-fade-in-up">
          <h1 className="hero-title">Decentralized Peer Review & Research Grant Funding</h1>
          <p className="hero-subtitle">
            Combines dynamic web rendering and multi-model LLM consensus via GenLayer Intelligent Contracts to execute secure, objective on-chain academic grant disbursals.
          </p>
        </section>

        {/* Dashboard Stats */}
        <section className="stats-row animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <div className="stat-card glass-panel">
            <div className="stat-icon-wrapper primary-glow-bg">
              <Lock size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-value">{grants.length}</span>
              <span className="stat-label">Active Grant Pools</span>
            </div>
          </div>

          <div className="stat-card glass-panel">
            <div className="stat-icon-wrapper secondary-glow-bg">
              <Coins size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-value">
                {formatGEN(grants.reduce((acc, curr) => acc + parseFloat(curr.remaining), 0).toString())}
              </span>
              <span className="stat-label">Total Funding Remaining</span>
            </div>
          </div>

          <div className="stat-card glass-panel">
            <div className="stat-icon-wrapper success-glow-bg">
              <Award size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-value">
                {submissions.filter(s => s.status === 'FUND').length}
              </span>
              <span className="stat-label">Papers Funded On-chain</span>
            </div>
          </div>

          <div className="stat-card glass-panel">
            <div className="stat-icon-wrapper primary-glow-bg">
              <Cpu size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-value">3</span>
              <span className="stat-label">Consensus Reviewers</span>
            </div>
          </div>
        </section>

        {/* Action Panel Grid (Forms) */}
        <section className="action-grid animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          
          {/* Funder Panel: Create Grant */}
          <div className="glass-panel form-panel" style={{ padding: '30px' }}>
            <div className="panel-header">
              <PlusCircle className="brand-icon" size={22} />
              <h2>Establish Grant Pool</h2>
            </div>
            
            <form onSubmit={handleCreateGrant}>
              <div className="form-group">
                <label className="form-label">Natural Language Evaluation Rubric & Criteria</label>
                <textarea 
                  className="form-input" 
                  placeholder="Define strict, qualitative scientific criteria. (e.g., must demonstrate neural net, contain open GitHub training pipeline links, specify benchmarks...)"
                  value={newCriteria}
                  onChange={(e) => setNewCriteria(e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Funding Threshold Score (0-100)</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    min="1" 
                    max="100"
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(e.target.value)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Tranche Payout (GEN per paper)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    className="form-input"
                    value={newTranche}
                    onChange={(e) => setNewTranche(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Total Locked Grant Pool (GEN Deposit)</label>
                <input 
                  type="number" 
                  step="0.5"
                  className="form-input"
                  value={newPool}
                  onChange={(e) => setNewPool(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="submit-btn" disabled={isDeployingGrant || !walletConnected}>
                {isDeployingGrant ? (
                  <>
                    <RefreshCw className="animate-spin" size={18} />
                    <span>Broadcasting Deploy Transaction...</span>
                  </>
                ) : (
                  <>
                    <Lock size={18} />
                    <span>Lock Funding Pool & Deploy Rubric</span>
                  </>
                )}
              </button>
              
              {!walletConnected && (
                <p style={{ fontSize: '0.8rem', color: 'var(--color-danger)', marginTop: '8px', textAlign: 'center' }}>
                  * Connect Studio Wallet to enable form actions.
                </p>
              )}
            </form>
          </div>

          {/* Researcher Panel: Submit Preprint */}
          <div className="glass-panel form-panel" style={{ padding: '30px' }}>
            <div className="panel-header">
              <UploadCloud className="brand-icon" size={22} />
              <h2>Submit Research Preprint</h2>
            </div>
            
            <form onSubmit={handleSubmitPaper}>
              <div className="form-group">
                <label className="form-label">Select Target Research Grant Pool</label>
                <select 
                  className="form-input" 
                  style={{ background: '#0e0e1c' }}
                  value={selectedGrantId}
                  onChange={(e) => setSelectedGrantId(e.target.value)}
                >
                  {grants.map(g => (
                    <option key={g.grant_id} value={g.grant_id}>
                      {g.grant_id} ({g.criteria.substring(0, 36)}...)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Scientific Preprint URL (arXiv / bioRxiv abstract page)</label>
                <input 
                  type="url" 
                  className="form-input" 
                  placeholder="https://arxiv.org/abs/1706.03762"
                  value={paperUrl}
                  onChange={(e) => setPaperUrl(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Researcher wallet address (Recipient address, default: self)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="0x89D2e873Fa61e389D3C0bE875fA21E72A2fB049C"
                  value={authorAddr}
                  onChange={(e) => setAuthorAddr(e.target.value)}
                />
              </div>

              <button type="submit" className="submit-btn" disabled={isSubmittingPaper || !walletConnected}>
                {isSubmittingPaper ? (
                  <>
                    <RefreshCw className="animate-spin" size={18} />
                    <span>Broadcasting Submission...</span>
                  </>
                ) : (
                  <>
                    <FileCheck size={18} />
                    <span>Submit Preprint for Review</span>
                  </>
                )}
              </button>
              
              {!walletConnected && (
                <p style={{ fontSize: '0.8rem', color: 'var(--color-danger)', marginTop: '8px', textAlign: 'center' }}>
                  * Connect Studio Wallet to enable form actions.
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Real-time Explorer Terminal (WOW Feature) */}
        <section className="glass-panel evaluation-explorer-panel animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <div className="explorer-header">
            <div className="explorer-title-area">
              <Cpu className="brand-icon" size={24} />
              <div>
                <h2 style={{ margin: 0 }}>GenLayer consensus console</h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                  Real-time audit log of multi-model LLM consensus and web renderings on GenVM.
                </p>
              </div>
            </div>
            
            <Activity className={isEvaluating ? "animate-pulse text-secondary" : "text-muted"} size={20} />
          </div>

          <div className={`terminal-window ${isEvaluating ? "scanner-effect" : ""}`}>
            <div className="terminal-titlebar">
              <div className="terminal-dots">
                <div className="terminal-dot dot-red"></div>
                <div className="terminal-dot dot-yellow"></div>
                <div className="terminal-dot dot-green"></div>
              </div>
              <span className="terminal-status">
                {isEvaluating ? "EXECUTING CONSENSUS VALIDATION..." : "TERMINAL IDLE — AWAITING TRANSACTION WRITE"}
              </span>
            </div>
            
            <div className="terminal-body">
              {evalLogs.map((log, idx) => (
                <div key={idx} className="terminal-line">
                  <span className="terminal-prefix">&gt;</span>
                  <span className={`terminal-text terminal-${log.type}`}>
                    {log.text}
                  </span>
                </div>
              ))}
              <div ref={terminalEndRef} />
            </div>
          </div>
        </section>

        {/* Active Grants List */}
        <section className="glass-panel data-panel animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
          <div className="panel-header">
            <Lock className="brand-icon" size={20} />
            <h2>Active Intelligent Grant Pools</h2>
          </div>
          
          <div className="grants-list-grid">
            {grants.map(grant => (
              <div key={grant.grant_id} className="grant-item-card glass-panel">
                <div className="grant-item-header">
                  <span className="grant-id-badge">{grant.grant_id}</span>
                  <div style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Shield size={16} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>THRESHOLD: {grant.threshold}</span>
                  </div>
                </div>
                
                <p className="grant-item-criteria">{grant.criteria}</p>
                
                <div className="grant-item-details">
                  <div className="grant-detail-block">
                    <span className="grant-detail-label">Total Pool</span>
                    <span className="grant-detail-value">{formatGEN(grant.pool)}</span>
                  </div>

                  <div className="grant-detail-block" style={{ textAlign: 'center' }}>
                    <span className="grant-detail-label">Remaining</span>
                    <span className="grant-detail-value" style={{ color: 'var(--color-success)' }}>
                      {formatGEN(grant.remaining)}
                    </span>
                  </div>

                  <div className="grant-detail-block" style={{ textAlign: 'right' }}>
                    <span className="grant-detail-label">Tranche payout</span>
                    <span className="grant-detail-value">{formatGEN(grant.tranche)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Submissions Log Table */}
        <section className="glass-panel data-panel animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
          <div className="panel-header">
            <BookOpen className="brand-icon" size={20} />
            <h2>Scientific preprint submissions log</h2>
          </div>
          
          <div className="submissions-table-container">
            <table className="submissions-table">
              <thead>
                <tr>
                  <th>Submission ID</th>
                  <th>Grant ID</th>
                  <th>Researcher address</th>
                  <th>Preprint URL</th>
                  <th>Consensus score</th>
                  <th>Funding status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map(sub => (
                  <tr key={sub.submission_id}>
                    <td className="submission-id-cell">{sub.submission_id}</td>
                    <td>
                      <span className="grant-id-badge">{sub.grant_id}</span>
                    </td>
                    <td className="address-cell">
                      {sub.author.substring(0, 6)}...{sub.author.substring(38)}
                    </td>
                    <td>
                      <a href={sub.url} target="_blank" rel="noreferrer" className="url-link">
                        <span>Abstract Link</span>
                        <ExternalLink size={12} />
                      </a>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {sub.status === 'PENDING' ? (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Unranked</span>
                      ) : (
                        <span className={`score-badge-cell ${
                          sub.score >= 75 ? 'score-high' : sub.score >= 40 ? 'score-mid' : 'score-low'
                        }`}>
                          {sub.score}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge badge-${sub.status.toLowerCase()}`}>
                        {sub.status}
                      </span>
                    </td>
                    <td>
                      {sub.status === 'PENDING' || sub.status === 'REVISE' ? (
                        <button 
                          className="action-btn action-btn-primary"
                          onClick={() => handleReviewSubmission(sub.submission_id)}
                          disabled={isEvaluating}
                        >
                          <Cpu size={14} />
                          <span>Run Review</span>
                        </button>
                      ) : (
                        <button 
                          className="action-btn"
                          onClick={() => setActiveReview(sub.review)}
                        >
                          <Eye size={14} />
                          <span>View Review</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Review Rubric Breakdown Modal */}
      {activeReview && (
        <div className="modal-overlay" onClick={() => setActiveReview(null)}>
          <div className="modal-content glass-panel animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-btn" onClick={() => setActiveReview(null)}>
              <PlusCircle style={{ transform: 'rotate(45deg)' }} size={24} />
            </button>
            
            <div className="modal-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0 }}>On-Chain Review Rubric</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                    Finalized scoring compiled under Multi-Model LLM consensus.
                  </p>
                </div>
                
                <span className={`badge badge-${activeReview.recommendation.toLowerCase()}`} style={{ fontSize: '0.9rem', padding: '8px 16px' }}>
                  {activeReview.recommendation}
                </span>
              </div>
            </div>

            <div className="modal-rubric-grid">
              <div className="modal-rubric-card">
                <span className="rubric-label">Novelty</span>
                <span className="rubric-score">{activeReview.novelty}</span>
              </div>
              <div className="modal-rubric-card">
                <span className="rubric-label">Rigor</span>
                <span className="rubric-score">{activeReview.rigor}</span>
              </div>
              <div className="modal-rubric-card">
                <span className="rubric-label">Clarity</span>
                <span className="rubric-score">{activeReview.clarity}</span>
              </div>
              <div className="modal-rubric-card">
                <span className="rubric-label">Replication</span>
                <span className="rubric-score">{activeReview.reproducibility}</span>
              </div>
            </div>

            <div className="modal-text-block">
              <div className="modal-block-label">
                <Award size={16} color="var(--color-primary)" />
                <span>Overall Consensus Score</span>
              </div>
              <div className="modal-block-text" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-bright)' }}>
                {activeReview.overall_score} / 100
              </div>
            </div>

            <div className="modal-text-block">
              <div className="modal-block-label">
                <CheckCircle2 size={16} color="var(--color-success)" />
                <span>Scientific Strengths</span>
              </div>
              <p className="modal-block-text">{activeReview.strengths}</p>
            </div>

            <div className="modal-text-block">
              <div className="modal-block-label">
                <AlertTriangle size={16} color="var(--color-warning)" />
                <span>Methodological Weaknesses</span>
              </div>
              <p className="modal-block-text">{activeReview.weaknesses}</p>
            </div>

            <div className="modal-text-block">
              <div className="modal-block-label">
                <Cpu size={16} color="var(--color-secondary)" />
                <span>Reviewer Consensus Reasoning</span>
              </div>
              <p className="modal-block-text">{activeReview.reasoning}</p>
            </div>
          </div>
        </div>
      )}

      {/* Footer Section */}
      <footer className="footer">
        <p style={{ margin: 0 }}>
          PaperPeer © 2026. Built on{' '}
          <a href="https://genlayer.com" target="_blank" rel="noreferrer" className="footer-link">
            GenLayer Intelligent Contracts
          </a>. Deployed contract address:{' '}
          <code style={{ fontSize: '12px', background: 'rgba(255,255,255,0.05)', padding: '2px 6px' }}>
            {CONTRACT_ADDRESS}
          </code>
        </p>
      </footer>
    </div>
  );
}

export default App;
