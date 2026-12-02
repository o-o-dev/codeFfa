import { publicProcedure, createTRPCRouter } from "../trpc";

export const healthcheckRouter = createTRPCRouter({
  ping: publicProcedure.query(() => ({
    ok: true,
    time: new Date().toISOString(),
  })),
});
