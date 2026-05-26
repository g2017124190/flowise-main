export type AppAssignedWorkspace = {
    id: string
    name: string
    role: string
    organizationId: string
}

export type AppUser = {
    id: string
    email: string
    name: string
    isSSO?: boolean
    roleId: string
    activeOrganizationId: string
    activeOrganizationSubscriptionId: string
    activeOrganizationCustomerId: string
    activeOrganizationProductId: string
    isOrganizationAdmin: boolean
    activeWorkspaceId: string
    activeWorkspace: string
    assignedWorkspaces: AppAssignedWorkspace[]
    permissions: string[]
    features?: Record<string, string>
}
