import type { ApolloServerPlugin } from "@apollo/server";
import { browserEnv } from "../utils/env";

/**
 * Exposes the running build version so the client's versionDiffLink can
 * detect a new deployment and mark the app as stale.
 */
export const versionHeaderPlugin: ApolloServerPlugin = {
  async requestDidStart() {
    return {
      async willSendResponse({ response }) {
        response.http.headers.set("x-server-version", browserEnv.version);
      },
    };
  },
};
