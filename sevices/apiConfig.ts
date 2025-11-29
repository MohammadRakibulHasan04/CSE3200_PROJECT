import axios, { AxiosError, AxiosInstance } from "axios";

export interface ApiConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
}

export interface ApiErrorResponse {
  message: string;
  status: number;
  data?: any;
}

export const createApiInstance = (config: ApiConfig): AxiosInstance => {
  const instance = axios.create({
    baseURL: config.baseURL,
    timeout: config.timeout || 30000, // Default 30 seconds
    headers: {
      "Content-Type": "application/json",
      ...config.headers,
    },
  });

  instance.interceptors.request.use(
    (config) => {
      if (__DEV__) {
        console.log(
          "📤 API Request:",
          config.method?.toUpperCase(),
          config.url
        );
      }
      return config;
    },
    (error) => {
      console.error("❌ Request Error:", error);
      return Promise.reject(error);
    }
  );

  instance.interceptors.response.use(
    (response) => {
      // Log response in development
      if (__DEV__) {
        console.log("📥 API Response:", response.status, response.config.url);
      }
      return response;
    },
    (error: AxiosError) => {
      // Handle errors globally
      const apiError = handleApiError(error);
      console.error("❌ API Error:", apiError);
      return Promise.reject(apiError);
    }
  );

  return instance;
};

export const handleApiError = (error: AxiosError): ApiErrorResponse => {
  if (error.response) {
    // Server responded with error status
    const responseData = error.response.data as any;
    return {
      message: responseData?.error?.message || error.message,
      status: error.response.status,
      data: error.response.data,
    };
  } else if (error.request) {
    // Request made but no response
    return {
      message: "No response from server. Check your internet connection.",
      status: 0,
    };
  } else {
    // Error in request configuration
    return {
      message: error.message || "An unexpected error occurred",
      status: -1,
    };
  }
};

export const buildQueryParams = (params: Record<string, any>): string => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      if (Array.isArray(value)) {
        searchParams.append(key, value.join(","));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });

  return searchParams.toString();
};

export const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    if (maxRetries === 0) {
      throw error;
    }

    console.log(`⏳ Retrying... (${maxRetries} attempts left)`);
    await new Promise((resolve) => setTimeout(resolve, delay));

    return retryWithBackoff(fn, maxRetries - 1, delay * 2);
  }
};
