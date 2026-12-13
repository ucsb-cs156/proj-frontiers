import { describe, expect, test } from "vitest";
import {
  courseOptionsQueryKey,
  studentCourseOptionsQueryKey,
  titleCaseFromOption,
} from "main/utils/courseOptionsUtils";

describe("courseOptionsUtils tests", () => {
  test("courseOptionsQueryKey builds the shared react-query key for a course", () => {
    expect(courseOptionsQueryKey(7)).toBe("/api/course/options/?courseId=7");
    expect(courseOptionsQueryKey("42")).toBe(
      "/api/course/options/?courseId=42",
    );
  });

  test("studentCourseOptionsQueryKey builds the react-query key for the options students may read", () => {
    expect(studentCourseOptionsQueryKey(7)).toBe(
      "/api/course/options/student?courseId=7",
    );
  });

  test("titleCaseFromOption converts enum names to title case", () => {
    expect(titleCaseFromOption("TRANSLATE_SECTIONS")).toBe(
      "Translate Sections",
    );
    expect(titleCaseFromOption("ENABLE_API_KEYS")).toBe("Enable Api Keys");
  });

  test("titleCaseFromOption uses special casing for branded words", () => {
    expect(titleCaseFromOption("ENABLE_EDUDORA")).toBe("Enable EduDora");
    expect(titleCaseFromOption("ENABLE_CATME")).toBe("Enable CATME");
  });

  test("titleCaseFromOption for the Track Team Projects option", () => {
    expect(titleCaseFromOption("TRACK_TEAM_PROJECTS")).toBe(
      "Track Team Projects",
    );
  });
});
