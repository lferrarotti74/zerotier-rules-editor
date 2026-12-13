# ZeroTier Rules Editor - Frontend

This is the React-based frontend for the ZeroTier Rules Editor. It provides a visual interface for creating, editing, and validating ZeroTier flow rules.

## Features

- **Code Editor**: A Monaco Editor instance (VS Code style) with syntax highlighting for ZeroTier rules.
- **Visual Builder**: A form-based interface to construct rules without writing code.
  - Supports `DROP`, `ACCEPT`, `BREAK`, and `TEE` actions.
  - Supports **Macros**, **Capabilities**, **Tags**, and **ZeroTier Addresses** (`ztsrc`, `ztdest`).
  - Supports `EtherType`, `IP Protocol`, `CHR` (Characteristic) matching.
  - **Smart Sync**: Changes in the Visual Builder automatically update the Code Editor.
  - **Preservation**: Custom hex values (e.g., `0x0800`) and named values (e.g., `ipv4`) are preserved as typed.
- **Compilation & Validation**:
  - Sends rules to the backend for real-time compilation.
  - Displays structured results or detailed error messages.
  - Shows original source values alongside resolved names (e.g., `EtherType is 0x0800 (IPv4)`).
  - **Visualizer**: readable preview of the compiled rules and capabilities.

## Known Limitations

- **One-way sync**: the builder writes into the code editor, it does not read existing code.
- **Nested `or` logic** and tag definitions are only available in the code editor.

## Tech Stack

- **Framework**: React + Vite
- **Editor**: Monaco Editor (`@monaco-editor/react`)
- **Styling**: Standard CSS (responsive layout)

## Development

This frontend is designed to be built and served by the Node.js backend in production.

- **Dev Mode**: In development (devcontainer), it runs via `vite` on a separate port (port 3000).
- **Production**: It is built to `dist/` and served statically by the Express backend on port 5000.
