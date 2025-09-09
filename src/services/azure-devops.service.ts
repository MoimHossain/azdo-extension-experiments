import * as SDK from 'azure-devops-extension-sdk';
import { getClient } from 'azure-devops-extension-api';
import { GraphRestClient } from 'azure-devops-extension-api/Graph';
import { UserInfo, ProjectInfo, AdminPrivileges, AzureDevOpsGroup, IOrganizationContext } from './types';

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
    public static async getAccessTokenAsync(): Promise<string | null> {
        try {
            const token = await SDK.getAccessToken();
            console.log('getAccessTokenAsync: Token retrieved:', !!token);
            return token;
        } catch (error) {
            console.error('Error getting access token:', error);
            return null;
        }
    }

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
            const accessToken = await this.getAccessTokenAsync();
            
            if (!orgName || !accessToken) {
                console.error('searchIdentities: Missing org name or access token');
                return [];
            }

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
                
                // Let's also try the dev.azure.com endpoint instead of vssps
                const altApiUrl = `https://dev.azure.com/${orgName}/_apis/graph/groups?api-version=7.1-preview.1`;
                console.log('searchIdentities: Trying alternative URL:', altApiUrl);
                
                const altResponse = await fetch(altApiUrl, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`
                    }
                });

                if (!altResponse.ok) {
                    console.error('searchIdentities: Alternative API also failed:', altResponse.status, altResponse.statusText);
                    return [];
                }

                const altResult = await altResponse.json();
                console.log('searchIdentities: Alternative API result:', altResult);
                
                const groups = altResult.value || [];
                const filteredGroups = filter 
                    ? groups.filter((group: any) => 
                        group.displayName?.toLowerCase().includes(filter.toLowerCase()) ||
                        group.principalName?.toLowerCase().includes(filter.toLowerCase())
                      )
                    : groups;

                return filteredGroups;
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
    public static async getGroupDescriptorByNameAsync(displayName: string): Promise<string | null> {
        try {
            console.log('getGroupDescriptorByNameAsync: Looking for group:', displayName);
            
            // Search for the group using the identity search API
            const identities = await this.searchIdentities(displayName);
            
            if (!identities || identities.length === 0) {
                console.log('getGroupDescriptorByNameAsync: No groups found for:', displayName);
                return null;
            }

            // Find exact match by display name
            const exactMatch = identities.find((identity: any) => 
                identity.displayName === displayName ||
                identity.providerDisplayName === displayName
            );

            if (exactMatch) {
                console.log('getGroupDescriptorByNameAsync: Found exact match:', exactMatch);
                return exactMatch.descriptor || exactMatch.id;
            }

            // If no exact match, try partial match for project administrators
            if (displayName.includes('Project Administrators')) {
                const projectAdminMatch = identities.find((identity: any) => 
                    identity.displayName?.includes('Project Administrators') ||
                    identity.providerDisplayName?.includes('Project Administrators')
                );
                
                if (projectAdminMatch) {
                    console.log('getGroupDescriptorByNameAsync: Found project admin match:', projectAdminMatch);
                    return projectAdminMatch.descriptor || projectAdminMatch.id;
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
     * Check membership using direct REST API instead of Graph client
     */
    public static async checkUserMembershipAsync(userDescriptor: string, groupDescriptor: string): Promise<boolean> {
        try {
            console.log('checkUserMembershipAsync: Checking membership for user:', userDescriptor, 'in group:', groupDescriptor);
            
            const orgName = await this.getOrgNameAsync();
            const accessToken = await this.getAccessTokenAsync();
            
            if (!orgName || !accessToken) {
                console.error('checkUserMembershipAsync: Missing org name or access token');
                return false;
            }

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
}
