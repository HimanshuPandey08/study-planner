import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import prisma from "@/lib/prisma";
import {
  assertStrongPassword,
  assertValidRegistrationInput,
} from "@/lib/security";
import { ensureUserSettings } from "@/lib/server/study-service";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  isAllowedUsername,
  normalizeEmail,
  normalizeUsername,
  validateFullName,
  validateUsernameFormat,
} from "@/lib/validation";

const vercelUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : null;
const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : null;
const vercelBranchUrl = process.env.VERCEL_BRANCH_URL
  ? `https://${process.env.VERCEL_BRANCH_URL}`
  : null;

const authBaseUrl =
  process.env.BETTER_AUTH_URL ||
  vercelProdUrl ||
  vercelUrl ||
  "http://localhost:3000";

const trustedOrigins = Array.from(
  new Set([authBaseUrl, vercelProdUrl, vercelUrl, vercelBranchUrl].filter(Boolean))
);

export const auth = betterAuth({
  appName: "Study Planner",
  baseURL: authBaseUrl,
  trustedOrigins,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
    freshAge: 60 * 60 * 24, // 24 hours
  },
  user: {
    changeEmail: {
      enabled: false,
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        if (!user?.id) return;
        const [{ default: prisma }, { deletePrivateNoteFile }] = await Promise.all([
          import("@/lib/prisma"),
          import("@/lib/storage/note-storage"),
        ]);
        const docs = await prisma.noteDocument.findMany({
          where: { userId: user.id },
          select: { storageProvider: true, storageKey: true },
        });
        if (docs.length > 0) {
          await Promise.allSettled(
            docs.map((doc) =>
              deletePrivateNoteFile({
                storageProvider: doc.storageProvider,
                storageKey: doc.storageKey,
              })
            )
          );
        }
      },
    },
  },
  disabledPaths: [
    "/request-password-reset",
    "/reset-password",
    "/send-verification-email",
    "/verify-email",
    "/change-email",
    "/sign-in/social",
  ],
  rateLimit: {
    enabled: true,
    storage: "memory",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 8 },
      "/sign-in/username": { window: 60, max: 8 },
      "/sign-up/email": { window: 60, max: 8 },
      "/change-password": { window: 60, max: 6 },
      "/delete-user": { window: 60, max: 5 },
      "/is-username-available": { window: 60, max: 40 },
    },
  },
  advanced: {
    useSecureCookies:
      authBaseUrl.startsWith("https://") || process.env.VERCEL === "1",
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          if (user?.id) {
            await ensureUserSettings(prisma, user.id);
          }
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && ctx.body) {
        const clean = assertValidRegistrationInput(ctx.body);
        ctx.body.name = clean.name;
        ctx.body.username = clean.username;
        ctx.body.displayUsername = clean.displayUsername;
        ctx.body.email = clean.email;
      } else if (ctx.path === "/sign-in/email" && ctx.body) {
        if (typeof ctx.body.email === "string") {
          ctx.body.email = normalizeEmail(ctx.body.email);
        }
      } else if (ctx.path === "/sign-in/username" && ctx.body) {
        if (typeof ctx.body.username === "string") {
          ctx.body.username = ctx.body.username.trim();
        }
      } else if (ctx.path === "/update-user" && ctx.body) {
        if (ctx.body.name !== undefined) {
          const nameErr = validateFullName(ctx.body.name);
          if (nameErr) {
            throw APIError.from("BAD_REQUEST", {
              message: nameErr,
              code: "INVALID_NAME",
            });
          }
          ctx.body.name = ctx.body.name.trim();
        }
        if (ctx.body.username !== undefined) {
          const usernameErr = validateUsernameFormat(ctx.body.username);
          if (usernameErr) {
            throw APIError.from("BAD_REQUEST", {
              message: usernameErr,
              code: "INVALID_USERNAME",
            });
          }
          const trimmed = ctx.body.username.trim();
          ctx.body.username = normalizeUsername(trimmed);
          ctx.body.displayUsername = trimmed;
        }
      } else if (ctx.path === "/change-password" && ctx.body) {
        assertStrongPassword(ctx.body.newPassword);
        if (ctx.body.newPassword === ctx.body.currentPassword) {
          throw APIError.from("BAD_REQUEST", {
            message: "New password must be different from your current password.",
            code: "SAME_PASSWORD",
          });
        }
      } else if (ctx.path === "/delete-user") {
        if (
          !ctx.body ||
          typeof ctx.body.password !== "string" ||
          ctx.body.password.length === 0
        ) {
          throw APIError.from("BAD_REQUEST", {
            message: "Current password confirmation is required to delete your account.",
            code: "PASSWORD_REQUIRED",
          });
        }
      }
    }),
  },
  plugins: [
    username({
      minUsernameLength: USERNAME_MIN_LENGTH,
      maxUsernameLength: USERNAME_MAX_LENGTH,
      usernameValidator: isAllowedUsername,
      usernameNormalization: normalizeUsername,
      displayUsernameNormalization: (value) => value.trim(),
      validationOrder: {
        username: "post-normalization",
      },
    }),
    nextCookies(),
  ],
});
