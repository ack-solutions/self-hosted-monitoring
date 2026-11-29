import { createContext, useContext } from 'react';

export type Severity = 'success' | 'error' | 'info';

export const NotifyContext = createContext<(message: string, severity?: Severity) => void>(
  () => undefined,
);

export function useNotify() {
  return useContext(NotifyContext);
}
