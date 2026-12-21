export interface ForumAuthor {
  id: string;
  name: string | null;
  role: string;
  createdAt?: string | null;
}

export function forumAuthorName(
  author: ForumAuthor | null | undefined,
  deletedUserLabel: string,
): string {
  if (!author || author.role === "deleted") return deletedUserLabel;
  return author.name?.trim() || "Unnamed user";
}
