// Small checks of parsed JSON. Each check tells whether a value has the expected shape.
export type JsonCheck = (value: unknown) => boolean;

export const isString: JsonCheck = (value) => typeof value === "string";

export const isNumber: JsonCheck = (value) => typeof value === "number";

export const isBoolean: JsonCheck = (value) => typeof value === "boolean";

export function arrayOf(isItem: JsonCheck): JsonCheck {
  return (value) => Array.isArray(value) && value.every((item) => isItem(item));
}

export function optional(check: JsonCheck): JsonCheck {
  return (value) => value === undefined || check(value);
}

export function oneOf(allowedValues: readonly unknown[]): JsonCheck {
  return (value) => allowedValues.includes(value);
}

// Fields that the checks do not name can have any value.
export function objectOf(fieldChecks: Record<string, JsonCheck>): JsonCheck {
  return (value) => {
    const isPlainObject = typeof value === "object" && value !== null && !Array.isArray(value);
    const fields = value as Record<string, unknown>;
    return (
      isPlainObject && Object.entries(fieldChecks).every(([name, check]) => check(fields[name]))
    );
  };
}
