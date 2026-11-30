export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'INVALID_IMAGE'
  | 'NOT_CONFIGURED'
  | 'PROVIDER_ERROR'
  | 'TIMEOUT'
  | 'NOT_FOUND'

const STATUS: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  INVALID_IMAGE: 422,
  NOT_CONFIGURED: 503,
  PROVIDER_ERROR: 502,
  TIMEOUT: 504,
  NOT_FOUND: 404,
}

export class AppError extends Error {
  readonly code: ApiErrorCode
  readonly status: number
  /** Extra detail that is safe to log but not necessarily to show a user. */
  readonly detail?: string

  constructor(code: ApiErrorCode, message: string, detail?: string) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = STATUS[code]
    this.detail = detail
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError
}
