import { NextFunction, Request, Response } from 'express'

export const checkPermission = (_permission: string) => {
    return (_req: Request, _res: Response, next: NextFunction) => next()
}

export const checkAnyPermission = (_permissionsString: string) => {
    return (_req: Request, _res: Response, next: NextFunction) => next()
}
