import { describe, expect, it } from "vitest";
import { recordOfState, type DocumentRecord } from "@app/analysis/documentRecord";
import type { DocumentUnit } from "@app/analysis/documentUnits";
import { documentUnitOf } from "@app/analysis/unitFixtures";
import { statusText, type StatusInput } from "./statusText";

function unit(name: string, total: number, limit: number): DocumentUnit {
  return documentUnitOf({ name, total, limit, status: total > limit ? "violation" : "ok" });
}

function inputWith(fields: Partial<StatusInput>): StatusInput {
  return {
    isSupported: true,
    isPipelineActive: false,
    isDirty: false,
    record: undefined,
    ...fields,
  };
}

function statusOfRecord(record: DocumentRecord) {
  return statusText(inputWith({ record }));
}

describe("statusText", () => {
  it("row 1: a document that is not supported", () => {
    const status = statusText(
      inputWith({ isSupported: false, isPipelineActive: true, record: recordOfState("error") }),
    );

    expect(status).toEqual({
      text: "CDD: file not supported",
      severity: "information",
      busy: false,
    });
  });

  it("row 2: an active pipeline is busy and wins over the record", () => {
    const status = statusText(
      inputWith({ isPipelineActive: true, isDirty: true, record: recordOfState("error") }),
    );

    expect(status).toEqual({ text: "CDD: analyzing", severity: "information", busy: true });
  });

  it("row 3: no record and a dirty document", () => {
    expect(statusText(inputWith({ isDirty: true }))).toEqual({
      text: "CDD: save the file to analyze",
      severity: "information",
      busy: false,
    });
  });

  it("row 4: no record and a clean document", () => {
    expect(statusText(inputWith({}))).toEqual({
      text: "CDD: not analyzed",
      severity: "information",
      busy: false,
    });
  });

  it("row 5: measured with units shows the highest total and the limit of that unit", () => {
    const units = [unit("Order", 4, 10), unit("Invoice", 16, 12), unit("Price", 9, 20)];

    expect(statusOfRecord({ ...recordOfState("measured"), units })).toEqual({
      text: "CDD: max ICP 16 / 12",
      severity: "information",
      busy: false,
    });
  });

  it("row 5 also applies to a dirty document with a record", () => {
    const record = { ...recordOfState("measured"), units: [unit("Order", 4, 10)], isStale: true };

    expect(statusText(inputWith({ isDirty: true, record })).text).toBe("CDD: max ICP 4 / 10");
  });

  it("row 5 counts only the units declared in the document", () => {
    const declaredElsewhere = { ...unit("Invoice", 16, 12), isDeclaredInDocument: false };
    const units = [unit("Order", 4, 10), declaredElsewhere];

    expect(statusOfRecord({ ...recordOfState("measured"), units }).text).toBe(
      "CDD: max ICP 4 / 10",
    );
  });

  it("row 6: measured with only units declared in another file", () => {
    const units = [{ ...unit("Order", 4, 10), isDeclaredInDocument: false }];

    expect(statusOfRecord({ ...recordOfState("measured"), units }).text).toBe("CDD: no code units");
  });

  it("row 6: measured with zero units", () => {
    expect(statusOfRecord(recordOfState("measured"))).toEqual({
      text: "CDD: no code units",
      severity: "information",
      busy: false,
    });
  });

  it("row 7: not-applicable", () => {
    expect(statusOfRecord(recordOfState("not-applicable"))).toEqual({
      text: "CDD: file not in the CDD configuration",
      severity: "information",
      busy: false,
    });
  });

  it("row 8: no-config has the command cdd.createConfiguration", () => {
    expect(statusOfRecord(recordOfState("no-config"))).toEqual({
      text: "CDD: no cdd.config.yaml",
      severity: "information",
      busy: false,
      commandId: "cdd.createConfiguration",
    });
  });

  it("row 9: no-binary has the command cdd.installBinary", () => {
    expect(statusOfRecord(recordOfState("no-binary"))).toEqual({
      text: "CDD: binary not found",
      severity: "warning",
      busy: false,
      commandId: "cdd.installBinary",
    });
  });

  it("row 10: invalid-binary has the command cdd.selectBinary", () => {
    expect(statusOfRecord(recordOfState("invalid-binary"))).toEqual({
      text: "CDD: configured binary not valid",
      severity: "warning",
      busy: false,
      commandId: "cdd.selectBinary",
    });
  });

  it("names the version of an unsupported binary, with the command cdd.installBinary", () => {
    const record: DocumentRecord = { ...recordOfState("unsupported-binary"), detail: "v0.8.0" };

    expect(statusOfRecord(record)).toEqual({
      text: "CDD: cdd v0.8.0 is not supported",
      severity: "warning",
      busy: false,
      commandId: "cdd.installBinary",
    });
  });

  it("shows a path with a comma as a file that is not supported", () => {
    expect(statusOfRecord(recordOfState("unsupported-path")).text).toBe("CDD: file not supported");
  });

  it.each([
    ["cdd.installBinary", false],
    ["cdd.selectBinary", true],
  ])("row 10: outdated-binary has the command %s", (commandId, isConfiguredBinary) => {
    const record: DocumentRecord = {
      ...recordOfState("outdated-binary"),
      detail: "v0.6.0",
      isConfiguredBinary,
    };

    expect(statusOfRecord(record)).toEqual({
      text: "CDD: update cdd v0.6.0 to v0.7.0 or later",
      severity: "warning",
      busy: false,
      commandId,
    });
  });

  it("row 11: output-file-configured", () => {
    expect(statusOfRecord(recordOfState("output-file-configured"))).toEqual({
      text: "CDD: reporter.outputFile is not supported in the editor",
      severity: "warning",
      busy: false,
    });
  });

  it("row 12: warning shows the detail", () => {
    const record = { ...recordOfState("warning"), detail: "syntax error at 3:14" };

    expect(statusOfRecord(record)).toEqual({
      text: "CDD: syntax error at 3:14",
      severity: "warning",
      busy: false,
    });
  });

  it("row 13: error has the command cdd.showOutput", () => {
    expect(statusOfRecord(recordOfState("error"))).toEqual({
      text: "CDD: analysis failed",
      severity: "error",
      busy: false,
      commandId: "cdd.showOutput",
    });
  });
});
