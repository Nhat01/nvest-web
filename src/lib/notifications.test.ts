import { describe, expect, it } from "vitest";
import { countUnread, isUnread } from "./notifications";

const n = (id: number, createdAt: string) => ({ id, type: "DepositSucceeded", message: "m", createdAt });

describe("đếm thông báo mới", () => {
  const items = [n(3, "2026-11-22T09:00:00Z"), n(2, "2026-11-21T09:00:00Z"), n(1, "2026-11-20T09:00:00Z")];
  it("chưa từng xem: tất cả đều mới", () => expect(countUnread(items, null)).toBe(3));
  it("chỉ đếm thông báo sau lần xem gần nhất", () => expect(countUnread(items, "2026-11-21T09:00:00Z")).toBe(1));
  it("so sánh theo thời điểm, không theo chuỗi (khác múi giờ)", () =>
    expect(isUnread(n(1, "2026-11-21T16:00:00+07:00"), "2026-11-21T10:00:00Z")).toBe(false));
  it("xem hết thì không còn thông báo mới", () => expect(countUnread(items, "2026-11-22T09:00:00Z")).toBe(0));
});
