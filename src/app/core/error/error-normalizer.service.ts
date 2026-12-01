import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NormalizedError } from '../../shared/models/payment.models';

@Injectable({ providedIn: 'root' })
export class ErrorNormalizerService {
  normalize(err: unknown): NormalizedError {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { code?: string; message?: string; retryable?: boolean } | null;
      if (err.status === 0 || err.status === 408 || err.status >= 500) {
        return {
          code: body?.code ?? 'NETWORK_TIMEOUT',
          message: body?.message ?? 'Le service est temporairement indisponible',
          technical: true,
          retryable: true
        };
      }
      if (err.status === 401 || err.status === 403) {
        return {
          code: body?.code ?? 'AUTH_ERROR',
          message: body?.message ?? 'Session expirée, veuillez vous reconnecter',
          technical: false,
          retryable: false
        };
      }
      return {
        code: body?.code ?? `HTTP_${err.status}`,
        message: body?.message ?? err.message ?? 'Erreur métier',
        technical: false,
        retryable: !!body?.retryable
      };
    }
    if (err instanceof Error) {
      return { code: 'CLIENT_ERROR', message: err.message, technical: true, retryable: false };
    }
    return { code: 'UNKNOWN', message: 'Erreur inattendue', technical: true, retryable: true };
  }
}
