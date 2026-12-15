import {
  ApolloClient,
  ApolloLink,
  CombinedGraphQLErrors,
  HttpLink,
  InMemoryCache,
  type InMemoryCacheConfig,
  ServerError,
} from "@apollo/client";
import { ErrorLink } from "@apollo/client/link/error";
import { RetryLink } from "@apollo/client/link/retry";
import { logger } from "@navikt/next-logger";
import { map } from "rxjs";
import metadataSlice from "../state/metadataSlice";
import { store } from "../state/store";
import { browserEnv } from "../utils/env";
import possibleTypesGenerated from "./queries/possible-types.generated";

export const cacheConfig: Pick<
  InMemoryCacheConfig,
  "possibleTypes" | "typePolicies"
> = {
  possibleTypes: possibleTypesGenerated.possibleTypes,
  typePolicies: {
    PreviewSykmeldt: { keyFields: ["narmestelederId"] },
  },
};

export const versionDiffLink = new ApolloLink((operation, forward) => {
  return forward(operation).pipe(
    map((response) => {
      const serverVersion = operation
        .getContext()
        .response?.headers.get("x-server-version");

      if (
        serverVersion &&
        serverVersion !== browserEnv.version &&
        !store.getState().metadata.stale
      ) {
        store.dispatch(metadataSlice.actions.setStale());
      }

      return response;
    }),
  );
});

export function createClientApolloClient(): ApolloClient {
  const httpLink = new HttpLink({
    uri: `${browserEnv.publicPath ?? ""}/api/graphql`,
    headers: {
      "x-client-version": browserEnv.version,
    },
  });

  return new ApolloClient({
    ssrMode: typeof window === "undefined",
    defaultOptions: {
      watchQuery: { notifyOnNetworkStatusChange: false },
    },
    cache: new InMemoryCache(cacheConfig),
    link: ApolloLink.from([
      errorLink,
      new RetryLink({
        attempts: { max: 3 },
      }),
      versionDiffLink.concat(httpLink),
    ]),
  });
}

export const errorLink = new ErrorLink(({ error, operation }) => {
  if (CombinedGraphQLErrors.is(error)) {
    error.errors.forEach(({ locations, path, extensions }) => {
      if (extensions?.serverLogged === true) return;
      logger.error(
        {
          event: "graphql_request_failed",
          category: "graphql",
          operation: operation.operationName || "anonymous",
          path,
          locations,
          code: extensions?.code,
        },
        "GraphQL request returned an error",
      );
    });
  } else {
    const status = ServerError.is(error) ? error.statusCode : undefined;

    if (status === 401) {
      store.dispatch(metadataSlice.actions.setLoggedOut());
      return;
    }
    if (status === 403) {
      store.dispatch(metadataSlice.actions.setLoggedOut());
      logger.warn(
        { event: "graphql_request_forbidden", status: 403 },
        "GraphQL request was forbidden",
      );
      return;
    }

    logger.error(
      {
        event: "graphql_network_request_failed",
        category: "graphql",
        operation: operation.operationName || "anonymous",
        status,
      },
      "GraphQL network request failed",
    );
  }
});
