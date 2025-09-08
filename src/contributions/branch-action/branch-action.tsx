import * as React from 'react';
import * as SDK from 'azure-devops-extension-sdk';
import { useState, useEffect } from 'react';

interface BranchCreationData {
    branchType: 'release' | 'feature' | 'developer';
    branchName: string;
    fullBranchName: string;
    userAlias: string;
    projectId: string;
    repositoryName: string;
}

const Container = () => {
    const [branchType, setBranchType] = useState<'release' | 'feature' | 'developer'>('release');
    const [branchName, setBranchName] = useState<string>('');
    const [userAlias, setUserAlias] = useState<string>('');
    const [projectId, setProjectId] = useState<string>('');
    const [repositoryName, setRepositoryName] = useState<string>('');
    const [isOkEnabled, setIsOkEnabled] = useState<boolean>(false);

    useEffect(() => {
        // Initialize Azure DevOps SDK
        SDK.init().then(async () => {
            try {
                // Get context information
                const webContext = SDK.getWebContext();
                
                setProjectId(webContext.project?.id || '');
                setRepositoryName(webContext.project?.name || 'repository');
                
                // Get user information using SDK.getUser()
                try {
                    const userObject = SDK.getUser();
                    if (userObject && userObject.displayName) {
                        // Create user alias from displayName by removing spaces and special characters
                        const alias = userObject.displayName
                            .toLowerCase()
                            .replace(/[^a-zA-Z0-9]/g, '')
                            .substring(0, 20); // Limit length
                        setUserAlias(alias || 'developer');
                    } else {
                        setUserAlias('developer');
                    }
                } catch (error) {
                    console.log('Could not get user information, using fallback alias');
                    setUserAlias('developer');
                }
                
            } catch (error) {
                console.error('Error initializing context:', error);
                setUserAlias('developer');
                setRepositoryName('repository');
            }
        });
    }, []);

    useEffect(() => {
        // Enable OK button when we have valid input
        let isValid = false;
        
        // All branch types now require a branch name
        isValid = branchName.trim().length > 0;
        
        setIsOkEnabled(isValid);
    }, [branchType, branchName, userAlias]);

    const getFullBranchName = (): string => {
        switch (branchType) {
            case 'release':
                return branchName.trim() ? `release/${branchName.trim()}` : '';
            case 'feature':
                return branchName.trim() ? `features/${branchName.trim()}` : '';
            case 'developer':
                return branchName.trim() && userAlias ? `${userAlias}/${branchName.trim()}` : '';
            default:
                return '';
        }
    };

    const handleOkClick = () => {
        const data: BranchCreationData = {
            branchType,
            branchName: branchName.trim(),
            fullBranchName: getFullBranchName(),
            userAlias,
            projectId,
            repositoryName
        };

        console.log('Branch Creation Data:', JSON.stringify(data, null, 2));
        
        // Show a more user-friendly message
        const message = `Branch creation data:\n\n` +
            `Repository: ${data.repositoryName}\n` +
            `Project ID: ${data.projectId}\n` +
            `Branch Type: ${data.branchType}\n` +
            `Full Branch Name: ${data.fullBranchName}\n` +
            `User Alias: ${data.userAlias}\n\n` +
            `Check the browser console for the full JSON data.`;
        
        alert(message);
        
        // TODO: Implement actual branch creation logic here
        // This would typically involve calling Azure DevOps REST APIs
    };

    const handleCancelClick = () => {
        // Close the dialog or navigate back
        console.log('Dialog cancelled');
    };

    const cleanBranchName = (value: string): string => {
        // Remove special characters and spaces, replace with hyphens
        // Allow letters, numbers, hyphens, and underscores
        return value
            .toLowerCase()
            .replace(/[^a-zA-Z0-9\-_]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '')
            .substring(0, 50); // Limit length to 50 characters
    };

    const handleBranchNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const cleaned = cleanBranchName(e.target.value);
        setBranchName(cleaned);
    };

    return (
        <div style={{ 
            padding: '16px 24px', 
            maxWidth: '500px',
            fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Helvetica, Ubuntu, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"',
            fontSize: '14px',
            lineHeight: '20px',
            minHeight: '400px',
            display: 'flex',
            flexDirection: 'column'
        }}>
            
            <div style={{ flex: '1' }}>
                <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ 
                        margin: '0 0 16px 0', 
                        fontSize: '16px', 
                        fontWeight: '600',
                        color: '#323130'
                    }}>Select Branch Type:</h3>
                    
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ 
                            display: 'flex', 
                            alignItems: 'flex-start', 
                            cursor: 'pointer',
                            padding: '8px 0'
                        }}>
                            <input
                                type="radio"
                                name="branchType"
                                value="release"
                                checked={branchType === 'release'}
                                onChange={(e) => setBranchType(e.target.value as 'release')}
                                style={{ 
                                    marginRight: '8px', 
                                    marginTop: '2px',
                                    transform: 'scale(1.1)'
                                }}
                            />
                            <div>
                                <div style={{ 
                                    fontWeight: '600', 
                                    color: '#323130',
                                    marginBottom: '4px'
                                }}>Release Branch</div>
                                <div style={{ 
                                    fontSize: '12px', 
                                    color: '#605E5C', 
                                    lineHeight: '16px'
                                }}>
                                    Create a release branch for releasing the product. This branch will contain
                                    stable code ready for production deployment.
                                </div>
                            </div>
                        </label>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ 
                            display: 'flex', 
                            alignItems: 'flex-start', 
                            cursor: 'pointer',
                            padding: '8px 0'
                        }}>
                            <input
                                type="radio"
                                name="branchType"
                                value="feature"
                                checked={branchType === 'feature'}
                                onChange={(e) => setBranchType(e.target.value as 'feature')}
                                style={{ 
                                    marginRight: '8px', 
                                    marginTop: '2px',
                                    transform: 'scale(1.1)'
                                }}
                            />
                            <div>
                                <div style={{ 
                                    fontWeight: '600', 
                                    color: '#323130',
                                    marginBottom: '4px'
                                }}>Feature Branch</div>
                                <div style={{ 
                                    fontSize: '12px', 
                                    color: '#605E5C', 
                                    lineHeight: '16px'
                                }}>
                                    Create a feature branch for developing a specific feature or enhancement.
                                    This branch will be merged back to main after feature completion.
                                </div>
                            </div>
                        </label>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ 
                            display: 'flex', 
                            alignItems: 'flex-start', 
                            cursor: 'pointer',
                            padding: '8px 0'
                        }}>
                            <input
                                type="radio"
                                name="branchType"
                                value="developer"
                                checked={branchType === 'developer'}
                                onChange={(e) => setBranchType(e.target.value as 'developer')}
                                style={{ 
                                    marginRight: '8px', 
                                    marginTop: '2px',
                                    transform: 'scale(1.1)'
                                }}
                            />
                            <div>
                                <div style={{ 
                                    fontWeight: '600', 
                                    color: '#323130',
                                    marginBottom: '4px'
                                }}>Developer Branch</div>
                                <div style={{ 
                                    fontSize: '12px', 
                                    color: '#605E5C', 
                                    lineHeight: '16px'
                                }}>
                                    Create a personal development branch using your alias ({userAlias}).
                                    This branch is for experimental or personal development work.
                                </div>
                            </div>
                        </label>
                    </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ 
                        display: 'block', 
                        marginBottom: '8px', 
                        fontWeight: '600',
                        color: '#323130'
                    }}>
                        Branch Name:
                    </label>
                    <input
                        type="text"
                        value={branchName}
                        onChange={handleBranchNameChange}
                        placeholder={`Enter ${branchType} branch name`}
                        style={{
                            width: '100%',
                            padding: '8px 12px',
                            border: '1px solid #D1D1D1',
                            borderRadius: '2px',
                            fontSize: '14px',
                            fontFamily: 'inherit',
                            outline: 'none',
                            backgroundColor: '#FFFFFF',
                            transition: 'border-color 0.15s ease-in-out',
                            boxSizing: 'border-box'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#0078D4'}
                        onBlur={(e) => e.target.style.borderColor = '#D1D1D1'}
                    />
                    <div style={{ 
                        fontSize: '12px', 
                        color: '#605E5C', 
                        marginTop: '4px',
                        lineHeight: '16px'
                    }}>
                        Only letters, numbers, hyphens, and underscores are allowed. 
                        Special characters will be converted to hyphens.
                    </div>
                </div>

                <div style={{ 
                    marginBottom: '24px', 
                    padding: '12px', 
                    backgroundColor: '#F8F8F8', 
                    borderRadius: '2px',
                    border: '1px solid #EDEBE9'
                }}>
                    <label style={{ 
                        display: 'block', 
                        marginBottom: '8px', 
                        fontWeight: '600',
                        color: '#323130'
                    }}>
                        Full Branch Name Preview:
                    </label>
                    <div style={{ 
                        fontFamily: '"SF Mono", Monaco, Inconsolata, "Roboto Mono", "Segoe UI Mono", "Courier New", monospace', 
                        fontSize: '13px', 
                        color: getFullBranchName() ? '#323130' : '#A19F9D',
                        padding: '4px 8px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #EDEBE9',
                        borderRadius: '2px',
                        minHeight: '20px',
                        lineHeight: '20px'
                    }}>
                        {getFullBranchName() || 'Enter branch details above to see preview'}
                    </div>
                </div>
            </div>

            <div style={{ 
                display: 'flex', 
                justifyContent: 'flex-end', 
                gap: '8px',
                borderTop: '1px solid #EDEBE9',
                paddingTop: '16px',
                marginTop: 'auto'
            }}>
                <button
                    onClick={handleOkClick}
                    disabled={!isOkEnabled}
                    style={{
                        padding: '6px 16px',
                        border: '1px solid #0078D4',
                        borderRadius: '2px',
                        backgroundColor: isOkEnabled ? '#0078D4' : '#F3F2F1',
                        color: isOkEnabled ? '#FFFFFF' : '#A19F9D',
                        cursor: isOkEnabled ? 'pointer' : 'not-allowed',
                        fontSize: '14px',
                        fontFamily: 'inherit',
                        minWidth: '80px',
                        height: '32px'
                    }}
                >
                    OK
                </button>
                <button
                    onClick={handleCancelClick}
                    style={{
                        padding: '6px 16px',
                        border: '1px solid #D1D1D1',
                        borderRadius: '2px',
                        backgroundColor: '#FFFFFF',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontFamily: 'inherit',
                        color: '#323130',
                        minWidth: '80px',
                        height: '32px'
                    }}
                >
                    Cancel
                </button>
            </div>
        </div>
    );
};

export default Container;
 