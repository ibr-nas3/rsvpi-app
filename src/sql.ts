// The part of D1 the app's pure-SQL modules use, kept structural so tests can run them on node:sqlite
// (test/d1.ts). D1Database satisfies it.

export interface Stmt {
  bind(...values: unknown[]): Stmt;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
}

export interface Db {
  prepare(sql: string): Stmt;
  batch(statements: Stmt[]): Promise<Array<{ meta: { changes: number } }>>;
}
