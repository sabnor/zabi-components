import { afterEach, describe, expect, it, vi } from "vitest";

import {
    DATE_RANGE_FIELD_STRINGS,
    isRangeReversed,
    rangeLength,
    rangeStatus,
    toDateRange,
} from "../src/components/util/date-range";

afterEach(() => vi.unstubAllEnvs());

const ZONES = ["UTC", "Europe/Stockholm", "America/New_York", "Pacific/Auckland", "Pacific/Pago_Pago"];

describe("rangeStatus", () => {
    it("names each state of a range", () => {
        expect(rangeStatus("", "")).toBe("empty");
        expect(rangeStatus(undefined, undefined)).toBe("empty");
        expect(rangeStatus(null, null)).toBe("empty");
        expect(rangeStatus("2026-10-06", "")).toBe("start-only");
        expect(rangeStatus("", "2026-10-06")).toBe("end-only");
        expect(rangeStatus("2026-10-06", "2026-10-20")).toBe("complete");
        expect(rangeStatus("2026-10-20", "2026-10-06")).toBe("reversed");
    });

    it("an equal start and end is one day, not reversed", () => {
        expect(rangeStatus("2026-10-06", "2026-10-06")).toBe("complete");
        expect(isRangeReversed("2026-10-06", "2026-10-06")).toBe(false);
        expect(rangeLength("2026-10-06", "2026-10-06")).toBe(1);
    });

    it("an open range is never reversed", () => {
        expect(isRangeReversed("2026-10-06", "")).toBe(false);
        expect(isRangeReversed("", "2026-10-06")).toBe(false);
        expect(isRangeReversed("", "")).toBe(false);
    });

    it("compares across a year boundary and a leap day", () => {
        expect(rangeStatus("2026-12-31", "2027-01-01")).toBe("complete");
        expect(rangeStatus("2027-01-01", "2026-12-31")).toBe("reversed");
        expect(rangeStatus("2028-02-29", "2028-03-01")).toBe("complete");
        expect(rangeStatus("2028-03-01", "2028-02-29")).toBe("reversed");
    });

    it("compares the first and last years the format has", () => {
        expect(rangeStatus("0001-01-01", "9999-12-31")).toBe("complete");
        expect(rangeStatus("9999-12-31", "0001-01-01")).toBe("reversed");
    });

    it.each([
        ["2026-02-30", "2026-03-01"],
        ["2027-02-29", ""],
        ["2026-13-01", "2026-12-01"],
        ["0000-01-01", ""],
        ["2026-1-1", "2026-10-06"],
        ["2026-10-06T00:00", "2026-10-07"],
        ["soon", ""],
        ["", "soon"],
        [" 2026-10-06", "2026-10-07"],
    ])("a date that is not a real day (%j, %j) is invalid, whatever order it is in", (start, end) => {
        expect(rangeStatus(start, end)).toBe("invalid");
        expect(isRangeReversed(start, end)).toBe(false);
        expect(rangeLength(start, end)).toBeNull();
    });

    it("judges a year of five or six digits, as a native date input reports one, by its number", () => {
        expect(rangeStatus("12345-01-01", "2026-01-01")).toBe("reversed");
        expect(rangeStatus("2026-01-01", "12345-01-01")).toBe("complete");
        expect(rangeStatus("12345-01-01", "12345-01-01")).toBe("complete");
        expect(rangeStatus("12345-06-01", "12345-05-31")).toBe("reversed");
        expect(rangeStatus("9999-12-31", "10000-01-01")).toBe("complete");
        expect(rangeStatus("10000-01-01", "9999-12-31")).toBe("reversed");
        expect(rangeStatus("275760-09-13", "275760-09-12")).toBe("reversed");
        expect(rangeLength("12345-02-28", "12345-03-01")).toBe(2);
        expect(rangeLength("10000-02-28", "10000-03-01")).toBe(3); // 10000 is a leap year
        // Beyond the input's own limit, or not written as an input writes it: not a date.
        expect(rangeStatus("275761-01-01", "")).toBe("invalid");
        expect(rangeStatus("012345-01-01", "")).toBe("invalid");
        expect(rangeStatus("1234567-01-01", "")).toBe("invalid");
        expect(rangeStatus("12345-02-30", "")).toBe("invalid");
    });

    it("invalid wins over reversed", () => {
        expect(rangeStatus("2026-10-20", "2026-02-30")).toBe("invalid");
    });
});

describe("rangeLength", () => {
    it("counts both ends", () => {
        expect(rangeLength("2026-10-06", "2026-10-07")).toBe(2);
        expect(rangeLength("2026-10-01", "2026-10-31")).toBe(31);
    });

    it("counts a leap day only in a leap year", () => {
        expect(rangeLength("2028-02-28", "2028-03-01")).toBe(3);
        expect(rangeLength("2027-02-28", "2027-03-01")).toBe(2);
        expect(rangeLength("2028-02-29", "2028-02-29")).toBe(1);
        expect(rangeLength("2100-02-28", "2100-03-01")).toBe(2); // 2100 is not a leap year
        expect(rangeLength("2000-02-28", "2000-03-01")).toBe(3); // 2000 is
    });

    it("counts a whole year and across the year boundary", () => {
        expect(rangeLength("2027-01-01", "2027-12-31")).toBe(365);
        expect(rangeLength("2028-01-01", "2028-12-31")).toBe(366);
        expect(rangeLength("2026-12-31", "2027-01-01")).toBe(2);
        expect(rangeLength("1999-12-31", "2000-01-01")).toBe(2);
    });

    it("is null for anything but a complete range", () => {
        expect(rangeLength("", "")).toBeNull();
        expect(rangeLength("2026-10-06", "")).toBeNull();
        expect(rangeLength("", "2026-10-06")).toBeNull();
        expect(rangeLength("2026-10-20", "2026-10-06")).toBeNull();
    });

    it("works at the ends of the supported years", () => {
        expect(rangeLength("0001-01-01", "0001-01-01")).toBe(1);
        expect(rangeLength("9999-12-31", "9999-12-31")).toBe(1);
        expect(rangeLength("0001-01-01", "0001-01-02")).toBe(2);
    });
});

describe("a time zone moves nothing", () => {
    // A local Date would make 29 March 2026 23 hours long in Stockholm and
    // 8 March 25 in New York; Pago Pago and Auckland sit at the far ends of UTC.
    it.each(ZONES)("in %s", (zone) => {
        vi.stubEnv("TZ", zone);
        expect(rangeLength("2026-03-28", "2026-03-30")).toBe(3);
        expect(rangeLength("2026-03-07", "2026-03-09")).toBe(3);
        expect(rangeLength("2026-10-24", "2026-10-26")).toBe(3);
        expect(rangeLength("2026-11-01", "2026-11-01")).toBe(1);
        expect(rangeLength("2028-02-28", "2028-03-01")).toBe(3);
        expect(rangeLength("2026-12-31", "2027-01-01")).toBe(2);
        expect(rangeStatus("2026-03-29", "2026-03-28")).toBe("reversed");
        expect(rangeStatus("2026-03-29", "2026-03-29")).toBe("complete");
    });
});

describe("toDateRange", () => {
    it("keeps strings and turns anything else into empty", () => {
        expect(toDateRange("2026-10-06", "2026-10-07")).toEqual({ start: "2026-10-06", end: "2026-10-07" });
        expect(toDateRange(undefined, null)).toEqual({ start: "", end: "" });
        expect(toDateRange(5, {})).toEqual({ start: "", end: "" });
    });

    it("does not tidy a string: a reversed or invalid range is handed back as it is", () => {
        expect(toDateRange("2026-10-20", "2026-10-06")).toEqual({ start: "2026-10-20", end: "2026-10-06" });
        expect(toDateRange("2026-02-30", "soon")).toEqual({ start: "2026-02-30", end: "soon" });
    });
});

describe("the defaults", () => {
    it("are today's English", () => {
        expect(DATE_RANGE_FIELD_STRINGS).toEqual({
            start: "Start date",
            end: "End date",
            endBeforeStart:
                "The end date is before the start date. Choose an end date on or after the start date, or an earlier start date.",
            bothRequired: "Both dates are required. Choose a start date and an end date.",
            startRequired: "The start date is required. Choose a start date.",
            endRequired: "The end date is required. Choose an end date.",
        });
    });
});
