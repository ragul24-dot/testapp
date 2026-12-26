export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const SENSITIVE_KEYS = new Set([
  'password',
  'confirmpassword',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'apikey',
  'authorization',
  'email',
  'phone',
  'ssn',
  'cvv',
]);

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return '[Truncated]';
  }
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    return value
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
      .replace(/\b(?:fin_acc|fin_ref)_[a-f0-9]+\b/gi, '[REDACTED_TOKEN]');
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    if (value instanceof Error) {
      return {
        name: value.name,
        message: redactValue(value.message, depth + 1),
      };
    }
    const sanitized: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = redactValue(entry, depth + 1);
      }
    }
    return sanitized;
  }
  return value;
}

export interface LogEntry {
  level: LogLevel;
  scope: string;
  message: string;
  context?: unknown;
  timestamp: string;
}

type LogSink = (entry: LogEntry) => void;

let externalSink: LogSink | null = null;

export function setErrorLogSink(sink: LogSink | null): void {
  externalSink = sink;
}

function emit(
  level: LogLevel,
  scope: string,
  message: string,
  context?: unknown
): void {
  const safeContext =
    context !== undefined ? redactValue(context) : undefined;
  const entry: LogEntry = {
    level,
    scope,
    message: String(redactValue(message)),
    context: safeContext,
    timestamp: new Date().toISOString(),
  };

  if (externalSink && (level === 'error' || level === 'warn')) {
    try {
      externalSink(entry);
    } catch {
      // Never allow telemetry sink errors to break the app
    }
  }

  const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : true;
  if (!isDev && (level === 'debug' || level === 'info')) {
    return;
  }

  const prefix = `[Findora:${entry.scope}] ${entry.message}`;
  if (level === 'error') {
    console.error(prefix, safeContext ?? '');
  } else if (level === 'warn') {
    console.warn(prefix, safeContext ?? '');
  } else if (level === 'info') {
    console.info(prefix, safeContext ?? '');
  } else {
    console.debug(prefix, safeContext ?? '');
  }
}

export const logger = {
  debug: (scope: string, message: string, context?: unknown) =>
    emit('debug', scope, message, context),
  info: (scope: string, message: string, context?: unknown) =>
    emit('info', scope, message, context),
  warn: (scope: string, message: string, context?: unknown) =>
    emit('warn', scope, message, context),
  error: (scope: string, message: string, context?: unknown) =>
    emit('error', scope, message, context),
};
