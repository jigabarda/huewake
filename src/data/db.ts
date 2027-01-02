export type Value = string | number | null;

/** The few database calls the app needs, so the rules can be tested without a phone. */
export type Db = {
  exec(sql: string): void;
  run(sql: string, ...params: Value[]): void;
  all<T>(sql: string, ...params: Value[]): T[];
  /** Saves everything in `work`, or nothing if it throws. */
  transaction(work: () => void): void;
};

/** A problem the person can do something about. The message is shown to them as it is. */
export class HuewakeError extends Error {}
