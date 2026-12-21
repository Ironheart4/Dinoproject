import { describe, expect, it } from "vitest";
import { forumAuthorName } from "../../frontend/src/lib/forumAuthor";

describe("forumAuthorName", () => {
  it("uses the localized deleted-account label when the relation is missing", () => {
    expect(forumAuthorName(null, "Deleted User")).toBe("Deleted User");
  });

  it("uses the localized deleted-account label for a retained tombstone", () => {
    expect(
      forumAuthorName({ id: "u1", name: null, role: "deleted" }, "Deleted User"),
    ).toBe("Deleted User");
  });

  it("preserves live author names and handles unnamed live users", () => {
    expect(forumAuthorName({ id: "u1", name: "Ayo", role: "user" }, "Deleted User")).toBe("Ayo");
    expect(forumAuthorName({ id: "u1", name: null, role: "user" }, "Deleted User")).toBe("Unnamed user");
  });
});
