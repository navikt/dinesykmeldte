import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import { SchemaLink } from "@apollo/client/link/schema";
import { createAppRouterResolverContextType } from "../auth/withAuthenticatedApiRoute";
import { cacheConfig, errorLink } from "./apollo";
import schema from "./schema";

export function createSsrApolloClient(request: Request): ApolloClient {
  return new ApolloClient({
    ssrMode: true,
    defaultOptions: {
      watchQuery: { notifyOnNetworkStatusChange: false },
    },
    cache: new InMemoryCache(cacheConfig),
    link: ApolloLink.from([
      errorLink,
      new SchemaLink({
        schema,
        context: () => createAppRouterResolverContextType(request),
      }),
    ]),
  });
}
