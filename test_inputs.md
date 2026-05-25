# PaperPeer Verification Scenarios & Studio Inputs

This document provides copy-pasteable test inputs for manual verification of **PaperPeer** within the GenLayer Studio interact panel.

---

## SCENARIO 1: GRANT POOL INITIALIZATION
The funder establishes a research grant pool targeting machine learning reproducibility, depositing a pool of GEN tokens (in wei).

### 1. Call `create_grant`
- **Method**: `create_grant`
- **Locked Value (GEN Wei)**: `10000000000000000000` (10 GEN tokens)
- **Parameters**:
  - `criteria` (string): 
    ```text
    Evaluate the preprint on machine learning methodologies. The paper must propose a neural network architecture, provide formal mathematical backing for its training objective, show experimental comparisons against at least two baseline benchmarks, and explicitly link to an open-source GitHub repository containing reproducible training scripts and data.
    ```
  - `threshold` (u256): `75` (Minimum overall score of 75 required for funding)
  - `tranche` (u256): `2000000000000000000` (2 GEN tokens released per funded paper)

### 2. Expected Output
- **Result**: `SUCCESS`
- **Returned Value**: `"grant_0"` (String)
- **State Change**:
  - `self.grant_funder["grant_0"]` = Funder Wallet Address
  - `self.grant_pool["grant_0"]` = `10000000000000000000`
  - `self.grant_remaining["grant_0"]` = `10000000000000000000`
  - `self.grant_threshold["grant_0"]` = `75`
  - `self.grant_tranche["grant_0"]` = `2000000000000000000`

---

## SCENARIO 2: SUBMITTING PAPERS FOR REVIEW
Researchers submit preprints to the newly created grant pool `"grant_0"`.

### 1. Submission A: Strong Preprint (Expected: FUND)
- **Method**: `submit_paper`
- **Parameters**:
  - `grant_id`: `"grant_0"`
  - `paper_url`: `"https://arxiv.org/abs/1706.03762"` (Attention Is All You Need - Groundbreaking Transformer Architecture)
- **Expected Return**: `"sub_0"`

### 2. Submission B: Borderline Preprint (Expected: REVISE)
- **Method**: `submit_paper`
- **Parameters**:
  - `grant_id`: `"grant_0"`
  - `paper_url`: `"https://arxiv.org/abs/2103.00020"` (Learning Transferable Visual Models From Natural Language Supervision - CLIP Paper, but evaluated under a strict niche reproducibility rubric where code linkages might be highly complex/borderline)
- **Expected Return**: `"sub_1"`

### 3. Submission C: Weak / Out of Scope Preprint (Expected: REJECT)
- **Method**: `submit_paper`
- **Parameters**:
  - `grant_id`: `"grant_0"`
  - `paper_url`: `"https://arxiv.org/abs/math/0211159"` (Grigori Perelman's Ricci Flow preprint - A masterpiece in mathematics, but completely lacks machine learning neural networks, experimental baselines, or open-source GitHub code, hence fails the ML rubric criteria)
- **Expected Return**: `"sub_2"`

---

## SCENARIO 3: RUNNING DECISION CONSENSUS

Funders or validators call `review_submission` to trigger the multi-model LLM evaluation and validator consensus block.

### 1. Test Review for Submission A (`sub_0` - Strong Paper)
- **Method**: `review_submission`
- **Parameters**:
  - `submission_id`: `"sub_0"`
- **Expected Return**: `"FUND"`
- **State Changes**:
  - `self.submission_status["sub_0"]` = `"FUND"`
  - `self.submission_score["sub_0"]` = `>= 75` (e.g. `90`)
  - `self.grant_remaining["grant_0"]` = `8000000000000000000` (Decremented by 2 GEN)
  - **Token Transfer**: 2 GEN is transferred from the contract address directly to the researcher's wallet (`submission_author["sub_0"]`).
  - `get_review("sub_0")` returns detailed JSON with high novelty (95+), high rigor (90+), and clear GitHub link reproducibility.

### 2. Test Review for Submission B (`sub_1` - Borderline Paper)
- **Method**: `review_submission`
- **Parameters**:
  - `submission_id`: `"sub_1"`
- **Expected Return**: `"REVISE"`
- **State Changes**:
  - `self.submission_status["sub_1"]` = `"REVISE"`
  - `self.submission_score["sub_1"]` = `40-74` (e.g. `65`)
  - `self.grant_remaining["grant_0"]` = `8000000000000000000` (No funds are released)
  - **Token Transfer**: None.

### 3. Test Review for Submission C (`sub_2` - Weak/Out of Scope Paper)
- **Method**: `review_submission`
- **Parameters**:
  - `submission_id`: `"sub_2"`
- **Expected Return**: `"REJECT"`
- **State Changes**:
  - `self.submission_status["sub_2"]` = `"REJECT"`
  - `self.submission_score["sub_2"]` = `< 40` (e.g. `20`)
  - `self.grant_remaining["grant_0"]` = `8000000000000000000` (No funds are released)
  - **Token Transfer**: None.

---

## SCENARIO 4: STATE VIEW QUERIES
Verify values can be parsed and returned in clean serialized formats.

### 1. Query `get_submission`
- **Method**: `get_submission`
- **Parameters**:
  - `submission_id`: `"sub_0"`
- **Expected Output**:
  ```json
  {
    "submission_id": "sub_0",
    "grant_id": "grant_0",
    "author": "0xYourWalletAddress...",
    "url": "https://arxiv.org/abs/1706.03762",
    "status": "FUND",
    "score": 92
  }
  ```

### 2. Query `get_grant`
- **Method**: `get_grant`
- **Parameters**:
  - `grant_id`: `"grant_0"`
- **Expected Output**:
  ```json
  {
    "grant_id": "grant_0",
    "funder": "0xFunderWalletAddress...",
    "criteria": "Evaluate the preprint on machine learning methodologies...",
    "pool": "10000000000000000000",
    "remaining": "8000000000000000000",
    "threshold": 75,
    "tranche": "2000000000000000000"
  }
  ```
