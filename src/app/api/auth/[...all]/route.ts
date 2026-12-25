import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// Better Auth's endpoints: Google's callback, sign out and so on.
export const { GET, POST } = toNextJsHandler({ handler: (request: Request) => getAuth().handler(request) });
