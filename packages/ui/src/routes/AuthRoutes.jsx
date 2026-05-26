import { lazy } from 'react'

import Loadable from '@/ui-component/loading/Loadable'
import AuthLayout from '@/layout/AuthLayout'

const ResolveLoginPage = Loadable(lazy(() => import('@/views/auth/login')))
const UnauthorizedPage = Loadable(lazy(() => import('@/views/auth/unauthorized')))

const AuthRoutes = {
    path: '/',
    element: <AuthLayout />,
    children: [
        {
            path: '/login',
            element: <ResolveLoginPage />
        },
        {
            path: '/signin',
            element: <ResolveLoginPage />
        },
        {
            path: '/unauthorized',
            element: <UnauthorizedPage />
        }
    ]
}

export default AuthRoutes
