/**
 * Schema-driven input validation for all What If Lab simulators.
 * Never silently substitutes invalid or missing required inputs.
 */

export function getDefaultInputs(inputSchemas) {
  const defaults = {};
  for (const field of inputSchemas) {
    defaults[field.key] = field.defaultValue;
  }
  return defaults;
}

export function validateSimulatorInputs(inputSchemas, rawInputs, customValidator) {
  const errors = {};
  const normalized = {};

  if (!rawInputs || typeof rawInputs !== "object") {
    return {
      valid: false,
      errors: { _form: "Input values are missing or malformed." },
      normalized: {},
    };
  }

  for (const field of inputSchemas) {
    const rawVal = Object.prototype.hasOwnProperty.call(rawInputs, field.key)
      ? rawInputs[field.key]
      : undefined;

    const isEmpty =
      rawVal === undefined ||
      rawVal === null ||
      (typeof rawVal === "string" && rawVal.trim() === "");

    if (isEmpty) {
      if (field.required !== false) {
        errors[field.key] = `${field.label} is required.`;
      } else {
        normalized[field.key] = field.defaultValue;
      }
      continue;
    }

    if (field.type === "select") {
      const allowed = (field.options || []).map((opt) => opt.value);
      if (!allowed.includes(rawVal)) {
        errors[field.key] = `Please choose a valid option for ${field.label}.`;
      } else {
        normalized[field.key] = rawVal;
      }
      continue;
    }

    if (field.type === "boolean") {
      if (typeof rawVal !== "boolean") {
        errors[field.key] = `${field.label} must be true or false.`;
      } else {
        normalized[field.key] = rawVal;
      }
      continue;
    }

    const numericVal = typeof rawVal === "number" ? rawVal : Number(rawVal);

    if (!Number.isFinite(numericVal)) {
      errors[field.key] = `${field.label} must be a valid number.`;
      continue;
    }

    if (field.type === "integer" && !Number.isInteger(numericVal)) {
      errors[field.key] = `${field.label} must be a whole number.`;
      continue;
    }

    if (typeof field.min === "number" && numericVal < field.min) {
      errors[field.key] = `${field.label} must be at least ${field.min}.`;
      continue;
    }

    if (typeof field.max === "number" && numericVal > field.max) {
      errors[field.key] = `${field.label} cannot exceed ${field.max}.`;
      continue;
    }

    normalized[field.key] = numericVal;
  }

  if (Object.keys(errors).length === 0 && typeof customValidator === "function") {
    const crossErrors = customValidator(normalized);
    if (crossErrors && typeof crossErrors === "object") {
      for (const [key, message] of Object.entries(crossErrors)) {
        if (message) {
          errors[key] = message;
        }
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized,
  };
}
