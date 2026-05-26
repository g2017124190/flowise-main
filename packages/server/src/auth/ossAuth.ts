import express, { NextFunction, Request, Response } from 'express'
import { AppUser } from '../Interface.User'

export const OSS_ORGANIZATION_ID = 'local-org'
export const OSS_WORKSPACE_ID = 'default-workspace'
export const OSS_WORKSPACE_NAME = 'Default Workspace'

type PartialOssUser = Partial<AppUser>

export const buildOssUser = (overrides: PartialOssUser = {}): AppUser => {
    const baseUser: AppUser = {
        id: 'getit-local-admin',
        email: 'getit@local',
        name: 'getit',
        isSSO: false,
        roleId: 'local-admin-role',
        activeOrganizationId: OSS_ORGANIZATION_ID,
        activeOrganizationSubscriptionId: '',
        activeOrganizationCustomerId: '',
        activeOrganizationProductId: '',
        isOrganizationAdmin: true,
        activeWorkspaceId: OSS_WORKSPACE_ID,
        activeWorkspace: OSS_WORKSPACE_NAME,
        assignedWorkspaces: [
            {
                id: OSS_WORKSPACE_ID,
                name: OSS_WORKSPACE_NAME,
                role: 'owner',
                organizationId: OSS_ORGANIZATION_ID
            }
        ],
        permissions: [],
        features: {}
    }

    return {
        ...baseUser,
        ...overrides,
        assignedWorkspaces: overrides.assignedWorkspaces ?? baseUser.assignedWorkspaces,
        permissions: overrides.permissions ?? baseUser.permissions,
        features: overrides.features ?? baseUser.features
    }
}

export const initializeOSSMiddleware = async (_app: express.Application) => {}

export const verifyOSSUser = (req: Request, _res: Response, next: NextFunction) => {
    req.user = buildOssUser()
    next()
}

export const verifyTokenForBullMQDashboard = (req: Request, res: Response, next: NextFunction) => {
    verifyOSSUser(req, res, next)
}
