import React from 'react';
import ReactDOM from 'react-dom';
import HelloWorld from './HelloWorld';

// Export the render function to be called from the HTML page
window.renderReactApp = function(containerId, context) {
    const container = document.getElementById(containerId);
    if (container) {
        const root = ReactDOM.createRoot ? ReactDOM.createRoot(container) : null;
        
        if (root) {
            // React 18 way
            root.render(<HelloWorld context={context} />);
        } else {
            // React 17 fallback
            ReactDOM.render(<HelloWorld context={context} />, container);
        }
    }
};
