import type { Problem } from '@/api/api.generatedTypes'

/**
 * This error is thrown when a query to the api returns a 404 status code.
 */
export class NotFoundError extends Error {
  constructor(public readonly problem?: Problem) {
    super(problem?.detail)
  }
}

/**
 * This error is thrown when an api calls returns a 401 status code.
 */
export class UnauthorizedError extends Error {}

/**
 * This error is thrown when the user is not authorized to view the requested resource.
 */
export class ForbiddenError extends Error {}

/**
 * This error is thrown when there is an error in the token exchange process contained in the
 * `useAttemptLogin` hook.
 */
export class TokenExchangeError extends Error {}

/**
 * This error is thrown when there is an error in the assistence party selection process.
 */
export class AssistencePartySelectionError extends Error {}
