import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { createEmailPasswordSession } from "./emailPasswordAuth";
import { createGoogleSession } from "./googleAuth";
import { publicProcedure, router } from "./_core/trpc";
import { clinicRouter } from "./routers/clinic";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    signInWithGoogle: publicProcedure.input(z.object({ idToken: z.string().min(100) })).mutation(async ({ ctx, input }) => {
      try {
        const { sessionToken, user } = await createGoogleSession(input.idToken);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
        return { user };
      } catch (error) {
        console.warn("[GoogleAuth] Sign-in rejected", error instanceof Error ? error.message : String(error));
        throw new TRPCError({ code: "UNAUTHORIZED", message: "تعذر التحقق من تسجيل الدخول عبر Google." });
      }
    }),
    signInWithEmailPassword: publicProcedure.input(z.object({ idToken: z.string().min(100), phone: z.string().trim().min(8).max(24).optional() })).mutation(async ({ ctx, input }) => {
      try {
        const { sessionToken, user } = await createEmailPasswordSession(input.idToken, input.phone);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
        return { user };
      } catch (error) {
        console.warn("[EmailPasswordAuth] Sign-in rejected", error instanceof Error ? error.message : String(error));
        throw new TRPCError({ code: "UNAUTHORIZED", message: "تعذر التحقق من تسجيل الدخول بالبريد وكلمة المرور." });
      }
    }),
  }),
  clinic: clinicRouter,
});

export type AppRouter = typeof appRouter;
