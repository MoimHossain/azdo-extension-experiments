import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as SDK from 'azure-devops-extension-sdk';
import { AzureDevOpsService, UserPermissions, RepositoryInfo, BranchPolicyConfig } from '../../services';

const BranchCompliancySettings: React.FC = () => {
    const [isInitializing, setIsInitializing] = React.useState(true);
    const [isLoadingRepositories, setIsLoadingRepositories] = React.useState(false);
    const [projectName, setProjectName] = React.useState<string>('');
    const [userPermissions, setUserPermissions] = React.useState<UserPermissions>({
        isProjectCollectionAdmin: false,
        isProjectAdmin: false,
        canManageSettings: false,
        userDisplayName: ''
    });
    const [error, setError] = React.useState<string>('');
    const [repositories, setRepositories] = React.useState<RepositoryInfo[]>([]);
    const [selectedRepository, setSelectedRepository] = React.useState<string>('');
    const [isApplying, setIsApplying] = React.useState(false);
    const [isClearing, setIsClearing] = React.useState(false);
    const [successMessage, setSuccessMessage] = React.useState<string>('');
    const [policyConfigs, setPolicyConfigs] = React.useState<{ [key: string]: BranchPolicyConfig }>({});

    React.useEffect(() => {
        initializeComponent();
    }, []);

    const initializeComponent = async () => {
        try {
            console.log('initializeComponent: Starting initialization');
            await SDK.init();
            console.log('initializeComponent: SDK initialized');
            
            // Get project information
            const project = await AzureDevOpsService.getProjectAsync();
            console.log('initializeComponent: Project info:', project);
            setProjectName(project?.name || 'Unknown Project');

            // Get current user
            const user = await AzureDevOpsService.getCurrentUserAsync();
            console.log('initializeComponent: User info:', user);
            if (!user) {
                setError('Failed to get user information');
                setIsInitializing(false);
                return;
            }

            // Check user permissions
            const permissions = await checkUserPermissions(user.displayName);
            console.log('initializeComponent: Permissions:', permissions);
            setUserPermissions(permissions);
            
            // Show access status immediately
            setIsInitializing(false);
            
            // If user has permissions, load repositories and configs in the background
            if (permissions.canManageSettings) {
                setIsLoadingRepositories(true);
                await loadRepositoriesAndConfigs();
            }
        } catch (error) {
            console.error('Error initializing component:', error);
            setError('Failed to initialize. Please refresh the page and try again.');
            setIsInitializing(false);
        }
    };

    const loadRepositoriesAndConfigs = async () => {
        try {
            console.log('loadRepositoriesAndConfigs: Starting');
            
            // Get repositories
            const repos = await AzureDevOpsService.getRepositoriesAsync();
            console.log('loadRepositoriesAndConfigs: Repositories:', repos);
            setRepositories(repos);

            // Load policy configs for each repository
            const configs: { [key: string]: BranchPolicyConfig } = {};
            for (const repo of repos) {
                try {
                    const config = await AzureDevOpsService.getBranchPolicyConfigAsync(repo.id);
                    if (config) {
                        config.repositoryName = repo.name; // Update with current name
                        configs[repo.id] = config;
                    }
                } catch (configError) {
                    console.error(`Error loading policy config for repo ${repo.name}:`, configError);
                }
            }
            setPolicyConfigs(configs);
            
            console.log('loadRepositoriesAndConfigs: Policy configs:', configs);
        } catch (error) {
            console.error('Error loading repositories and configs:', error);
            setError('Failed to load repositories. Please check your permissions and network connection.');
        } finally {
            setIsLoadingRepositories(false);
        }
    };

    const checkUserPermissions = async (userDisplayName: string): Promise<UserPermissions> => {
        try {
            console.log('checkUserPermissions: Starting permission check for user:', userDisplayName);
            
            // Check actual admin privileges
            const adminPrivileges = await AzureDevOpsService.hasAdminPrivilegesAsync();
            console.log('checkUserPermissions: Admin privileges result:', adminPrivileges);
            
            // User has access if they are either Project Collection Admin or Project Admin
            const hasAccess = adminPrivileges.hasAnyAdminRights;
            console.log('checkUserPermissions: Final access decision:', hasAccess);
            
            return {
                isProjectCollectionAdmin: adminPrivileges.isProjectCollectionAdmin,
                isProjectAdmin: adminPrivileges.isProjectAdmin,
                canManageSettings: hasAccess,
                userDisplayName: userDisplayName
            };
        } catch (error) {
            console.error('Error checking user permissions:', error);
            return {
                isProjectCollectionAdmin: false,
                isProjectAdmin: false,
                canManageSettings: false,
                userDisplayName: userDisplayName
            };
        }
    };

    const clearMessages = () => {
        setError('');
        setSuccessMessage('');
    };

    const handleApplyPolicy = async () => {
        if (!selectedRepository) {
            setError('Please select a repository first.');
            return;
        }

        clearMessages();
        setIsApplying(true);

        try {
            console.log('handleApplyPolicy: Applying policy to repository:', selectedRepository);
            const success = await AzureDevOpsService.applyBranchFolderPoliciesAsync(selectedRepository);
            
            if (success) {
                setSuccessMessage('Branch folder policy applied successfully! Contributors can now only create branches under features/ and users/ folders. Administrators can create branches under releases/ folder and the main branch.');
                setIsLoadingRepositories(true);
                await loadRepositoriesAndConfigs(); // Refresh the configs
            } else {
                setError('Failed to apply branch folder policy. Please check your permissions and try again.');
            }
        } catch (error) {
            console.error('Error applying policy:', error);
            setError('An error occurred while applying the policy. Please try again.');
        } finally {
            setIsApplying(false);
        }
    };

    const handleClearPolicy = async () => {
        if (!selectedRepository) {
            setError('Please select a repository first.');
            return;
        }

        clearMessages();
        setIsClearing(true);

        try {
            console.log('handleClearPolicy: Clearing policy from repository:', selectedRepository);
            const success = await AzureDevOpsService.clearBranchFolderPoliciesAsync(selectedRepository);
            
            if (success) {
                setSuccessMessage('Branch folder policy cleared successfully! All users now have default branch creation permissions.');
                setIsLoadingRepositories(true);
                await loadRepositoriesAndConfigs(); // Refresh the configs
            } else {
                setError('Failed to clear branch folder policy. Please check your permissions and try again.');
            }
        } catch (error) {
            console.error('Error clearing policy:', error);
            setError('An error occurred while clearing the policy. Please try again.');
        } finally {
            setIsClearing(false);
        }
    };

    const getSelectedRepositoryName = (): string => {
        const repo = repositories.find(r => r.id === selectedRepository);
        return repo ? repo.name : '';
    };

    const getSelectedRepositoryConfig = (): BranchPolicyConfig | null => {
        return selectedRepository ? policyConfigs[selectedRepository] || null : null;
    };

    if (isInitializing) {
        return (
            <div style={{ 
                padding: '20px',
                fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Helvetica, Ubuntu, Arial, sans-serif',
                textAlign: 'center'
            }}>
                <div style={{ fontSize: '16px', color: '#605E5C' }}>Loading...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ 
                padding: '20px',
                fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Helvetica, Ubuntu, Arial, sans-serif'
            }}>
                <h1 style={{
                    fontSize: '24px',
                    fontWeight: '600',
                    margin: '0 0 16px 0',
                    color: '#323130'
                }}>
                    Branch Compliancy Settings
                </h1>
                <div style={{
                    backgroundColor: '#FDEBEE',
                    border: '1px solid #D13438',
                    borderRadius: '4px',
                    padding: '16px',
                    color: '#D13438'
                }}>
                    <h3 style={{ margin: '0 0 8px 0' }}>⚠️ Error</h3>
                    <p style={{ margin: '0' }}>{error}</p>
                </div>
            </div>
        );
    }

    if (!userPermissions.canManageSettings) {
        return (
            <div style={{ 
                padding: '20px',
                fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Helvetica, Ubuntu, Arial, sans-serif'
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
                    margin: '0 0 24px 0',
                    color: '#605E5C',
                    fontSize: '14px'
                }}>
                    Project: <strong>{projectName}</strong>
                </p>
                
                <div style={{
                    backgroundColor: '#FFF4CE',
                    border: '1px solid #F7DF1E',
                    borderRadius: '4px',
                    padding: '16px'
                }}>
                    <h3 style={{
                        margin: '0 0 8px 0',
                        color: '#323130',
                        fontSize: '16px'
                    }}>
                        🔒 Access Denied
                    </h3>
                    <p style={{
                        margin: '0 0 8px 0',
                        color: '#605E5C'
                    }}>
                        Hello <strong>{userPermissions.userDisplayName}</strong>, you don't have sufficient permissions to manage branch compliancy settings.
                    </p>
                    <p style={{
                        margin: '0',
                        color: '#605E5C'
                    }}>
                        Access is restricted to members of the <strong>Project Collection Administrators</strong> group or <strong>Project Administrators</strong> group for this project.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <>
            <style>
                {`
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `}
            </style>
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
                backgroundColor: '#E8F5E8',
                border: '1px solid #4CAF50',
                borderRadius: '4px',
                padding: '16px',
                marginBottom: '20px'
            }}>
                <h3 style={{
                    margin: '0 0 8px 0',
                    color: '#323130',
                    fontSize: '16px'
                }}>
                    ✅ Access Granted
                </h3>
                <p style={{
                    margin: '0 0 8px 0',
                    color: '#605E5C'
                }}>
                    Welcome <strong>{userPermissions.userDisplayName}</strong>! You have administrative privileges.
                </p>
                <p style={{
                    margin: '0',
                    color: '#605E5C',
                    fontSize: '12px'
                }}>
                    {userPermissions.isProjectCollectionAdmin && userPermissions.isProjectAdmin 
                        ? "You are both a Project Collection Administrator and Project Administrator."
                        : userPermissions.isProjectCollectionAdmin 
                        ? "You are a Project Collection Administrator."
                        : "You are a Project Administrator for this project."}
                </p>
            </div>

            {/* Repository Selection */}
            <div style={{
                backgroundColor: '#F8F8F8',
                border: '1px solid #EDEBE9',
                borderRadius: '4px',
                padding: '20px',
                marginBottom: '20px'
            }}>
                <h2 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: '0 0 16px 0',
                    color: '#323130'
                }}>
                    Branch Folder Policy Management
                </h2>
                
                <p style={{
                    margin: '0 0 16px 0',
                    color: '#605E5C',
                    fontSize: '14px'
                }}>
                    Apply branch folder policies to enforce organized branch creation. This will:
                </p>
                
                <ul style={{
                    margin: '0 0 16px 0',
                    paddingLeft: '20px',
                    color: '#605E5C',
                    fontSize: '14px'
                }}>
                    <li>Prevent creating branches at the repository root</li>
                    <li>Allow all users to create branches under <code>features/</code> and <code>users/</code> folders</li>
                    <li>Allow only administrators to create branches under <code>releases/</code> folder</li>
                    <li>Allow only administrators to create the <code>main</code> branch</li>
                </ul>

                <div style={{ marginBottom: '16px' }}>
                    <label style={{
                        display: 'block',
                        marginBottom: '8px',
                        fontWeight: '600',
                        color: '#323130'
                    }}>
                        Select Repository:
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <select
                            value={selectedRepository}
                            onChange={(e) => setSelectedRepository(e.target.value)}
                            style={{
                                width: '100%',
                                maxWidth: '400px',
                                padding: '8px 12px',
                                border: '1px solid #C8C6C4',
                                borderRadius: '4px',
                                fontSize: '14px',
                                backgroundColor: '#FFFFFF'
                            }}
                            disabled={isApplying || isClearing || isLoadingRepositories}
                        >
                            <option value="">
                                {isLoadingRepositories ? "-- Loading repositories..." : "-- Select a repository --"}
                            </option>
                            {repositories.map(repo => (
                                <option key={repo.id} value={repo.id}>
                                    {repo.name}
                                </option>
                            ))}
                        </select>
                        {isLoadingRepositories && (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                color: '#605E5C',
                                fontSize: '14px'
                            }}>
                                <div style={{
                                    width: '16px',
                                    height: '16px',
                                    border: '2px solid #C8C6C4',
                                    borderTop: '2px solid #0078D4',
                                    borderRadius: '50%',
                                    animation: 'spin 1s linear infinite'
                                }}></div>
                                <span>Loading repositories...</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Current Policy Status */}
                {selectedRepository && (
                    <div style={{
                        backgroundColor: getSelectedRepositoryConfig()?.applied ? '#E8F5E8' : '#FFF4CE',
                        border: `1px solid ${getSelectedRepositoryConfig()?.applied ? '#4CAF50' : '#F7DF1E'}`,
                        borderRadius: '4px',
                        padding: '12px',
                        marginBottom: '16px'
                    }}>
                        <p style={{
                            margin: '0',
                            fontWeight: '600',
                            color: '#323130',
                            fontSize: '14px'
                        }}>
                            Current Status: {getSelectedRepositoryConfig()?.applied ? '✅ Policy Applied' : '⚠️ No Policy Applied'}
                        </p>
                        {getSelectedRepositoryConfig()?.applied && (
                            <p style={{
                                margin: '4px 0 0 0',
                                color: '#605E5C',
                                fontSize: '12px'
                            }}>
                                Applied on {getSelectedRepositoryConfig()?.appliedDate?.toLocaleDateString()} 
                                {getSelectedRepositoryConfig()?.appliedByUser && ` by ${getSelectedRepositoryConfig()?.appliedByUser}`}
                            </p>
                        )}
                    </div>
                )}

                {/* Action Buttons */}
                <div style={{ 
                    display: 'flex', 
                    gap: '12px',
                    alignItems: 'center'
                }}>
                    <button
                        onClick={handleApplyPolicy}
                        disabled={!selectedRepository || isApplying || isClearing}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: (!selectedRepository || isApplying || isClearing) ? '#C8C6C4' : '#0078D4',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: (!selectedRepository || isApplying || isClearing) ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        {isApplying ? '⏳ Applying...' : '🔒 Apply Policy'}
                    </button>

                    <button
                        onClick={handleClearPolicy}
                        disabled={!selectedRepository || isApplying || isClearing}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: (!selectedRepository || isApplying || isClearing) ? '#C8C6C4' : '#D13438',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: (!selectedRepository || isApplying || isClearing) ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        {isClearing ? '⏳ Clearing...' : '🔓 Clear Policy'}
                    </button>
                </div>

                {/* Loading indicator */}
                {(isApplying || isClearing) && (
                    <div style={{
                        marginTop: '16px',
                        padding: '12px',
                        backgroundColor: '#F3F2F1',
                        border: '1px solid #EDEBE9',
                        borderRadius: '4px',
                        color: '#605E5C',
                        fontSize: '14px'
                    }}>
                        ⏳ {isApplying ? 'Applying branch folder policy...' : 'Clearing branch folder policy...'} This may take a few moments.
                    </div>
                )}
            </div>

            {/* Success Message */}
            {successMessage && (
                <div style={{
                    backgroundColor: '#E8F5E8',
                    border: '1px solid #4CAF50',
                    borderRadius: '4px',
                    padding: '16px',
                    marginBottom: '20px'
                }}>
                    <h3 style={{ margin: '0 0 8px 0', color: '#323130', fontSize: '16px' }}>
                        ✅ Success
                    </h3>
                    <p style={{ margin: '0', color: '#605E5C' }}>
                        {successMessage}
                    </p>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div style={{
                    backgroundColor: '#FDEBEE',
                    border: '1px solid #D13438',
                    borderRadius: '4px',
                    padding: '16px',
                    marginBottom: '20px'
                }}>
                    <h3 style={{ margin: '0 0 8px 0', color: '#D13438', fontSize: '16px' }}>
                        ⚠️ Error
                    </h3>
                    <p style={{ margin: '0', color: '#D13438' }}>
                        {error}
                    </p>
                </div>
            )}

            {/* Information Section */}
            <div style={{
                backgroundColor: '#F3F2F1',
                border: '1px solid #EDEBE9',
                borderRadius: '4px',
                padding: '16px'
            }}>
                <h3 style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    margin: '0 0 8px 0',
                    color: '#323130'
                }}>
                    ℹ️ About Branch Folder Policies
                </h3>
                <div style={{
                    color: '#605E5C',
                    fontSize: '14px',
                    lineHeight: '20px'
                }}>
                    <p style={{ margin: '0 0 8px 0' }}>
                        Branch folder policies help organize your repository by enforcing a structured approach to branch creation:
                    </p>
                    <ul style={{ margin: '0 0 8px 0', paddingLeft: '20px' }}>
                        <li><strong>features/</strong> - For new feature development (all users)</li>
                        <li><strong>users/</strong> - For personal/experimental branches (all users)</li>
                        <li><strong>releases/</strong> - For release preparation (administrators only)</li>
                        <li><strong>main</strong> - Primary branch (administrators only)</li>
                    </ul>
                    <p style={{ margin: '0' }}>
                        <strong>Note:</strong> This configuration stores policy status locally. 
                        The actual permissions are applied to Azure DevOps and will persist across sessions.
                    </p>
                </div>
            </div>
            </div>
        </>
    );
};

// Initialize the component
const init = () => {
    ReactDOM.render(<BranchCompliancySettings />, document.getElementById('root'));
};

// Start the application
init();
