import * as SDK from 'azure-devops-extension-sdk';
import { getClient } from 'azure-devops-extension-api';
import { GraphRestClient } from 'azure-devops-extension-api/Graph';
import { UserInfo, ProjectInfo, AdminPrivileges, AzureDevOpsGroup } from './types';

/**
 * Azure DevOps service for handling organization, project, and user operations
 */
export class AzureDevOpsService {
    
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
     * Get the organization name from the web context
     */
    public static async getOrgNameAsync(): Promise<string | null> {
        try {
            const webContext = SDK.getWebContext();
            // Try different ways to get the organization name
            if ((webContext as any).collection?.name) {
                return (webContext as any).collection.name;
            }
            if ((webContext as any).account?.name) {
                return (webContext as any).account.name;
            }
            // Fallback: extract from URL if available
            if (typeof window !== 'undefined' && window.location) {
                const hostname = window.location.hostname;
                if (hostname.includes('dev.azure.com')) {
                    const pathParts = window.location.pathname.split('/');
                    if (pathParts.length > 1 && pathParts[1]) {
                        return pathParts[1];
                    }
                }
                if (hostname.includes('.visualstudio.com')) {
                    return hostname.split('.')[0];
                }
            }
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
     * Get the organization URL for API calls
     */
    public static async getOrganizationUrlAsync(): Promise<string | null> {
        try {
            const orgName = await this.getOrgNameAsync();
            if (orgName) {
                return `https://dev.azure.com/${orgName}`;
            }
            return null;
        } catch (error) {
            console.error('Error getting organization URL:', error);
            return null;
        }
    }

    /**
     * Get access token for API calls
     */
    public static async getAccessTokenAsync(): Promise<string | null> {
        try {
            const token = await SDK.getAccessToken();
            return token;
        } catch (error) {
            console.error('Error getting access token:', error);
            return null;
        }
    }

    /**
     * Check if a user is a member of a specific group using Graph REST client
     * @param userSubjectDescriptor - The subject descriptor of the user
     * @param groupDescriptor - The descriptor of the group to check membership against
     */
    public static async checkUserMembershipAsync(
        userSubjectDescriptor: string, 
        groupDescriptor: string
    ): Promise<boolean> {
        try {
            const graphClient = getClient(GraphRestClient);
            const membership = await graphClient.checkMembershipExistence(userSubjectDescriptor, groupDescriptor);
            console.log("AzureDevOpsService.checkUserMembershipAsync", membership, userSubjectDescriptor, groupDescriptor);
            return membership;
        } catch (error) {
            console.error('Error checking user membership:', error);
            return false;
        }
    }

    /**
     * Get the current user's subject descriptor from the web context
     */
    public static async getCurrentUserSubjectDescriptorAsync(): Promise<string | null> {
        try {
            const organizationUrl = await this.getOrganizationUrlAsync();
            const accessToken = await this.getAccessTokenAsync();

            if (!organizationUrl || !accessToken) {
                console.error('Failed to get organization URL or access token');
                return null;
            }

            // Get the current user using Graph API
            const userResponse = await fetch(
                `${organizationUrl}/_apis/graph/me?api-version=7.1-preview.1`,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!userResponse.ok) {
                console.error('Failed to fetch current user:', userResponse.status);
                return null;
            }

            const userData = await userResponse.json();
            console.log('Current user data:', userData);
            return userData.descriptor || null;
        } catch (error) {
            console.error('Error getting current user subject descriptor:', error);
            return null;
        }
    }

    /**
     * Get group descriptor by display name using REST API
     */
    public static async getGroupDescriptorByNameAsync(displayName: string): Promise<string | null> {
        try {
            const organizationUrl = await this.getOrganizationUrlAsync();
            const accessToken = await this.getAccessTokenAsync();

            if (!organizationUrl || !accessToken) {
                console.error('Failed to get organization URL or access token');
                return null;
            }

            const groupsResponse = await fetch(
                `${organizationUrl}/_apis/graph/groups?api-version=7.1-preview.1`,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!groupsResponse.ok) {
                console.error('Failed to fetch groups:', groupsResponse.status);
                return null;
            }

            const groupsData = await groupsResponse.json();
            const group = groupsData.value?.find((g: any) => g.displayName === displayName);
            return group?.descriptor || null;
        } catch (error) {
            console.error('Error getting group descriptor:', error);
            return null;
        }
    }

    /**
     * Get all groups in the organization using REST API
     */
    public static async getGroupsAsync(): Promise<AzureDevOpsGroup[] | null> {
        try {
            const organizationUrl = await this.getOrganizationUrlAsync();
            const accessToken = await this.getAccessTokenAsync();

            if (!organizationUrl || !accessToken) {
                console.error('Failed to get organization URL or access token');
                return null;
            }

            const groupsResponse = await fetch(
                `${organizationUrl}/_apis/graph/groups?api-version=7.1-preview.1`,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!groupsResponse.ok) {
                console.error('Failed to fetch groups:', groupsResponse.status);
                return null;
            }

            const groupsData = await groupsResponse.json();
            return groupsData.value || [];
        } catch (error) {
            console.error('Error fetching groups:', error);
            return null;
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
     * Check if the current user is a Project Collection Administrator
     */
    public static async isCurrentUserProjectCollectionAdminAsync(): Promise<boolean> {
        try {
            const userSubjectDescriptor = await this.getCurrentUserSubjectDescriptorAsync();
            if (!userSubjectDescriptor) {
                console.error('Failed to get current user subject descriptor');
                return false;
            }

            const pcaGroupDescriptor = await this.getGroupDescriptorByNameAsync('Project Collection Administrators');
            if (!pcaGroupDescriptor) {
                console.error('Project Collection Administrators group not found');
                return false;
            }

            console.log('Checking PCA membership:', userSubjectDescriptor, pcaGroupDescriptor);
            return await this.checkUserMembershipAsync(userSubjectDescriptor, pcaGroupDescriptor);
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
            const userSubjectDescriptor = await this.getCurrentUserSubjectDescriptorAsync();
            if (!userSubjectDescriptor) {
                console.error('Failed to get current user subject descriptor');
                return false;
            }

            let targetProjectId = projectId;
            if (!targetProjectId) {
                const project = await this.getProjectAsync();
                targetProjectId = project?.id;
            }

            if (!targetProjectId) {
                console.error('No project ID available');
                return false;
            }

            // Find the Project Administrators group for the specific project
            const groups = await this.getGroupsAsync();
            if (!groups) {
                return false;
            }

            const projectAdminGroup = groups.find((group: AzureDevOpsGroup) => 
                group.displayName === 'Project Administrators' && 
                group.principalName?.includes(targetProjectId)
            );

            if (!projectAdminGroup) {
                console.error('Project Administrators group not found for project');
                return false;
            }

            console.log('Checking PA membership:', userSubjectDescriptor, projectAdminGroup.descriptor);
            return await this.checkUserMembershipAsync(userSubjectDescriptor, projectAdminGroup.descriptor);
        } catch (error) {
            console.error('Error checking if user is Project Admin:', error);
            return false;
        }
    }

    /**
     * Check if the current user has administrative privileges (either PCA or Project Admin)
     */
    public static async hasAdminPrivilegesAsync(): Promise<AdminPrivileges> {
        try {
            const [isPCA, isPA] = await Promise.all([
                this.isCurrentUserProjectCollectionAdminAsync(),
                this.isCurrentUserProjectAdminAsync()
            ]);

            return {
                isProjectCollectionAdmin: isPCA,
                isProjectAdmin: isPA,
                hasAnyAdminRights: isPCA || isPA
            };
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
