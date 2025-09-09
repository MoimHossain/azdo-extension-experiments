/**
 * Interface for user information
 */
export interface UserInfo {
    id: string;
    displayName: string;
    name: string;
}

/**
 * Interface for project information
 */
export interface ProjectInfo {
    name: string;
    id: string;
}

/**
 * Interface for user permissions
 */
export interface UserPermissions {
    isProjectCollectionAdmin: boolean;
    isProjectAdmin: boolean;
    canManageSettings: boolean;
    userDisplayName: string;
}

/**
 * Interface for admin privileges check result
 */
export interface AdminPrivileges {
    isProjectCollectionAdmin: boolean;
    isProjectAdmin: boolean;
    hasAnyAdminRights: boolean;
}

/**
 * Interface for Azure DevOps group
 */
export interface AzureDevOpsGroup {
    descriptor: string;
    displayName: string;
    principalName?: string;
    mailAddress?: string;
    origin?: string;
    originId?: string;
}

/**
 * Interface for organization context
 */
export interface IOrganizationContext {
    extensionContext: any;
    hostContext: any;
}

/**
 * Interface for repository information
 */
export interface RepositoryInfo {
    id: string;
    name: string;
    project: {
        id: string;
        name: string;
    };
}

/**
 * Interface for branch policy configuration
 */
export interface BranchPolicyConfig {
    repositoryId: string;
    repositoryName: string;
    applied: boolean;
    appliedDate?: Date;
    appliedByUser?: string;
}

/**
 * Interface for security namespace ACE (Access Control Entry)
 */
export interface SecurityACE {
    descriptor: string;
    allow: number;
    deny: number;
}

/**
 * Interface for security ACL (Access Control List)
 */
export interface SecurityACL {
    inheritPermissions: boolean;
    token: string;
    acesDictionary: { [key: string]: SecurityACE };
}
