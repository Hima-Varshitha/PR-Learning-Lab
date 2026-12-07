import argon2 from "argon2";

const ARGON2_OPTIONS = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32,
});

export async function hashPassword(plainTextPassword) {
  return argon2.hash(plainTextPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash, plainTextPassword) {
  try {
    return await argon2.verify(passwordHash, plainTextPassword);
  } catch {
    return false;
  }
}

export function passwordHashNeedsUpgrade(passwordHash) {
  try {
    return argon2.needsRehash(passwordHash, ARGON2_OPTIONS);
  } catch {
    return true;
  }
}
