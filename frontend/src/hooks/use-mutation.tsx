import { authenticatedFetch } from "../utils/authenticatedFetch";
import { useCallback, useState } from "react";
import { getMessage, isRecord } from "../utils/response";

type MutationBody = Record<string, string | number | boolean | null>;
type MutationMethod = "POST" | "PUT" | "PATCH" | "DELETE";
type MutationOptions = RequestInit & { timeout?: number };

type MutationState = {
  result: unknown;
  error: string | null;
  isLoading: boolean;
  isSuccess: boolean;
};

type Mutation = MutationState & {
  mutate: (
    url: string | undefined,
    body: MutationBody | null | undefined,
    method: MutationMethod,
    otherConfig?: MutationOptions,
  ) => Promise<unknown>;
  reset: () => void;
};

const headers = { "Content-Type": "application/json" };

export function useMutation({ authenticate = true } = {}): Mutation {
  const [state, setState] = useState<MutationState>({
    result: null,
    error: null,
    isLoading: false,
    isSuccess: false,
  });

  function reset(): void {
    setState({
      result: null,
      error: null,
      isLoading: false,
      isSuccess: false,
    });
  }

  const mutate = useCallback(
    async (
      url = "",
      body: MutationBody | null = null,
      method: MutationMethod,
      otherConfig?: MutationOptions,
    ): Promise<unknown> => {
      if (url === "") {
        throw new Error("url was empty");
      }

      if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        throw new Error("Invalid method");
      }

      const controller = new AbortController();

      const TIMEOUT = 5000;

      const timer = setTimeout(
        () => controller.abort(),
        otherConfig?.timeout || TIMEOUT,
      );

      const options: RequestInit = {
        method,
        credentials: "include",
        signal: controller.signal,
        ...otherConfig,
      };

      if (body !== null) {
        options.body = JSON.stringify(body);
        options.headers = { ...headers, ...otherConfig?.headers };
      }

      setState({
        result: null,
        error: null,
        isLoading: true,
        isSuccess: false,
      });

      try {
        const response = await (authenticate ? authenticatedFetch : fetch)(url, options);

        clearTimeout(timer);

        if (!response.ok) {
          const errorData: unknown = await response.json();
          throw new Error(getMessage(errorData) || "Something went wrong");
        }

        const data: unknown = await response.json();

        setState({
          result: data,
          error: null,
          isLoading: false,
          isSuccess: true,
        });

        return data;
      } catch (error) {
        clearTimeout(timer);

        let message = getMessage(error) || "Something went wrong";

        if (isRecord(error) && error.name === "AbortError") {
          message = "Request timed out";
        }

        setState({
          result: null,
          error: message,
          isLoading: false,
          isSuccess: false,
        });
        throw error;
      }
    },
    [authenticate],
  );

  return { mutate, ...state, reset };
}
