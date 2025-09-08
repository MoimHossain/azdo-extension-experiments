import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as SDK from 'azure-devops-extension-sdk';

const BranchCompliancySettings: React.FC = () => {
    const [isLoading, setIsLoading] = React.useState(true);
    const [projectName, setProjectName] = React.useState<string>('');

    React.useEffect(() => {
        // Initialize Azure DevOps SDK
        SDK.init().then(() => {
            try {
                const webContext = SDK.getWebContext();
                setProjectName(webContext.project?.name || 'Unknown Project');
                setIsLoading(false);
            } catch (error) {
                console.error('Error initializing SDK:', error);
                setIsLoading(false);
            }
        });
    }, []);

    if (isLoading) {
        return (
            <div style={{ 
                padding: '20px',
                fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Helvetica, Ubuntu, Arial, sans-serif'
            }}>
                <div>Loading...</div>
            </div>
        );
    }

    return (
        <div style={{ 
            padding: '20px',
            fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Helvetica, Ubuntu, Arial, sans-serif',
            fontSize: '14px',
            lineHeight: '20px'
        }}>
            <div style={{
                marginBottom: '24px',
                borderBottom: '1px solid #EDEBE9',
                paddingBottom: '16px'
            }}>
                <h1 style={{
                    fontSize: '24px',
                    fontWeight: '600',
                    margin: '0 0 8px 0',
                    color: '#323130'
                }}>
                    Branch Compliancy Settings
                </h1>
                <p style={{
                    margin: '0',
                    color: '#605E5C',
                    fontSize: '14px'
                }}>
                    Configure branch creation and management policies for project: <strong>{projectName}</strong>
                </p>
            </div>

            <div style={{
                backgroundColor: '#F8F8F8',
                border: '1px solid #EDEBE9',
                borderRadius: '4px',
                padding: '16px',
                textAlign: 'center'
            }}>
                <h2 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: '0 0 8px 0',
                    color: '#323130'
                }}>
                    Hello World! 🌍
                </h2>
                <p style={{
                    margin: '0',
                    color: '#605E5C'
                }}>
                    This is the Branch Compliancy Settings page. Future features will include:
                </p>
                <ul style={{
                    textAlign: 'left',
                    marginTop: '16px',
                    color: '#605E5C'
                }}>
                    <li>Configure folder-based branch creation policies</li>
                    <li>Set permissions for different user groups</li>
                    <li>Manage branch naming conventions</li>
                    <li>Define release branch restrictions</li>
                </ul>
            </div>
        </div>
    );
};

// Initialize the component
const init = () => {
    ReactDOM.render(<BranchCompliancySettings />, document.getElementById('root'));
};

// Start the application
init();
