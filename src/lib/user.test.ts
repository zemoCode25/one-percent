import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { isAllowedEmail } from "./user";

describe("isAllowedEmail", () => {
  afterEach(() => delete process.env.ALLOWED_EMAILS);

  it("lets anyone in while the list is empty", () => {
    assert.equal(isAllowedEmail("a@example.com"), true);
    process.env.ALLOWED_EMAILS = " , ";
    assert.equal(isAllowedEmail("a@example.com"), true);
  });

  it("matches whole addresses, ignoring case and spaces", () => {
    process.env.ALLOWED_EMAILS = "A@example.com, b@example.com";
    assert.equal(isAllowedEmail("a@Example.com"), true);
    assert.equal(isAllowedEmail("b@example.com"), true);
    assert.equal(isAllowedEmail("c@example.com"), false);
    assert.equal(isAllowedEmail("a@example.com.evil.com"), false);
    assert.equal(isAllowedEmail(undefined), false);
  });
});
