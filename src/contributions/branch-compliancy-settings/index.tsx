import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as SDK from 'azure-devops-extension-sdk';
import { AzureDevOpsService, UserPermissions } from '../../services';

const BranchCompliancySettings: React.FC = () => {
    const [isLoading, setIsLoading] = React.useState(true);
    const [projectName, setProjectName] = React.useState<string>('');
    const [userPermissions, setUserPermissions] = React.useState<UserPermissions>({
        isProjectCollectionAdmin: false,
        isProjectAdmin: false,
        canManageSettings: false,
        userDisplayName: ''
    });
    const [error, setError] = React.useState<string>('');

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
                setIsLoading(false);
                return;
            }

            // Check user permissions
            const permissions = await checkUserPermissions(user.displayName);
            console.log('initializeComponent: Permissions:', permissions);
            setUserPermissions(permissions);
            
            setIsLoading(false);
        } catch (error) {
            console.error('Error initializing component:', error);
            setError('Failed to initialize. Please refresh the page and try again.');
            setIsLoading(false);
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

    if (isLoading) {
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
                    margin: '0 0 16px 0',
                    color: '#605E5C'
                }}>
                    This is the Branch Compliancy Settings page. You have the necessary permissions to manage these settings.
                </p>
                <p style={{
                    margin: '0',
                    color: '#605E5C',
                    fontSize: '12px'
                }}>
                    Future features will include group management, permission configuration, and branch policy settings.
                </p>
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
