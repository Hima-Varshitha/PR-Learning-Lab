import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const nameSchema = (fieldName) =>
  z
    .string({
      error: `${fieldName} is required.`,
    })
    .trim()
    .min(1, `${fieldName} is required.`)
    .max(60, `${fieldName} cannot exceed 60 characters.`)
    .regex(
      /^[\p{L}\p{M}' -]+$/u,
      `${fieldName} may contain only letters, spaces, apostrophes, and hyphens.`,
    );

const emailSchema = z
  .string({
    error: "Email address is required.",
  })
  .trim()
  .min(1, "Email address is required.")
  .max(254, "Email address cannot exceed 254 characters.")
  .email("Enter a valid email address.")
  .transform((email) => email.toLowerCase());

const registrationPasswordSchema = z
  .string({
    error: "Password is required.",
  })
  .min(15, "Password must contain at least 15 characters.")
  .max(128, "Password cannot exceed 128 characters.");

const loginPasswordSchema = z
  .string({
    error: "Password is required.",
  })
  .min(1, "Password is required.")
  .max(128, "Password cannot exceed 128 characters.");

const registerBodySchema = z
  .object({
    firstName: nameSchema("First name"),
    lastName: nameSchema("Last name"),
    email: emailSchema,
    password: registrationPasswordSchema,
    passwordConfirmation: z.string({
      error: "Password confirmation is required.",
    }),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.password !== data.passwordConfirmation) {
      context.addIssue({
        code: "custom",
        path: ["passwordConfirmation"],
        message: "Password confirmation does not match.",
      });
    }
  })
  .transform(({ passwordConfirmation, ...validatedData }) => {
    void passwordConfirmation;
    return validatedData;
  });

const loginBodySchema = z
  .object({
    email: emailSchema,
    password: loginPasswordSchema,
  })
  .strict();

const changePasswordBodySchema = z
  .object({
    currentPassword: loginPasswordSchema,
    newPassword: registrationPasswordSchema,
    newPasswordConfirmation: z.string({
      error: "New password confirmation is required.",
    }),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.newPassword !== data.newPasswordConfirmation) {
      context.addIssue({
        code: "custom",
        path: ["newPasswordConfirmation"],
        message: "New password confirmation does not match.",
      });
    }

    if (data.currentPassword === data.newPassword) {
      context.addIssue({
        code: "custom",
        path: ["newPassword"],
        message:
          "The new password must be different from the current password.",
      });
    }
  })
  .transform(
    ({ newPasswordConfirmation, ...validatedData }) => {
      void newPasswordConfirmation;
      return validatedData;
    },
  );

export const registerRequestSchema = Object.freeze({
  body: registerBodySchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const loginRequestSchema = Object.freeze({
  body: loginBodySchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const changePasswordRequestSchema = Object.freeze({
  body: changePasswordBodySchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});