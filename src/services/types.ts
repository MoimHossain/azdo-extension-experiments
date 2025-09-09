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
