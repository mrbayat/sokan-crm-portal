// TODO(api-contract): Finalize RFC 9457 Problem Details error field schema when backend contract is settled.
export interface ProblemFieldError {
  field: string;
  message: string;
}

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: ProblemFieldError[];
}

export class HttpError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = 'HttpError';
    this.status = problem.status;
    this.problem = problem;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}

export function normalizeProblemDetails(payload: unknown, fallbackStatus: number): ProblemDetails {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    const status =
      typeof record['status'] === 'number'
        ? record['status']
        : typeof record['statusCode'] === 'number'
          ? record['statusCode']
          : fallbackStatus;
    const title =
      typeof record['title'] === 'string' && record['title'].length > 0
        ? record['title']
        : typeof record['code'] === 'string' && record['code'].length > 0
          ? record['code']
          : `HTTP ${status}`;
    const problem: ProblemDetails = { title, status };

    if (typeof record['type'] === 'string') {
      problem.type = record['type'];
    }
    if (typeof record['detail'] === 'string') {
      problem.detail = record['detail'];
    } else if (typeof record['message'] === 'string') {
      problem.detail = record['message'];
    }
    if (typeof record['instance'] === 'string') {
      problem.instance = record['instance'];
    }
    const rawErrors = Array.isArray(record['errors'])
      ? record['errors']
      : Array.isArray(record['details'])
        ? record['details']
        : null;
    if (rawErrors) {
      const validErrors: ProblemFieldError[] = [];
      for (const item of rawErrors) {
        if (
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Record<string, unknown>)['field'] === 'string' &&
          typeof (item as Record<string, unknown>)['message'] === 'string'
        ) {
          validErrors.push({
            field: (item as Record<string, unknown>)['field'] as string,
            message: (item as Record<string, unknown>)['message'] as string,
          });
        }
      }
      if (validErrors.length > 0) {
        problem.errors = validErrors;
      }
    }

    return problem;
  }

  return {
    title: `HTTP ${fallbackStatus}`,
    status: fallbackStatus,
  };
}
