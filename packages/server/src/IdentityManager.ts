import express, { NextFunction, Request, Response } from 'express'
import { Platform, UserPlan } from './Interface'

type StubResult = Record<string, never>

export class IdentityManager {
    private static instance: IdentityManager
    currentInstancePlatform: Platform = Platform.OPEN_SOURCE
    licenseValid = true

    public static async getInstance(): Promise<IdentityManager> {
        if (!IdentityManager.instance) {
            IdentityManager.instance = new IdentityManager()
            await IdentityManager.instance.initialize()
        }
        return IdentityManager.instance
    }

    public async initialize() {
        this.currentInstancePlatform = Platform.OPEN_SOURCE
        this.licenseValid = true
    }

    public getPlatformType = () => Platform.OPEN_SOURCE

    public getPermissions = () => []

    public isEnterprise = () => false

    public isCloud = () => false

    public isOpenSource = () => true

    public isLicenseValid = () => true

    public initializeSSO = async (_app: express.Application) => {}

    public initializeEmptySSO(_app: express.Application) {}

    public initializeSsoProvider(_app: express.Application, _providerName: string, _providerConfig: any) {}

    public async getRefreshToken(_providerName: string, _ssoRefreshToken: string) {
        return {}
    }

    public async getProductIdFromSubscription(_subscriptionId: string) {
        return ''
    }

    public async getFeaturesByPlan(_subscriptionId: string, _withoutCache: boolean = false) {
        return {}
    }

    public static checkFeatureByPlan(_feature: string) {
        return (_req: Request, _res: Response, next: NextFunction) => next()
    }

    public async createStripeCustomerPortalSession(_req: Request): Promise<StubResult> {
        return {}
    }

    public async getAdditionalSeatsQuantity(_subscriptionId: string): Promise<StubResult> {
        return {}
    }

    public async getCustomerWithDefaultSource(_customerId: string): Promise<undefined> {
        return undefined
    }

    public async updateStripeCustomerEmail(_customerId: string, _email: string) {}

    public async getAdditionalSeatsProration(_subscriptionId: string, _newQuantity: number): Promise<StubResult> {
        return {}
    }

    public async updateAdditionalSeats(
        _subscriptionId: string,
        _quantity: number,
        _prorationDate: number
    ): Promise<{ success: boolean; subscription: null; invoice: null }> {
        return { success: false, subscription: null, invoice: null }
    }

    public async getPlanProration(_subscriptionId: string, _newPlanId: string): Promise<StubResult> {
        return {}
    }

    public async updateSubscriptionPlan(
        _req: Request,
        _subscriptionId: string,
        _newPlanId: string,
        _prorationDate: number
    ): Promise<{ status: string; message: string }> {
        return {
            status: 'unsupported',
            message: 'Subscription plan updates are not available in OSS mode'
        }
    }

    public async createStripeUserAndSubscribe({
        email,
        userPlan
    }: {
        email: string
        userPlan: UserPlan
        referral?: string
    }) {
        return {
            customerId: '',
            subscriptionId: '',
            email,
            userPlan
        }
    }

    public async cancelSubscription(_subscriptionId: string): Promise<StubResult> {
        return {}
    }
}
