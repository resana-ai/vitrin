import { expect, test } from "@playwright/test";
import { verificationCode } from "./support";

test("read a standalone six-digit code in either sign-up language", () => {
  for (const message of ["Your code is 012345.", "کد ورود شما ۰۱۲۳۴۵ است", "کد ٠١٢٣٤٥", "(0۱٢3۴٥)"]) {
    expect(verificationCode(message)).toBe("012345");
  }
  for (const message of [null, 123456, "", "۱۲۳۴۵", "0123456", "۱۲۳۴۵۶۷", "١٢٣٤٥٦٧", "id123456", "۱۲۳۴۵۶الف", "12-3456"]) {
    expect(verificationCode(message)).toBe("");
  }
});
