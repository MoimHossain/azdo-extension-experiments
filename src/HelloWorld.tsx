import React from 'react';
import { WebContext } from './types';

interface HelloWorldProps {
    context?: WebContext;
}

const HelloWorld = ({ context }: HelloWorldProps): JSX.Element => {
    return (
        <div style={{ 
            padding: '20px', 
            backgroundColor: '#f8f9fa', 
            borderRadius: '8px',
            border: '1px solid #dee2e6',
            margin: '10px 0'
        }}>
            <h3 style={{ 
                color: '#0078d4', 
                marginTop: 0,
                fontWeight: 600
            }}>
                🚀 Hello from React + TypeScript in Azure DevOps Extension!
            </h3>
            <p style={{ color: '#323130', marginBottom: '15px' }}>
                This is a TypeScript React component rendering inside your Azure DevOps extension.
            </p>
            
            {context && (
                <div>
                    <h4 style={{ color: '#605e5c', fontSize: '14px', marginBottom: '10px' }}>
                        Current Context Information:
                    </h4>
                    <div style={{ 
                        backgroundColor: 'white',
                        padding: '15px',
                        borderRadius: '4px',
                        border: '1px solid #edebe9'
                    }}>
                        <div><strong>Project:</strong> {context.project?.name || 'N/A'}</div>
                        <div><strong>Team:</strong> {context.team?.name || 'N/A'}</div>
                        <div><strong>User:</strong> {context.user?.displayName || 'N/A'}</div>
                        <div><strong>Collection:</strong> {context.collection?.name || 'N/A'}</div>
                    </div>
                </div>
            )}
            
            <div style={{ marginTop: '15px', fontSize: '12px', color: '#605e5c' }}>
                🎉 Your Azure DevOps extension is now powered by React + TypeScript!
            </div>
        </div>
    );
};

export default HelloWorld;
