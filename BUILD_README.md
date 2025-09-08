# React + TypeScript Integration Setup

This project now includes React with TypeScript integration for the Azure DevOps extension.

## Build Process

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the React app:**
   ```bash
   npm run build
   ```

3. **Development mode (with watch):**
   ```bash
   npm run watch
   ```

4. **Type checking:**
   ```bash
   npm run type-check
   npm run type-check:watch  # for continuous type checking
   ```

## Packaging & Versioning

### 🚀 **One-Command Packaging (Recommended)**
- **`npm run pack`** - Complete workflow with patch increment
- **`npm run pack:minor`** - Complete workflow with minor increment  
- **`npm run pack:major`** - Complete workflow with major increment

Each "pack" command performs the complete workflow:
1. **Type checking** - Ensures no TypeScript errors
2. **Version increment** - Updates version in `vss-extension.json`
3. **Clean** - Removes old `.vsix` files
4. **Build** - Compiles TypeScript/React to production bundle
5. **Package** - Creates new `.vsix` extension file

### Manual Version Control
- **Clean old packages:** `npm run clean`
- **Increment version manually:**
  - `npm run version:patch` - 0.1.3 → 0.1.4
  - `npm run version:minor` - 0.1.3 → 0.2.0
  - `npm run version:major` - 0.1.3 → 1.0.0

### Alternative Automated Packaging
- **Package with patch increment:** `npm run package:patch`
- **Package with minor increment:** `npm run package:minor`
- **Package with major increment:** `npm run package:major`

### Manual Packaging
```bash
npm run package  # Without version increment
```

## File Structure

- `src/` - TypeScript React source files
  - `contributions/branch-action/` - Branch creation action component
    - `index.tsx` - Entry point for branch action dialog
    - `branch-action.tsx` - React component for branch creation
    - `index.html` - HTML page for branch action
  - `contributions/compliant-branch/` - Compliant branch creation component
    - `index.tsx` - Entry point for compliant branch creation
    - `index.html` - HTML page for compliant branch creation
  - `contributions/branch-compliancy-settings/` - **NEW** Project settings page
    - `index.tsx` - Entry point for branch compliancy settings
    - `index.html` - HTML page for project settings integration
  - `types.ts` - TypeScript type definitions for Azure DevOps context
- `scripts/` - Build automation scripts
  - `increment-version.js` - Automatic version management
  - `clean-vsix.js` - Clean up old package files
- `dist/` - Built JavaScript bundle
- `context.html` - Modified to include React and render the component
- `tsconfig.json` - TypeScript configuration
- `webpack.config.js` - Updated to handle TypeScript files

## Extension Contributions

This extension provides the following contributions to Azure DevOps:

1. **Branch Action Menu** (`mh.repository.branch.action`)
   - Adds "New Compliant Branch" action to repository source item menu
   - Provides guided branch creation with naming conventions

2. **Branch Compliancy Settings Page** (`mh-branch-compliancy-settings-hub`) - **NEW**
   - Accessible from Project Settings → Branch Compliancy Settings
   - Currently displays a "Hello World" placeholder
   - Future functionality will include:
     - Configure folder-based branch creation policies
     - Set permissions for different user groups
     - Manage branch naming conventions
     - Define release branch restrictions

## TypeScript Features

- **Type Safety:** Full TypeScript support with type checking
- **Azure DevOps Context Types:** Proper typing for the context object
- **React Component Types:** Strongly typed React components
- **Build Integration:** Seamless TypeScript compilation through Babel

## Technologies Used

- **React 18** - UI framework
- **TypeScript** - Type safety and better development experience
- **Webpack + Babel** - Build toolchain with TypeScript support
- **Azure DevOps VSS SDK** - Extension integration

## How it Works

1. The `context.html` loads React from CDN and includes the built bundle
2. When VSS is ready, it calls `window.renderReactApp()` to render the React component
3. The React component receives the strongly-typed Azure DevOps context as props
4. TypeScript provides compile-time type checking and IntelliSense support

## Customization

Edit `src/HelloWorld.tsx` to customize the React component. Add new types in `src/types.ts` for additional Azure DevOps objects you need to work with.

## 📋 **Quick Usage:**

```bash
# Most common - complete fresh build with patch increment
npm run pack

# For new features - complete fresh build with minor increment
npm run pack:minor

# For breaking changes - complete fresh build with major increment
npm run pack:major

# Legacy commands (still available but skip type checking)
npm run package:patch
npm run package:minor
npm run package:major
```
