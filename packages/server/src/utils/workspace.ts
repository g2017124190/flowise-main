import { Request } from 'express'
import { StatusCodes } from 'http-status-codes'
import { Equal } from 'typeorm'
import { AppUser } from '../Interface.User'
import { InternalFlowiseError } from '../errors/internalFlowiseError'
import { GeneralErrorMessage } from './constants'

export const getWorkspaceSearchOptions = (workspaceId?: string) => {
    if (!workspaceId) {
        throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, 'Workspace ID is required')
    }
    return { workspaceId: Equal(workspaceId) }
}

export const getWorkspaceSearchOptionsFromReq = (req: Request) => {
    const workspaceId = req.user?.activeWorkspaceId
    if (!workspaceId) {
        throw new InternalFlowiseError(StatusCodes.BAD_REQUEST, 'Workspace ID is required')
    }
    return { workspaceId: Equal(workspaceId) }
}

export const getActiveWorkspaceIdForRequest = (req: Request): string => {
    const user = req.user as Partial<AppUser> | undefined
    if (!user?.activeWorkspaceId) {
        throw new InternalFlowiseError(StatusCodes.UNAUTHORIZED, GeneralErrorMessage.UNAUTHORIZED)
    }
    return user.activeWorkspaceId
}
