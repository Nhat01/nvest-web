import { describe, expect, it } from "vitest";
import { addDays, daysBetween, estimateInterest, formatVnd } from "./format";

describe("estimateInterest khớp số liệu mẫu của backend (business-rules.md)", () => {
  it.each([
    [10_000_000, 6, 90, 147_945],          // lãi đủ kỳ
    [10_147_945, 6, 90, 150_133],          // kỳ 2 của RENEW_ALL
    [5_000_000, 4.5, 30, 18_493],          // FLEX_30
    [500_000_000, 6, 90, 7_397_260],       // mức tối đa
    [10_000_000, 0.5, 40, 5_479],          // rút sớm 40 ngày (R23)
    [10_000_000, 0.5, 10, 1_369],          // rút sớm 10 ngày
    [10_000_000, 0.5, 0, 0],               // chưa đủ 1 ngày (R24)
  ])("gốc %i, %f%%, %i ngày = %i", (principal, rate, days, expected) => {
    expect(estimateInterest(principal, rate, days)).toBe(expected);
  });
});

describe("ngày tháng", () => {
  it("addDays không lệch múi giờ", () => {
    expect(addDays("2026-11-22", 90)).toBe("2027-02-20");
    expect(addDays("2026-10-14", 90)).toBe("2027-01-12");
  });
  it("daysBetween tính số ngày trọn vẹn", () => {
    expect(daysBetween("2026-10-14", "2026-11-22")).toBe(39);
  });
  it("formatVnd dùng dấu chấm ngăn cách hàng nghìn", () => {
    expect(formatVnd(1_000_000)).toContain("1.000.000");
  });
});
