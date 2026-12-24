import { inject } from 'vitest';

declare module 'vitest' {
  interface ProvidedContext {
    e2eBaseUrl: string;
  }
}

export const getBaseUrl = (): string => inject('e2eBaseUrl');
