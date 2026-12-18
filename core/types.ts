/** Role stored on a de-identified tombstone row after account closure. */
export const DELETED_ACCOUNT_ROLE = "deleted";

export interface AuthUser {
  id: string;
  name: string | null;
  role: string;
  email?: string;
}
