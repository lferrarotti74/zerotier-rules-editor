# ZeroTier Rules Editor - Project Notes

## Overview
This document tracks the development progress, decisions, and technical details of the ZeroTier Rules Editor project.

## Development Log

### [Phase 1: Initialization] - COMPLETED
- **Devcontainer**: Configured with Node.js 22, including `eslint`, `prettier`, and `vite`.
- **Backend**:
  - Fetched `rule-compiler.js` and `package.json` from the official ZeroTier repository.
  - Initialized Express server on port 5000.
  - Implemented `/api/compile` endpoint to wrap the rule compiler logic.
- **Frontend**:
  - Initialized a new Vite + React project.
  - **IMPORTANT**: Dependencies are NOT installed locally. The project is designed to run exclusively inside Docker.

### [Phase 2: Core Functionality] - COMPLETED
- **Frontend Integration**: Built a dual-pane UI with "Code Editor" and "Visual Builder" tabs.
- **Visual Builder**:
  - Implemented form-based rule creation.
  - Added support for custom EtherTypes and IP Protocols with name preservation (e.g., `ipv4` stays `ipv4`).
  - Synced state between Visual Builder and Code Editor.
- **Code Editor**:
  - Integrated Monaco Editor for syntax highlighting.
  - Added "Compile & Validate" feature to check rules against the backend compiler.
- **Validation**:
  - Backend `rule-compiler.js` validates syntax and structure.
  - Frontend displays compilation results and errors clearly.

### [Phase 3: Dockerization & Polish] - COMPLETED
- **Containerization**:
  - Created a multi-stage `Dockerfile` to build Frontend and serve it via Backend.
  - Updated `docker-compose.yml` for easy deployment.
  - Configured `server.js` to serve static frontend files in production.
- **Refinements**:
  - Fixed "Generate Code" button responsiveness.
  - Enhanced "Compilation Result" to show friendly names for custom hex values.
  - Implemented "Reset Session" to clear both editor and visual builder.
  - Added `.dockerignore` and `.gitignore` for clean repository management.

### [Phase 4: Future Enhancements] - ROADMAP

This section outlines the plan to bring the ZeroTier Rules Editor to 100% feature parity with the rule language.

#### 1. Component Status
- **Backend (Compiler)**: ✅ **100% Complete**. Supports all features (Macros, Tags, Caps, etc.).
- **Code Editor**: ✅ **100% Complete**. Full syntax highlighting and compilation support.
- **Visualizer (Result View)**: ✅ **100% Complete**. Fully supports all rule types including ZeroTier addresses, VLANs, Tags, and capabilities.
- **Visual Builder (GUI Input)**: ⚠️ **95% Complete**. Supports Macros, Capabilities, Tags, and ZeroTier Addresses. Missing only complex OR logic.

#### 2. Usability & Polish (Immediate Priority)
- **Visualizer Fixes**:
  - Correctly display `CHR` (Characteristics) as friendly names (e.g., `TCP SYN`) instead of raw bitmasks.
  - Better formatting for complex rules involving multiple `AND/NOT` conditions.
- **Builder Improvements**:
  - Group related conditions visually.
  - Ensure custom values are preserved across edits.

#### 3. Core Feature Gaps (The "Missing 50%") - NOW IMPLEMENTED ✅
- **Tags (`tag`)**: ✅ Added UI to match tags (tand, tor, teq, tdiff, tseq, treq).
- **Capabilities (`cap`)**: ✅ Added UI to define capabilities (ID + rules).
- **Macros (`macro`)**: ✅ Added UI to define macros.
- **Addresses**: ✅ Added UI for ZeroTier IDs, IPs, and MACs.

#### 4. Remaining Tasks
- **Complex Logic**:
  - Nested OR conditions (parentheses support) in Visual Builder.
- **Two-Way Sync**:
  - Parsing arbitrary code back into the Visual Builder (currently one-way Builder -> Code).
- **Testing**:
  - Tests for the compiler and code generation are in `test/`; the React components have none.

### Technical Decisions
- **Rule Compiler**: We are using the official `rule-compiler.js` directly. This ensures 100% compatibility with ZeroTier's logic.
  - *Modification*: Added `_sourceValue` field to `ethertype` and `ipprotocol` objects to preserve original user input (e.g., `ipv4` vs `0x0800`) for display purposes.
- **API Design**: The backend exposes a simple POST endpoint that accepts raw text or JSON, invokes the compiler, and returns the structured JSON output or error details.
- **Environment**: Docker for running; devcontainer or local Node 24 for development.
- **Deployment**: switched to a single-container model where Node.js serves both the API and the React static files. This simplifies deployment to a single `docker run` command.
