export class AppError extends Error {
  constructor(message: string, public statusCode: number = 500) {
    super(message)
    this.name = 'AppError'
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400)
    this.name = 'ValidationError'
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401)
    this.name = 'AuthenticationError'
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403)
    this.name = 'AuthorizationError'
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404)
    this.name = 'NotFoundError'
  }
}

export function handleApiError(error: unknown): never {
  console.error("API Error:", error)

  if (error instanceof AppError && error.statusCode < 500) {
    throw error
  }

  throw new AppError("We couldn't complete your request. Please try again.")
}

export function handleApiErrorWithResponse(error: unknown): { error: string; status: number } {
  if (error instanceof AppError) {
    if (error.statusCode < 500) {
      return { error: error.message, status: error.statusCode }
    }
  }

  return { error: "We couldn't complete your request. Please try again.", status: 500 }
}
