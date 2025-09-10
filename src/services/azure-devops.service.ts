import * as SDK from 'azure-devops-extension-sdk';
import { getClient } from 'azure-devops-extension-api';
import { CommonServiceIds, IProjectPageService } from 'azure-devops-extension-api';
import { GraphRestClient } from 'azure-devops-extension-api/Graph';
import { GitRestClient } from 'azure-devops-extension-api/Git';
import { UserInfo, ProjectInfo, AdminPrivileges, AzureDevOpsGroup, IOrganizationContext, RepositoryInfo, BranchPolicyConfig, SecurityACL, SecurityACE } from './types';

/**
 * Azure DevOps service for handling organization, project, and user operations
 */
export class AzureDevOpsService {
    
    /**
     * Get organization context using host and extension context
     */
    public static getOrganizationContext(): IOrganizationContext | null {
        try {
            const hostContext = SDK.getHost();
            const extensionContext = SDK.getExtensionContext();
            
            console.log('getOrganizationContext: Host context:', hostContext);
            console.log('getOrganizationContext: Extension context:', extensionContext);
            
            return {
                extensionContext: extensionContext,
                hostContext: hostContext
            };
        } catch (error) {
            console.error('Error getting organization context:', error);
            return null;
        }
    }

    /**
     * Get the current project information
     */
    public static async getProjectAsync(): Promise<ProjectInfo | null> {
        try {
            const webContext = SDK.getWebContext();
            if (webContext.project) {
                return {
                    name: webContext.project.name,
                    id: webContext.project.id
                };
            }
            return null;
        } catch (error) {
            console.error('Error getting project information:', error);
            return null;
        }
    }

    /**
     * Get the organization name from the host context
     */
    public static async getOrgNameAsync(): Promise<string | null> {
        try {
            const hostContext = SDK.getHost();
            console.log('getOrgNameAsync: Host context:', hostContext);
            
            // Get organization name from host context
            if (hostContext && hostContext.name) {
                console.log('getOrgNameAsync: Using host name:', hostContext.name);
                return hostContext.name;
            }
            
            console.error('getOrgNameAsync: Host context or name is null');
            return null;
        } catch (error) {
            console.error('Error getting organization name:', error);
            return null;
        }
    }

    /**
     * Get the current user information
     */
    public static async getCurrentUserAsync(): Promise<UserInfo | null> {
        try {
            const user = SDK.getUser();
            return {
                id: user.id,
                displayName: user.displayName || user.name || 'Unknown User',
                name: user.name || 'Unknown User'
            };
        } catch (error) {
            console.error('Error getting current user:', error);
            return null;
        }
    }

    /**
     * Get the organization URL for API calls using host context
     */
    public static async getOrganizationUrlAsync(): Promise<string | null> {
        try {
            const orgName = await this.getOrgNameAsync();
            if (orgName) {
                const url = `https://dev.azure.com/${orgName}`;
                console.log('getOrganizationUrlAsync: URL:', url);
                return url;
            }
            
            console.error('getOrganizationUrlAsync: Could not get organization name');
            return null;
        } catch (error) {
            console.error('Error getting organization URL:', error);
            return null;
        }
    }

    /**
     * Get access token for API calls using the SDK
     */
    /**
     * Get the current user's subject descriptor using SDK user info directly
     */
    public static async getCurrentUserSubjectDescriptorAsync(): Promise<string | null> {
        try {
            console.log('getCurrentUserSubjectDescriptorAsync: Starting');
            
            const user = SDK.getUser();
            console.log('getCurrentUserSubjectDescriptorAsync: SDK user:', user);
            
            if (user && user.descriptor) {
                console.log('getCurrentUserSubjectDescriptorAsync: Using user descriptor directly:', user.descriptor);
                return user.descriptor;
            }
            
            console.error('getCurrentUserSubjectDescriptorAsync: No user descriptor found');
            return null;
        } catch (error) {
            console.error('Error getting current user subject descriptor:', error);
            return null;
        }
    }

    /**
     * Search for identities (groups) using Azure DevOps Graph API
     */
    public static async searchIdentities(filter: string): Promise<any[]> {
        try {
            console.log('searchIdentities: Searching for:', filter);
            
            const orgName = await this.getOrgNameAsync();
            
            if (!orgName) {
                console.error('searchIdentities: Missing org name');
                return [];
            }

            // Get the access token from the SDK
            const accessToken = await SDK.getAccessToken();

            // Try using the Graph API groups endpoint
            const apiUrl = `https://vssps.dev.azure.com/${orgName}/_apis/graph/groups?api-version=7.1-preview.1`;
            console.log('searchIdentities: Graph API URL:', apiUrl);

            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                }
            });

            if (!response.ok) {
                console.error('searchIdentities: Graph API response not ok:', response.status, response.statusText);
                return [];
            }

            const result = await response.json();
            console.log('searchIdentities: Graph API result:', result);

            // Filter groups by the search filter if provided
            const groups = result.value || [];
            const filteredGroups = filter 
                ? groups.filter((group: any) => 
                    group.displayName?.toLowerCase().includes(filter.toLowerCase()) ||
                    group.principalName?.toLowerCase().includes(filter.toLowerCase())
                  )
                : groups;

            console.log('searchIdentities: Filtered groups:', filteredGroups.length);
            return filteredGroups || [];
            
        } catch (error) {
            console.error('Error searching identities:', error);
            return [];
        }
    }

    /**
     * Get group descriptor by display name
            const groups = result.value || [];
            const filteredGroups = filter 
                ? groups.filter((group: any) => 
                    group.displayName?.toLowerCase().includes(filter.toLowerCase()) ||
                    group.principalName?.toLowerCase().includes(filter.toLowerCase())
                  )
                : groups;

            console.log('searchIdentities: Found filtered groups:', filteredGroups);
            return filteredGroups;
        } catch (error) {
            console.error('Error searching identities:', error);
            return [];
        }
    }

    /**
     * Get group descriptor by display name using proper identity search
     */
    /**
     * Convert descriptor to the format used by Azure DevOps UI API calls
     * Azure DevOps UI uses: Microsoft.TeamFoundation.Identity;{SID}
     * Our API returns: vssgp.{encoded} or other formats
     */
    private static convertToTfsIdentityDescriptor(descriptor: string, sid?: string): string {
        // If we have an SID, use the Microsoft.TeamFoundation.Identity format
        if (sid) {
            return `Microsoft.TeamFoundation.Identity;${sid}`;
        }
        
        // Otherwise, return the descriptor as-is (it might already be in the correct format)
        return descriptor;
    }

    public static async getGroupDescriptorByNameAsync(displayName: string): Promise<string | null> {
        try {
            console.log('getGroupDescriptorByNameAsync: Looking for group:', displayName);
            
            // Search for the group using the identity search API
            const identities = await this.searchIdentities(displayName);
            
            if (!identities || identities.length === 0) {
                console.log('getGroupDescriptorByNameAsync: No groups found for:', displayName);
                return null;
            }

            console.log('getGroupDescriptorByNameAsync: Found identities:', identities.map((id: any) => ({
                displayName: id.displayName,
                providerDisplayName: id.providerDisplayName,
                principalName: id.principalName,
                subjectKind: id.subjectKind
            })));

            // Find exact match by display name, provider display name, or principal name
            const exactMatch = identities.find((identity: any) => 
                identity.displayName === displayName ||
                identity.providerDisplayName === displayName ||
                identity.principalName === displayName
            );

            if (exactMatch) {
                console.log('getGroupDescriptorByNameAsync: Found exact match:', exactMatch);
                // Use the original descriptor format from the API
                const descriptor = exactMatch.descriptor || exactMatch.id;
                console.log('getGroupDescriptorByNameAsync: Using descriptor:', descriptor);
                return descriptor;
            }

            // Try partial matching for common group names
            if (displayName.includes('Contributors')) {
                const contributorsMatch = identities.find((identity: any) => 
                    identity.displayName?.includes('Contributors') ||
                    identity.providerDisplayName?.includes('Contributors') ||
                    identity.principalName?.includes('Contributors')
                );
                
                if (contributorsMatch) {
                    console.log('getGroupDescriptorByNameAsync: Found contributors match:', contributorsMatch);
                    const descriptor = contributorsMatch.descriptor || contributorsMatch.id;
                    console.log('getGroupDescriptorByNameAsync: Using contributors descriptor:', descriptor);
                    return descriptor;
                }
            }

            // Try partial matching for project administrators
            if (displayName.includes('Project Administrators')) {
                const projectAdminMatch = identities.find((identity: any) => 
                    identity.displayName?.includes('Project Administrators') ||
                    identity.providerDisplayName?.includes('Project Administrators') ||
                    identity.principalName?.includes('Project Administrators')
                );
                
                if (projectAdminMatch) {
                    console.log('getGroupDescriptorByNameAsync: Found project admin match:', projectAdminMatch);
                    const descriptor = projectAdminMatch.descriptor || projectAdminMatch.id;
                    console.log('getGroupDescriptorByNameAsync: Using project admin descriptor:', descriptor);
                    return descriptor;
                }
            }

            console.log('getGroupDescriptorByNameAsync: No matching group found for:', displayName);
            return null;
        } catch (error) {
            console.error('Error getting group descriptor:', error);
            return null;
        }
    }

    /**
     * Get all groups in the organization using Identity search API
     */
    public static async getGroupsAsync(): Promise<AzureDevOpsGroup[] | null> {
        try {
            console.log('getGroupsAsync: Starting');
            
            // Search for all groups using a broad filter
            const identities = await this.searchIdentities('');
            
            if (!identities) {
                console.log('getGroupsAsync: No identities found');
                return [];
            }

            // Convert to our group format
            const groups: AzureDevOpsGroup[] = identities.map((identity: any) => ({
                descriptor: identity.descriptor || identity.id,
                displayName: identity.displayName || identity.providerDisplayName || 'Unknown Group',
                principalName: identity.principalName,
                mailAddress: identity.mailAddress,
                origin: identity.origin,
                originId: identity.originId
            }));

            console.log('getGroupsAsync: Found groups:', groups.length);
            return groups;
        } catch (error) {
            console.error('Error getting groups:', error);
            return [];
        }
    }

    /**
     * Find a group by display name
     * @param displayName - The display name of the group to find
     */
    public static async findGroupByNameAsync(displayName: string): Promise<AzureDevOpsGroup | null> {
        try {
            const groups = await this.getGroupsAsync();
            if (!groups) {
                return null;
            }

            return groups.find((group: AzureDevOpsGroup) => 
                group.displayName === displayName
            ) || null;
        } catch (error) {
            console.error('Error finding group by name:', error);
            return null;
        }
    }

    /**
     * Check membership using Azure DevOps Graph API without credentials
     */
    public static async checkUserMembershipAsync(userDescriptor: string, groupDescriptor: string): Promise<boolean> {
        try {
            console.log('checkUserMembershipAsync: Checking membership for user:', userDescriptor, 'in group:', groupDescriptor);
            
            const orgName = await this.getOrgNameAsync();
            
            if (!orgName) {
                console.error('checkUserMembershipAsync: Missing org name');
                return false;
            }

            // Get the access token from the SDK
            const accessToken = await SDK.getAccessToken();

            // Use the Graph API membership check endpoint directly
            const apiUrl = `https://vssps.dev.azure.com/${orgName}/_apis/graph/memberships/${userDescriptor}/${groupDescriptor}?api-version=7.1-preview.1`;
            console.log('checkUserMembershipAsync: API URL:', apiUrl);

            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                }
            });

            console.log('checkUserMembershipAsync: Response status:', response.status);
            
            // A 200 status means the membership exists, 404 means it doesn't
            if (response.status === 200) {
                console.log('checkUserMembershipAsync: Membership exists');
                return true;
            } else if (response.status === 404) {
                console.log('checkUserMembershipAsync: Membership does not exist');
                return false;
            } else {
                console.error('checkUserMembershipAsync: Unexpected response status:', response.status);
                return false;
            }
        } catch (error) {
            console.error('Error checking user membership:', error);
            return false;
        }
    }

    /**
     * Check if the current user is a Project Collection Administrator
     */
    public static async isCurrentUserProjectCollectionAdminAsync(): Promise<boolean> {
        try {
            console.log('isCurrentUserProjectCollectionAdminAsync: Starting PCA check');
            
            const userSubjectDescriptor = await this.getCurrentUserSubjectDescriptorAsync();
            console.log('isCurrentUserProjectCollectionAdminAsync: User descriptor:', userSubjectDescriptor);
            
            if (!userSubjectDescriptor) {
                console.error('Failed to get current user subject descriptor');
                return false;
            }

            // Find the Project Collection Administrators group
            const pcaGroupDescriptor = await this.getGroupDescriptorByNameAsync('Project Collection Administrators');
            console.log('isCurrentUserProjectCollectionAdminAsync: PCA group descriptor:', pcaGroupDescriptor);
            
            if (!pcaGroupDescriptor) {
                console.error('Project Collection Administrators group not found');
                return false;
            }

            // Check membership using direct REST API with timeout
            console.log('Checking PCA membership:', userSubjectDescriptor, pcaGroupDescriptor);
            
            const membershipPromise = this.checkUserMembershipAsync(userSubjectDescriptor, pcaGroupDescriptor);
            const timeoutPromise = new Promise<boolean>((_, reject) => 
                setTimeout(() => reject(new Error('Membership check timeout')), 8000)
            );
            
            const membership = await Promise.race([membershipPromise, timeoutPromise]);
            console.log('isCurrentUserProjectCollectionAdminAsync: Membership result:', membership);
            return membership;
        } catch (error) {
            console.error('Error checking if user is Project Collection Admin:', error);
            return false;
        }
    }

    /**
     * Check if the current user is a Project Administrator
     * @param projectId - Optional project ID, uses current project if not provided
     */
    public static async isCurrentUserProjectAdminAsync(projectId?: string): Promise<boolean> {
        try {
            console.log('isCurrentUserProjectAdminAsync: Starting PA check');
            
            const userSubjectDescriptor = await this.getCurrentUserSubjectDescriptorAsync();
            console.log('isCurrentUserProjectAdminAsync: User descriptor:', userSubjectDescriptor);
            
            if (!userSubjectDescriptor) {
                console.error('Failed to get current user subject descriptor');
                return false;
            }

            let targetProjectId = projectId;
            if (!targetProjectId) {
                const project = await this.getProjectAsync();
                targetProjectId = project?.id;
            }

            console.log('isCurrentUserProjectAdminAsync: Target project ID:', targetProjectId);

            if (!targetProjectId) {
                console.error('No project ID available');
                return false;
            }

            // Get the project name for the group name pattern
            const project = await this.getProjectAsync();
            if (!project) {
                console.error('Could not get project information');
                return false;
            }

            // Find the Project Administrators group using the pattern [ProjectName]\Project Administrators
            const projectAdminGroupName = `[${project.name}]\\Project Administrators`;
            console.log('isCurrentUserProjectAdminAsync: Looking for group:', projectAdminGroupName);
            
            const projectAdminGroupDescriptor = await this.getGroupDescriptorByNameAsync(projectAdminGroupName);
            console.log('isCurrentUserProjectAdminAsync: Project admin group descriptor:', projectAdminGroupDescriptor);

            if (!projectAdminGroupDescriptor) {
                console.error('Project Administrators group not found for project:', projectAdminGroupName);
                return false;
            }

            // Check membership using direct REST API with timeout
            console.log('Checking PA membership:', userSubjectDescriptor, projectAdminGroupDescriptor);
            
            const membershipPromise = this.checkUserMembershipAsync(userSubjectDescriptor, projectAdminGroupDescriptor);
            const timeoutPromise = new Promise<boolean>((_, reject) => 
                setTimeout(() => reject(new Error('Membership check timeout')), 8000)
            );
            
            const membership = await Promise.race([membershipPromise, timeoutPromise]);
            console.log('isCurrentUserProjectAdminAsync: Membership result:', membership);
            return membership;
        } catch (error) {
            console.error('Error checking if user is Project Admin:', error);
            return false;
        }
    }

    /**
     * Check admin privileges using the proper group membership checks
     */
    public static async hasAdminPrivilegesSimpleAsync(): Promise<AdminPrivileges> {
        try {
            console.log('hasAdminPrivilegesSimpleAsync: Starting admin privilege check');
            
            // Use the proper admin check methods we implemented with timeout for the overall operation
            const adminCheckPromise = Promise.all([
                this.isCurrentUserProjectCollectionAdminAsync(),
                this.isCurrentUserProjectAdminAsync()
            ]);
            
            const timeoutPromise = new Promise<[boolean, boolean]>((_, reject) => 
                setTimeout(() => reject(new Error('Admin privilege check timeout')), 15000)
            );
            
            const [isPCA, isPA] = await Promise.race([adminCheckPromise, timeoutPromise]);

            console.log('hasAdminPrivilegesSimpleAsync: Results - isPCA:', isPCA, 'isPA:', isPA);

            return {
                isProjectCollectionAdmin: isPCA,
                isProjectAdmin: isPA,
                hasAnyAdminRights: isPCA || isPA
            };
        } catch (error) {
            console.error('hasAdminPrivilegesSimpleAsync: Error:', error);
            // Return false values on timeout or error
            return {
                isProjectCollectionAdmin: false,
                isProjectAdmin: false,
                hasAnyAdminRights: false
            };
        }
    }

    /**
     * Check if the current user has administrative privileges (either PCA or Project Admin)
     */
    public static async hasAdminPrivilegesAsync(): Promise<AdminPrivileges> {
        try {
            console.log('hasAdminPrivilegesAsync: Starting admin privilege check');
            
            // Use the simple method which now has proper implementation
            return await this.hasAdminPrivilegesSimpleAsync();
        } catch (error) {
            console.error('Error checking admin privileges:', error);
            return {
                isProjectCollectionAdmin: false,
                isProjectAdmin: false,
                hasAnyAdminRights: false
            };
        }
    }

    // ============ REPOSITORY & BRANCH POLICY MANAGEMENT ============

    /**
     * Git Repositories security namespace ID
     */
    private static readonly GIT_REPOSITORIES_NAMESPACE_ID = '2e9eb7ed-3c0a-47d4-87c1-0ffdd275fd87';

    /**
     * CreateBranch permission bit value (from Azure DevOps REST API documentation)
     */
    private static readonly CREATE_BRANCH_PERMISSION_BIT = 16; // 2^4

    /**
     * Get all repositories in the current project
     */
    public static async getRepositoriesAsync(): Promise<RepositoryInfo[]> {
        try {
            console.log('getRepositoriesAsync: Starting');
            
            const project = await this.getProjectAsync();
            if (!project) {
                console.error('getRepositoriesAsync: No project found');
                return [];
            }
            console.log('getRepositoriesAsync: Project found:', project.id, project.name);

            // Try using the Git REST client from Azure DevOps Extension API first
            try {
                const gitClient = getClient(GitRestClient);
                console.log('getRepositoriesAsync: Got Git client');

                // Add timeout to prevent hanging indefinitely
                const timeoutPromise = new Promise<never>((_, reject) => {
                    setTimeout(() => reject(new Error('Repository request timed out after 10 seconds')), 10000);
                });

                console.log('getRepositoriesAsync: About to call getRepositories with project ID:', project.id);
                const repositories = await Promise.race([
                    gitClient.getRepositories(project.id),
                    timeoutPromise
                ]);
                console.log('getRepositoriesAsync: Raw repositories from SDK:', repositories);

                if (repositories && repositories.length > 0) {
                    const repoInfos: RepositoryInfo[] = repositories.map(repo => ({
                        id: repo.id || '',
                        name: repo.name || '',
                        project: {
                            id: repo.project?.id || project.id,
                            name: repo.project?.name || project.name
                        }
                    }));

                    console.log('getRepositoriesAsync: Found repositories via SDK:', repoInfos.length);
                    return repoInfos;
                }
            } catch (sdkError) {
                console.warn('getRepositoriesAsync: SDK client failed, trying direct API:', sdkError);
            }

            // Fallback to direct REST API call
            console.log('getRepositoriesAsync: Falling back to direct REST API');
            const orgName = await this.getOrgNameAsync();
            if (!orgName) {
                console.error('getRepositoriesAsync: No org name found for direct API call');
                return [];
            }

            const accessToken = await SDK.getAccessToken();
            const apiUrl = `https://dev.azure.com/${orgName}/${project.name}/_apis/git/repositories?api-version=7.1`;
            console.log('getRepositoriesAsync: Direct API URL:', apiUrl);

            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                }
            });

            if (!response.ok) {
                console.error('getRepositoriesAsync: Direct API failed:', response.status, response.statusText);
                return [];
            }

            const result = await response.json();
            console.log('getRepositoriesAsync: Direct API result:', result);

            const repositories = result.value || [];
            const repoInfos: RepositoryInfo[] = repositories.map((repo: any) => ({
                id: repo.id || '',
                name: repo.name || '',
                project: {
                    id: repo.project?.id || project.id,
                    name: repo.project?.name || project.name
                }
            }));

            console.log('getRepositoriesAsync: Found repositories via direct API:', repoInfos.length);
            return repoInfos;
        } catch (error) {
            console.error('Error getting repositories:', error);
            return [];
        }
    }

    /**
     * Apply branch folder policies to a repository
     * Following the approach from: https://learn.microsoft.com/en-us/azure/devops/repos/git/require-branch-folders
     */
    public static async applyBranchFolderPoliciesAsync(repositoryId: string): Promise<boolean> {
        try {
            console.log('applyBranchFolderPoliciesAsync: Starting for repository:', repositoryId);
            
            const project = await this.getProjectAsync();
            if (!project) {
                console.error('applyBranchFolderPoliciesAsync: No project found');
                return false;
            }

            console.log('applyBranchFolderPoliciesAsync: Project details:', {
                id: project.id,
                name: project.name
            });

            // Get group descriptors - try multiple variations
            console.log('applyBranchFolderPoliciesAsync: Looking for Contributors group...');
            let contributorsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`[${project.name}]\\Contributors`);
            if (!contributorsGroupDescriptor) {
                contributorsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`${project.name}\\Contributors`);
            }
            if (!contributorsGroupDescriptor) {
                contributorsGroupDescriptor = await this.getGroupDescriptorByNameAsync('Contributors');
            }

            console.log('applyBranchFolderPoliciesAsync: Looking for Project Administrators group...');
            let projectAdminsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`[${project.name}]\\Project Administrators`);
            if (!projectAdminsGroupDescriptor) {
                projectAdminsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`${project.name}\\Project Administrators`);
            }
            if (!projectAdminsGroupDescriptor) {
                projectAdminsGroupDescriptor = await this.getGroupDescriptorByNameAsync('Project Administrators');
            }
            
            console.log('applyBranchFolderPoliciesAsync: Group descriptors found:', {
                contributors: !!contributorsGroupDescriptor,
                projectAdmins: !!projectAdminsGroupDescriptor
            });

            if (!contributorsGroupDescriptor || !projectAdminsGroupDescriptor) {
                console.error('applyBranchFolderPoliciesAsync: Could not find required groups');
                return false;
            }

            // EXACT APPROACH: Use the same token format and API calls as Azure DevOps UI
            // Token format: repoV2/{projectId}/{repositoryId}/refs/heads/
            // API: POST /_apis/AccessControlEntries/{namespaceId} with merge:true
            
            const baseToken = `repoV2/${project.id}/${repositoryId}`;
            const refsHeadsToken = `${baseToken}/refs/heads/`;
            
            console.log('applyBranchFolderPoliciesAsync: Applying permissions using Azure DevOps UI pattern...');
            console.log('applyBranchFolderPoliciesAsync: Token:', refsHeadsToken);

            // Step 1: DENY CreateBranch at refs/heads/ level for Contributors
            const contributorDenyResult = await this.setBranchPermissionAsync(
                refsHeadsToken,
                contributorsGroupDescriptor,
                this.CREATE_BRANCH_PERMISSION_BIT,
                false // deny
            );

            if (!contributorDenyResult) {
                console.error('applyBranchFolderPoliciesAsync: Failed to deny CreateBranch for Contributors');
                return false;
            }

            // Step 2: ALLOW CreateBranch at refs/heads/ level for Project Administrators
            const adminAllowResult = await this.setBranchPermissionAsync(
                refsHeadsToken,
                projectAdminsGroupDescriptor,
                this.CREATE_BRANCH_PERMISSION_BIT,
                true // allow
            );

            if (!adminAllowResult) {
                console.error('applyBranchFolderPoliciesAsync: Failed to allow CreateBranch for Project Administrators');
                return false;
            }

            // Step 3: Optionally allow Contributors to create branches under specific folders
            // (This step can be skipped if you want to deny ALL branch creation for Contributors)
            console.log('applyBranchFolderPoliciesAsync: Allowing Contributors to create branches in specific folders...');
            
            const featureAllowResult = await this.setBranchPermissionAsync(
                `${baseToken}/refs/heads/feature`,
                contributorsGroupDescriptor,
                this.CREATE_BRANCH_PERMISSION_BIT,
                true // allow
            );

            const usersAllowResult = await this.setBranchPermissionAsync(
                `${baseToken}/refs/heads/users`,
                contributorsGroupDescriptor,
                this.CREATE_BRANCH_PERMISSION_BIT,
                true // allow
            );

            const allResults = [contributorDenyResult, adminAllowResult, featureAllowResult, usersAllowResult];
            const success = allResults.every(result => result);

            if (success) {
                console.log('applyBranchFolderPoliciesAsync: Successfully applied all policies');
                await this.saveBranchPolicyConfigAsync(repositoryId, true);
                return true;
            } else {
                console.error('applyBranchFolderPoliciesAsync: Some policies failed to apply:', {
                    contributorDeny: contributorDenyResult,
                    adminAllow: adminAllowResult,
                    featureAllow: featureAllowResult,
                    usersAllow: usersAllowResult
                });
                return false;
            }
        } catch (error) {
            console.error('Error applying branch folder policies:', error);
            return false;
        }
    }

    /**
     * Clear branch folder policies from a repository
     */
    public static async clearBranchFolderPoliciesAsync(repositoryId: string): Promise<boolean> {
        try {
            console.log('clearBranchFolderPoliciesAsync: Starting for repository:', repositoryId);
            
            const project = await this.getProjectAsync();
            if (!project) {
                console.error('clearBranchFolderPoliciesAsync: No project found');
                return false;
            }

            console.log('clearBranchFolderPoliciesAsync: Project details:', {
                id: project.id,
                name: project.name
            });

            // Get group descriptors - try multiple variations
            console.log('clearBranchFolderPoliciesAsync: Looking for Contributors group...');
            let contributorsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`[${project.name}]\\Contributors`);
            if (!contributorsGroupDescriptor) {
                contributorsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`${project.name}\\Contributors`);
            }
            if (!contributorsGroupDescriptor) {
                contributorsGroupDescriptor = await this.getGroupDescriptorByNameAsync('Contributors');
            }

            console.log('clearBranchFolderPoliciesAsync: Looking for Project Administrators group...');
            let projectAdminsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`[${project.name}]\\Project Administrators`);
            if (!projectAdminsGroupDescriptor) {
                projectAdminsGroupDescriptor = await this.getGroupDescriptorByNameAsync(`${project.name}\\Project Administrators`);
            }
            if (!projectAdminsGroupDescriptor) {
                projectAdminsGroupDescriptor = await this.getGroupDescriptorByNameAsync('Project Administrators');
            }
            
            console.log('clearBranchFolderPoliciesAsync: Group descriptors found:', {
                contributors: !!contributorsGroupDescriptor,
                projectAdmins: !!projectAdminsGroupDescriptor
            });

            if (!contributorsGroupDescriptor || !projectAdminsGroupDescriptor) {
                console.error('clearBranchFolderPoliciesAsync: Could not find required groups');
                return false;
            }

            const baseToken = `repoV2/${project.id}/${repositoryId}`;
            const refsHeadsToken = `${baseToken}/refs/heads/`;

            // Clear all branch permissions by removing the exact ACEs we set
            console.log('clearBranchFolderPoliciesAsync: Removing branch restrictions...');
            
            const clearResults = await Promise.all([
                // Remove the refs/heads/ level permissions
                this.removeBranchPermissionAsync(refsHeadsToken, contributorsGroupDescriptor),
                this.removeBranchPermissionAsync(refsHeadsToken, projectAdminsGroupDescriptor),
                // Remove the folder allow permissions for Contributors
                this.removeBranchPermissionAsync(`${baseToken}/refs/heads/feature`, contributorsGroupDescriptor),
                this.removeBranchPermissionAsync(`${baseToken}/refs/heads/users`, contributorsGroupDescriptor)
            ]);

            const success = clearResults.every(result => result);
            
            if (success) {
                console.log('clearBranchFolderPoliciesAsync: Successfully cleared all policies');
                await this.saveBranchPolicyConfigAsync(repositoryId, false);
            }
            
            return success;
        } catch (error) {
            console.error('Error clearing branch folder policies:', error);
            return false;
        }
    }

    /**
     * Set permission for a specific branch and group (using Azure DevOps UI API pattern)
     */
    private static async setBranchPermissionAsync(token: string, groupDescriptor: string, permissionBit: number, allow: boolean): Promise<boolean> {
        try {
            console.log('setBranchPermissionAsync: Setting branch permission', { token, groupDescriptor, permissionBit, allow });
            
            const orgName = await this.getOrgNameAsync();
            
            if (!orgName) {
                console.error('setBranchPermissionAsync: Missing org name');
                return false;
            }

            // Use the exact API pattern that Azure DevOps UI uses
            // Based on the network trace, Azure DevOps UI sends string descriptors
            const requestBody = {
                token: token,
                merge: true,
                accessControlEntries: [
                    {
                        descriptor: groupDescriptor,
                        allow: allow ? permissionBit : 0,
                        deny: allow ? 0 : permissionBit,
                        extendedInfo: {
                            effectiveAllow: allow ? permissionBit : 0,
                            effectiveDeny: allow ? 0 : permissionBit,
                            inheritedAllow: 0,
                            inheritedDeny: allow ? 0 : permissionBit
                        }
                    }
                ]
            };

            console.log('setBranchPermissionAsync: Request body:', JSON.stringify(requestBody, null, 2));

            const baseUrl = `https://dev.azure.com/${orgName}`;
            // Use the same API endpoint as Azure DevOps UI
            const apiUrl = `${baseUrl}/_apis/AccessControlEntries/${this.GIT_REPOSITORIES_NAMESPACE_ID}`;
            console.log('setBranchPermissionAsync: API URL:', apiUrl);

            const accessToken = await SDK.getAccessToken();
            
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify(requestBody)
            });

            const success = response.ok;
            console.log('setBranchPermissionAsync: Result:', success, response.status);
            
            if (!success) {
                const errorText = await response.text();
                console.error('setBranchPermissionAsync: Error response:', errorText);
            }
            
            return success;
        } catch (error) {
            console.error('Error setting branch permission:', error);
            return false;
        }
    }

    /**
     * Remove permission for a specific branch and group
     */
    private static async removeBranchPermissionAsync(token: string, groupDescriptor: string): Promise<boolean> {
        try {
            console.log('removeBranchPermissionAsync: Removing branch permission', { token, groupDescriptor });
            
            const orgName = await this.getOrgNameAsync();
            
            if (!orgName) {
                console.error('removeBranchPermissionAsync: Missing org name');
                return false;
            }

            // Remove by deleting the specific ACE (Access Control Entry)
            const baseUrl = `https://dev.azure.com/${orgName}`;
            const apiUrl = `${baseUrl}/_apis/accesscontrolentries/${this.GIT_REPOSITORIES_NAMESPACE_ID}?api-version=7.1&token=${encodeURIComponent(token)}&descriptors=${encodeURIComponent(groupDescriptor)}`;
            console.log('removeBranchPermissionAsync: API URL:', apiUrl);

            const accessToken = await SDK.getAccessToken();

            const response = await fetch(apiUrl, {
                method: 'DELETE',
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                }
            });

            const success = response.ok;
            console.log('removeBranchPermissionAsync: Result:', success, response.status);
            
            if (!success) {
                const errorText = await response.text();
                console.error('removeBranchPermissionAsync: Error response:', errorText);
            }
            
            return success;
        } catch (error) {
            console.error('Error removing branch permission:', error);
            return false;
        }
    }

    /**
     * Set permission for a specific token and group (legacy method, kept for compatibility)
     */
    private static async setPermissionAsync(token: string, groupDescriptor: string, permissionBit: number, allow: boolean): Promise<boolean> {
        return this.setBranchPermissionAsync(token, groupDescriptor, permissionBit, allow);
    }

    /**
     * Remove permission for a specific token and group (legacy method, kept for compatibility)
     */
    private static async removePermissionAsync(token: string, groupDescriptor: string): Promise<boolean> {
        return this.removeBranchPermissionAsync(token, groupDescriptor);
    }

    /**
     * Save branch policy configuration to local storage
     */
    private static async saveBranchPolicyConfigAsync(repositoryId: string, applied: boolean): Promise<void> {
        try {
            const user = await this.getCurrentUserAsync();
            const config: BranchPolicyConfig = {
                repositoryId: repositoryId,
                repositoryName: '', // Will be filled by the UI
                applied: applied,
                appliedDate: applied ? new Date() : undefined,
                appliedByUser: applied ? user?.displayName : undefined
            };

            const key = `branch-policy-${repositoryId}`;
            localStorage.setItem(key, JSON.stringify(config));
            console.log('saveBranchPolicyConfigAsync: Saved config for repository:', repositoryId);
        } catch (error) {
            console.error('Error saving branch policy config:', error);
        }
    }

    /**
     * Get branch policy configuration from local storage
     */
    public static async getBranchPolicyConfigAsync(repositoryId: string): Promise<BranchPolicyConfig | null> {
        try {
            const key = `branch-policy-${repositoryId}`;
            const configJson = localStorage.getItem(key);
            
            if (!configJson) {
                return null;
            }

            const config: BranchPolicyConfig = JSON.parse(configJson);
            
            // Parse date if it exists
            if (config.appliedDate) {
                config.appliedDate = new Date(config.appliedDate);
            }
            
            return config;
        } catch (error) {
            console.error('Error getting branch policy config:', error);
            return null;
        }
    }
}
