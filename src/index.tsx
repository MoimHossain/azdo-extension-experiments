import React from 'react';
import ReactDOM from 'react-dom';
import HelloWorld from './HelloWorld';
import { WebContext } from './types';

// Export the render function to be called from the HTML page
window.renderReactApp = function(containerId: string, context: WebContext): void {
    const container = document.getElementById(containerId);
    if (container) {
        // Check if createRoot is available (React 18+)
        const createRoot = (ReactDOM as any).createRoot;
        if (createRoot) {
            // React 18 way
            const root = createRoot(container);
            root.render(<HelloWorld context={context} />);
        } else {
            // React 17 fallback
            ReactDOM.render(<HelloWorld context={context} />, container);
        }
    }
};
