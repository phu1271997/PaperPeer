# PaperPeer Deployment Manual — GenLayer Studio

This guide details the step-by-step procedure to deploy, test, and run PaperPeer on **GenLayer Studio**. Follow these instructions to avoid deployment failures and resolve any environment errors.

---

## 1. PRE-DEPLOYMENT SELF-CHECK
Before uploading any code to GenLayer Studio, verify that every item in this checklist is met. Neglecting any of these will result in transaction failures or compiler errors.

- [ ] **Exact Header Lines**:
  - Line 1 must be exactly: `# v0.2.16`
  - Line 2 must be exactly: `# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }`
- [ ] **No TreeMap/DynArray Reassignments**:
  - Ensure that mappings are only declared as class-level annotations.
  - Do NOT initialize them in `__init__` (e.g. `self.grant_funder = TreeMap()`). GenVM handles this automatically.
- [ ] **No Floats in Public Interface**:
  - No `float` parameters or returns in public `@gl.public.write` or `@gl.public.view` signatures.
  - Denominate all currencies in integers (native GEN in wei: $1\text{ GEN} = 10^{18}\text{ wei}$).
  - Denominate all scores as integers between 0 and 100.
- [ ] **Allowed Return Types Only**:
  - Public methods must return ONLY: `str`, `bool`, `bytes`, `int`, sized ints (`u8`..`u256`, `i8`..`i256`), `Address`, `DynArray[T]`, `TreeMap[K,V]`.
  - For structured objects/dictionaries, serialize using `json.dumps(...) -> str`.
- [ ] **Main Class Identity**:
  - The main contract class must be named exactly `class Contract(gl.Contract):`.
- [ ] **Consensus Wrapper Compliance**:
  - All non-deterministic tasks (`gl.nondet.web.render`, `gl.nondet.exec_prompt`) are wrapped inside `gl.vm.run_nondet_unsafe(leader_fn, validator_fn)`.
  - The `validator_fn` compares decision buckets and score bands, never raw strings or float equality.
- [ ] **Defensive Parsing & Security**:
  - LLM outputs are defensively cleaned, and scores are clamped.
  - Untrusted paper content is isolated inside fenced markers (`<<<UNTRUSTED_PAPER_CONTENT>>>`) to prevent prompt-injection attacks.

---

## 2. STEP-BY-STEP DEPLOYMENT PROCEDURE

Follow this specific path to ensure your local storage and the Studio compiler are perfectly synchronized.

1. **Access GenLayer Studio**:
   Open a web browser and navigate to: **https://studio.genlayer.com/run-debug**
2. **Clear Environment State**:
   - Go to **Settings** (gear icon) in the bottom-left or top-right.
   - Click **Reset Storage**.
   - Click **Confirm**. This wipes old state/contract cache and prevents conflict errors.
3. **Hard Refresh**:
   Perform a hard reload of the page using **Cmd+Shift+R** (Mac) or **Ctrl+F5** (Windows/Linux) to clear browser cache.
4. **Deploy Sanity Contract (`storage_test.py`) FIRST**:
   - Create a new file in the Studio editor and name it `storage_test.py`.
   - Copy the contents of `contracts/storage_test.py` and paste them into the editor.
   - Click **Deploy** in the top action panel.
   - Wait for the transaction to finalize in the sidebar.
   - **Click the transaction in the sidebar** and verify that it shows **Result: SUCCESS**. (A status of "Finalized" can still contain execution errors).
   - In the "Interact" panel, test the contract by calling `write_test` with key `foo` and value `bar`.
   - Call `read_test` with key `foo` to verify it correctly returns `bar`.
5. **Deploy Primary Contract (`paper_peer.py`) SECOND**:
   - Once the sanity test completes successfully, create a new file named `paper_peer.py` in the Studio editor.
   - Copy the contents of `contracts/paper_peer.py` and paste them.
   - Click **Deploy**.
   - Confirm that the transaction resolves to **Result: SUCCESS**.

---

## 3. STUDIO ERROR SYMPTOM & TROUBLESHOOTING MAP

Use this lookup table to map GenLayer Studio error symptoms and traceback snippets directly to the rule violated and how to resolve it.

| Error Symptom / Traceback Snippet | Violated Rule | Diagnosis & Resolution |
| :--- | :--- | :--- |
| `Contract Queues not found` | **Rule 1: Missing/Incorrect Headers** | You omitted the first two lines, or they were typed incorrectly. The compiler fell back to GenVM v0.1.0 which lacks the required queue libraries. Prepend `# v0.2.16` exactly on Line 1. |
| `Contract IdlenessPhase not found` | **Rule 1: Missing/Incorrect Headers** | Same as above. Ensure the depends dictionary matches py-genlayer on Line 2. |
| `AssertionError: Is right the same storage type? TreeMap <- TreeMap` | **Rule 2: Mappings Reassignment** | You assigned a new `TreeMap()` or `DynArray()` in `__init__`. GenVM auto-initializes these on deploy. Remove the assignment lines from `__init__`. |
| `TypeError: unsupported parameter type: float` | **Rule 3: Forbidden Signatures** | You included `float` in a public signature parameter. Convert the type to `int` or `u256` and represent fractions/money in integer units (wei/cents). |
| `TypeError: unsupported return type: dict` | **Rule 4: Forbidden Return Types** | A public method is returning a Python dictionary or custom object. Use `json.dumps()` to return a serialized `str` and deserialize it on the client side. |
| `NameError: name 'Contract' is not defined` | **Rule 6: Main Class Naming** | Your primary class was named something other than `Contract` (e.g. `PaperPeer`). Rename the class to exactly `class Contract(gl.Contract):`. |
| `GenVM Consensus Failed / Leader Rotated` | **Rule 7 & 8: Consensus & Nondet** | The leader node and validator nodes disagreed. This happens if an LLM is queried outside `run_nondet_unsafe`, if `strict_eq` was applied to LLM results, or if validators compared exact strings. Re-read Rule 7/8. |
| `gl.UserError: Unparseable LLM output` | **Rule 9: Defensive JSON Parsing** | The LLM returned conversational text or invalid json which caused JSON loader to fail. Ensure your prompts demand strict JSON formatting and use `clean_llm_json` to strip fences. |
| `gl.vm.UserError: Insufficient balance` | **Tranche Rules: Funds Disbursement** | The contract tried to transfer funds to a researcher, but the grant remaining balance was less than the tranche size, or the contract held zero funds. Check your balances before triggering reviews. |
