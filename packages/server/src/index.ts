import { ExpressAdapter } from '@bull-board/express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { Request, Response } from 'express'
import 'global-agent/bootstrap'
import http from 'http'
import path from 'path'
import { DataSource } from 'typeorm'
import { AbortControllerPool } from './AbortControllerPool'
import { CachePool } from './CachePool'
import { ChatFlow } from './database/entities/ChatFlow'
import { getDataSource } from './DataSource'
import { IdentityManager } from './IdentityManager'
import { MODE } from './Interface'
import { IMetricsProvider } from './Interface.Metrics'
import { AppUser } from './Interface.User'
import { OpenTelemetry } from './metrics/OpenTelemetry'
import { Prometheus } from './metrics/Prometheus'
import errorHandlerMiddleware from './middlewares/errors'
import { NodesPool } from './NodesPool'
import { QueueManager } from './queue/QueueManager'
import { RedisEventSubscriber } from './queue/RedisEventSubscriber'
import flowiseApiV1Router from './routes'
import { ScheduleBeat } from './schedule/ScheduleBeat'
import { initWebhookListenerRegistry } from './services/webhook-listener'
import { UsageCacheManager } from './UsageCacheManager'
import { buildOssUser, initializeOSSMiddleware, verifyTokenForBullMQDashboard } from './auth/ossAuth'
import { getEncryptionKey, getNodeModulesPackagePath } from './utils'
import { WHITELIST_URLS } from './utils/constants'
import logger, { expressRequestLogger } from './utils/logger'
import { RateLimiterManager } from './utils/rateLimit'
import { SSEStreamer } from './utils/SSEStreamer'
import { Telemetry } from './utils/telemetry'
import { validateAPIKey } from './utils/validateKey'
import { getCorsOptions, getIframeSecurityHeaders, sanitizeMiddleware, validateCorsConfig } from './utils/XSS'

declare global {
    namespace Express {
        interface User extends AppUser {}
        interface Request {
            user?: AppUser
        }
        namespace Multer {
            interface File {
                bucket: string
                key: string
                acl: string
                contentType: string
                contentDisposition: null
                storageClass: string
                serverSideEncryption: null
                metadata: any
                location: string
                etag: string
            }
        }
    }
}

export class App {
    app: express.Application
    nodesPool: NodesPool
    abortControllerPool: AbortControllerPool
    cachePool: CachePool
    telemetry: Telemetry
    rateLimiterManager: RateLimiterManager
    AppDataSource: DataSource = getDataSource()
    sseStreamer: SSEStreamer
    identityManager: IdentityManager
    metricsProvider: IMetricsProvider
    queueManager: QueueManager
    redisSubscriber: RedisEventSubscriber
    usageCacheManager: UsageCacheManager
    sessionStore: any

    constructor() {
        this.app = express()
    }

    async initDatabase() {
        try {
            await this.AppDataSource.initialize()
            logger.info('[server]: Data Source initialized successfully')

            await this.AppDataSource.runMigrations({ transaction: 'each' })
            logger.info('[server]: Database migrations completed successfully')

            this.identityManager = await IdentityManager.getInstance()
            logger.info('[server]: Identity Manager initialized successfully')

            this.nodesPool = new NodesPool()
            await this.nodesPool.initialize()
            logger.info('[server]: Nodes pool initialized successfully')

            this.abortControllerPool = new AbortControllerPool()
            logger.info('[server]: Abort controllers pool initialized successfully')

            await getEncryptionKey()
            logger.info('[server]: Encryption key initialized successfully')

            this.rateLimiterManager = RateLimiterManager.getInstance()
            await this.rateLimiterManager.initializeRateLimiters(await getDataSource().getRepository(ChatFlow).find())
            logger.info('[server]: Rate limiters initialized successfully')

            this.cachePool = new CachePool()
            logger.info('[server]: Cache pool initialized successfully')

            this.usageCacheManager = await UsageCacheManager.getInstance()
            logger.info('[server]: Usage cache manager initialized successfully')

            this.telemetry = new Telemetry()
            logger.info('[server]: Telemetry initialized successfully')

            this.sseStreamer = new SSEStreamer()
            this.sseStreamer.startHeartbeat()
            logger.info('[server]: SSE Streamer initialized successfully')

            if (process.env.MODE === MODE.QUEUE) {
                this.queueManager = QueueManager.getInstance()
                const serverAdapter = new ExpressAdapter()
                serverAdapter.setBasePath('/admin/queues')
                this.queueManager.setupAllQueues({
                    componentNodes: this.nodesPool.componentNodes,
                    telemetry: this.telemetry,
                    cachePool: this.cachePool,
                    appDataSource: this.AppDataSource,
                    abortControllerPool: this.abortControllerPool,
                    usageCacheManager: this.usageCacheManager,
                    identityManager: this.identityManager,
                    serverAdapter
                })
                logger.info('[queue]: All queues setup successfully')

                this.redisSubscriber = new RedisEventSubscriber(this.sseStreamer)
                await this.redisSubscriber.connect()
                this.redisSubscriber.startPeriodicCleanup()
                logger.info('[server]: Redis event subscriber connected successfully')
            }

            await initWebhookListenerRegistry(this.sseStreamer, this.redisSubscriber)
            logger.info('[server]: Webhook listener registry initialized successfully')

            await ScheduleBeat.getInstance().init()
            logger.info('[server]: ScheduleBeat initialized successfully')

            logger.info('[server]: All initialization steps completed successfully')
        } catch (error) {
            logger.error('[server]: Error during Data Source initialization:', error)
        }
    }

    async config() {
        const flowiseFileSizeLimit = process.env.FLOWISE_FILE_SIZE_LIMIT || '50mb'

        const captureRawBody = (req: Request, _res: Response, buf: Buffer) => {
            ;(req as any).rawBody = buf
        }

        this.app.use(express.json({ limit: flowiseFileSizeLimit, verify: captureRawBody }))
        this.app.use(express.urlencoded({ limit: flowiseFileSizeLimit, extended: true, verify: captureRawBody }))

        let trustProxy: string | boolean | number | undefined = process.env.TRUST_PROXY
        if (typeof trustProxy === 'undefined' || trustProxy.trim() === '' || trustProxy === 'true') {
            trustProxy = true
        } else if (trustProxy === 'false') {
            trustProxy = false
        } else if (!isNaN(Number(trustProxy))) {
            trustProxy = Number(trustProxy)
        }

        this.app.set('trust proxy', trustProxy)

        validateCorsConfig()
        this.app.use(cors(getCorsOptions()))
        this.app.use(cookieParser())

        const iframeSecurityHeaders = getIframeSecurityHeaders()
        this.app.use((req, res, next) => {
            for (const [headerName, headerValue] of Object.entries(iframeSecurityHeaders)) {
                res.setHeader(headerName, headerValue)
            }
            next()
        })

        this.app.disable('x-powered-by')
        this.app.use(expressRequestLogger)
        this.app.use(sanitizeMiddleware)

        const denylistURLs = process.env.DENYLIST_URLS ? process.env.DENYLIST_URLS.split(',') : []
        const whitelistURLs = WHITELIST_URLS.filter((url) => !denylistURLs.includes(url))
        const urlCaseInsensitiveRegex: RegExp = /\/api\/v1\//i
        const urlCaseSensitiveRegex: RegExp = /\/api\/v1\//

        await initializeOSSMiddleware(this.app)

        this.app.use(async (req, res, next) => {
            if (urlCaseInsensitiveRegex.test(req.path)) {
                if (!urlCaseSensitiveRegex.test(req.path)) {
                    return res.status(401).json({ error: 'Unauthorized Access' })
                }

                const isWhitelisted = whitelistURLs.some((url) => req.path.startsWith(url))
                if (isWhitelisted) {
                    return next()
                }

                const { isValid, apiKey } = await validateAPIKey(req)
                if (isValid && apiKey) {
                    req.user = buildOssUser({
                        isOrganizationAdmin: false,
                        permissions: apiKey.permissions
                    })
                    return next()
                }

                req.user = buildOssUser()
                return next()
            }

            return next()
        })

        if (process.env.ENABLE_METRICS === 'true') {
            switch (process.env.METRICS_PROVIDER) {
                case 'prometheus':
                case undefined:
                    this.metricsProvider = new Prometheus(this.app)
                    break
                case 'open_telemetry':
                    this.metricsProvider = new OpenTelemetry(this.app)
                    break
            }
            if (this.metricsProvider) {
                await this.metricsProvider.initializeCounters()
                logger.info(`[server]: Metrics Provider [${this.metricsProvider.getName()}] has been initialized`)
            } else {
                logger.error("[server]: Metrics collection is enabled, but provider initialization failed")
            }
        }

        this.app.use('/api/v1', flowiseApiV1Router)

        this.app.get('/api/v1/ip', (request, response) => {
            response.send({
                ip: request.ip,
                msg: 'Rate limiter proxy diagnostic endpoint for OSS mode.'
            })
        })

        if (process.env.MODE === MODE.QUEUE && process.env.ENABLE_BULLMQ_DASHBOARD === 'true') {
            const id = 'bullmq_admin_dashboard'
            await this.rateLimiterManager.addRateLimiter(
                id,
                60,
                100,
                process.env.ADMIN_RATE_LIMIT_MESSAGE || 'Too many requests to admin dashboard, please try again later.'
            )

            const rateLimiter = this.rateLimiterManager.getRateLimiterById(id)
            this.app.use('/admin/queues', rateLimiter, verifyTokenForBullMQDashboard, this.queueManager.getBullBoardRouter())
        }

        const packagePath = getNodeModulesPackagePath('flowise-ui')
        const uiBuildPath = path.join(packagePath, 'build')
        const uiHtmlPath = path.join(packagePath, 'build', 'index.html')

        this.app.use('/', express.static(uiBuildPath))
        this.app.use((req: Request, res: Response) => {
            res.sendFile(uiHtmlPath)
        })

        this.app.use(errorHandlerMiddleware)
    }

    async stopApp() {
        try {
            this.sseStreamer.stopHeartbeat()
            const removePromises: any[] = []
            removePromises.push(this.telemetry.flush())
            if (this.queueManager) {
                removePromises.push(this.redisSubscriber.disconnect())
            }
            await Promise.all(removePromises)
        } catch (e) {
            logger.error(`[server]: Flowise Server shut down error: ${e}`)
        }
    }
}

let serverApp: App | undefined

export async function start(): Promise<void> {
    serverApp = new App()

    const host = process.env.HOST
    const port = parseInt(process.env.PORT || '', 10) || 3000
    const server = http.createServer(serverApp.app)

    await serverApp.initDatabase()
    await serverApp.config()

    server.listen(port, host, () => {
        logger.info(`[server]: Flowise Server is listening at ${host ? 'http://' + host : ''}:${port}`)
    })
}

export function getInstance(): App | undefined {
    return serverApp
}
