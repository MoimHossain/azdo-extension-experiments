// Type definitions for Azure DevOps VSS SDK
declare global {
  interface Window {
    renderReactApp?: (containerId: string, context: any) => void;
    renderBacklogPanel?: (containerId: string, context: any) => void;
    renderBranchAction?: (containerId: string, context: any) => void;
  }
}

export interface WebContext {
  project?: {
    id: string;
    name: string;
  };
  team?: {
    id: string;
    name: string;
  };
  user?: {
    id: string;
    displayName: string;
    email: string;
  };
  collection?: {
    id: string;
    name: string;
    uri: string;
  };
  account?: {
    id: string;
    name: string;
    uri: string;
  };
  host?: {
    id: string;
    name: string;
    uri: string;
  };
}

export {};
