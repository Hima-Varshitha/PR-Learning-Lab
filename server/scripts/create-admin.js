import { randomBytes } from "node:crypto";
import process from "node:process";

import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { User } from "../src/models/user.model.js";
import { hashPassword } from "../src/utils/password.js";

function validateArguments(email, firstName, lastName) {
  if (!email || !firstName || !lastName) {
    throw new Error(
      'Usage: npm run create-admin -- "email@example.com" "First Name" "Last Name"',
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedFirstName = firstName.trim();
  const normalizedLastName = lastName.trim();

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new Error("Enter a valid administrator email address.");
  }

  if (
    normalizedFirstName.length < 1 ||
    normalizedFirstName.length > 60 ||
    normalizedLastName.length < 1 ||
    normalizedLastName.length > 60
  ) {
    throw new Error(
      "Administrator first and last names must contain between 1 and 60 characters.",
    );
  }

  return {
    email: normalizedEmail,
    firstName: normalizedFirstName,
    lastName: normalizedLastName,
  };
}

async function createAdministrator() {
  const [emailArgument, firstNameArgument, lastNameArgument] =
    process.argv.slice(2);

  const administratorDetails = validateArguments(
    emailArgument,
    firstNameArgument,
    lastNameArgument,
  );

  await connectDatabase();

  const existingUser = await User.exists({
    email: administratorDetails.email,
  });

  if (existingUser) {
    throw new Error(
      "A user with this email address already exists. No account was modified.",
    );
  }

  const temporaryPassword = randomBytes(24).toString("base64url");
  const passwordHash = await hashPassword(temporaryPassword);

  await User.create({
    ...administratorDetails,
    passwordHash,
    role: "admin",
    status: "active",
    isEmailVerified: true,
    mustChangePassword: true,
  });

  process.stdout.write(
    [
      "",
      "Administrator created successfully.",
      `Email: ${administratorDetails.email}`,
      `Temporary password: ${temporaryPassword}`,
      "",
      "Store this password securely.",
      "It will not be displayed again.",
      "The administrator must change it after the first login.",
      "",
    ].join("\n"),
  );
}

try {
  await createAdministrator();
} catch (error) {
  process.stderr.write(`Administrator creation failed: ${error.message}\n`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}