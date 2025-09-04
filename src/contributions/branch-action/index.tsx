import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as SDK from 'azure-devops-extension-sdk';
import BranchAction from './branch-action';

SDK.init().then(() => {
    const container = document.getElementById('root');
    if (container) {
        // Check if createRoot is available (React 18+)
        const createRoot = (ReactDOM as any).createRoot;
        if (createRoot) {
            // React 18 way
            const root = createRoot(container);
            root.render(<BranchAction />);
        } else {
            // React 17 fallback
            ReactDOM.render(<BranchAction />, container);
        }
    }
});
