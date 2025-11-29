/**
 * YouTube API Service
 * Handles all YouTube Data API v3 operations
 *
 * Features:
 * - Search videos
 * - Get video details
 * - Get trending videos
 * - Get channel information
 * - Caching for better performance
 * - Error handling
 */

import {
  YoutubeSearchListResponse,
  YoutubeSearchParams,
  YoutubeServiceError,
  YoutubeVideo,
  YoutubeVideoListResponse,
  YoutubeVideoParams,
} from "@/types/youtube";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AxiosInstance } from "axios";
import {
  buildQueryParams,
  createApiInstance,
  retryWithBackoff,
} from "./apiConfig";

// ====== CONFIGURATION ======

const YOUTUBE_API_BASE_URL = "https://www.googleapis.com/youtube/v3";
const YOUTUBE_API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

// Cache keys
const CACHE_KEYS = {
  TRENDING: "youtube_trending",
  SEARCH: "youtube_search",
  VIDEO_DETAILS: "youtube_video",
};

// Cache durations
const CACHE_DURATION = {
  SHORT: 5 * 60 * 1000, // 5 minutes
  MEDIUM: 30 * 60 * 1000, // 30 minutes
  LONG: 24 * 60 * 60 * 1000, // 24 hours
};

const validateApiKey = (): void => {
  if (!YOUTUBE_API_KEY) {
    throw new YoutubeServiceError(
      "YouTube API key is missing. Please add EXPO_PUBLIC_YOUTUBE_API_KEY to your .env file",
      500
    );
  }
};

// ====== API INSTANCE ======

/**
 * Create YouTube API instance with base configuration
 */
const youtubeApi: AxiosInstance = createApiInstance({
  baseURL: YOUTUBE_API_BASE_URL,
  timeout: 15000,
});

// ====== CACHING UTILITIES ======

/**
 * Cached data structure
 */
interface CachedData<T> {
  data: T;
  timestamp: number;
}

/**
 * Saves data to cache
 *
 * @param key - Cache key
 * @param data - Data to cache
 */
const saveToCache = async <T>(key: string, data: T): Promise<void> => {
  try {
    const cacheData: CachedData<T> = {
      data,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(key, JSON.stringify(cacheData));
    if (__DEV__) {
      console.log("💾 Cached:", key);
    }
  } catch (error) {
    console.error("Failed to save to cache:", error);
  }
};

/**
 * Gets data from cache if not expired
 *
 * @param key - Cache key
 * @param maxAge - Maximum age in milliseconds
 * @returns Cached data or null if expired/not found
 */
const getFromCache = async <T>(
  key: string,
  maxAge: number
): Promise<T | null> => {
  try {
    const cached = await AsyncStorage.getItem(key);
    if (!cached) return null;

    const cachedData: CachedData<T> = JSON.parse(cached);
    const age = Date.now() - cachedData.timestamp;

    if (age < maxAge) {
      if (__DEV__) {
        console.log("📦 Cache hit:", key, `(${Math.round(age / 1000)}s old)`);
      }
      return cachedData.data;
    }

    // Cache expired
    if (__DEV__) {
      console.log("⏰ Cache expired:", key);
    }
    await AsyncStorage.removeItem(key);
    return null;
  } catch (error) {
    console.error("Failed to get from cache:", error);
    return null;
  }
};

/**
 * Clears all YouTube cache
 */
export const clearYoutubeCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const youtubeKeys = keys.filter((key) => key.startsWith("youtube_"));
    await AsyncStorage.multiRemove(youtubeKeys);
    console.log("🗑️ YouTube cache cleared");
  } catch (error) {
    console.error("Failed to clear cache:", error);
  }
};

// ====== YOUTUBE API FUNCTIONS ======

/**
 * Search for videos on YouTube
 *
 * @param params - Search parameters
 * @param useCache - Whether to use cached results (default: true)
 * @returns Promise with search results
 *
 * @example
 * ```ts
 * const results = await searchVideos({
 *   q: 'React Native tutorial',
 *   maxResults: 25,
 *   order: 'relevance'
 * });
 * ```
 */
export const searchVideos = async (
  params: YoutubeSearchParams,
  useCache: boolean = true
): Promise<YoutubeSearchListResponse> => {
  validateApiKey();

  const cacheKey = `${CACHE_KEYS.SEARCH}_${params.q}_${
    params.maxResults || 25
  }`;

  // Check cache first
  if (useCache) {
    const cached = await getFromCache<YoutubeSearchListResponse>(
      cacheKey,
      CACHE_DURATION.SHORT
    );
    if (cached) return cached;
  }

  try {
    const queryParams = buildQueryParams({
      key: YOUTUBE_API_KEY,
      part: "snippet",
      type: params.type || "video",
      q: params.q,
      maxResults: params.maxResults || 25,
      pageToken: params.pageToken,
      order: params.order || "relevance",
      videoDuration: params.videoDuration,
      videoDefinition: params.videoDefinition,
      regionCode: params.regionCode,
    });

    const response = await retryWithBackoff(() =>
      youtubeApi.get<YoutubeSearchListResponse>(`/search?${queryParams}`)
    );

    const data = response.data;

    // Save to cache
    await saveToCache(cacheKey, data);

    return data;
  } catch (error: any) {
    throw new YoutubeServiceError(
      error.message || "Failed to search videos",
      error.status || 500,
      error
    );
  }
};

/**
 * Get detailed information about specific video(s)
 *
 * @param params - Video parameters (ID or array of IDs)
 * @param useCache - Whether to use cached results (default: true)
 * @returns Promise with video details
 *
 * @example
 * ```ts
 * // Single video
 * const video = await getVideoDetails({ id: 'dQw4w9WgXcQ' });
 *
 * // Multiple videos
 * const videos = await getVideoDetails({
 *   id: ['dQw4w9WgXcQ', 'jNQXAC9IVRw']
 * });
 * ```
 */
export const getVideoDetails = async (
  params: YoutubeVideoParams,
  useCache: boolean = true
): Promise<YoutubeVideo[]> => {
  validateApiKey();

  const videoId = Array.isArray(params.id) ? params.id.join(",") : params.id;
  const cacheKey = `${CACHE_KEYS.VIDEO_DETAILS}_${videoId}`;

  // Check cache first
  if (useCache) {
    const cached = await getFromCache<YoutubeVideo[]>(
      cacheKey,
      CACHE_DURATION.MEDIUM
    );
    if (cached) return cached;
  }

  try {
    const parts = params.part || ["snippet", "statistics", "contentDetails"];
    const queryParams = buildQueryParams({
      key: YOUTUBE_API_KEY,
      part: parts.join(","),
      id: videoId,
    });

    const response = await retryWithBackoff(() =>
      youtubeApi.get<YoutubeVideoListResponse>(`/videos?${queryParams}`)
    );

    const videos = response.data.items;

    if (videos.length === 0) {
      throw new YoutubeServiceError("Video not found", 404);
    }

    // Save to cache
    await saveToCache(cacheKey, videos);

    return videos;
  } catch (error: any) {
    throw new YoutubeServiceError(
      error.message || "Failed to get video details",
      error.status || 500,
      error
    );
  }
};

/**
 * Get trending videos by region
 *
 * @param regionCode - Country code (e.g., 'US', 'GB', 'IN')
 * @param maxResults - Number of results (default: 25, max: 50)
 * @param useCache - Whether to use cached results (default: true)
 * @returns Promise with trending videos
 *
 * @example
 * ```ts
 * const trending = await getTrendingVideos('US', 20);
 * ```
 */
export const getTrendingVideos = async (
  regionCode: string = "US",
  maxResults: number = 25,
  useCache: boolean = true
): Promise<YoutubeVideo[]> => {
  validateApiKey();

  const cacheKey = `${CACHE_KEYS.TRENDING}_${regionCode}_${maxResults}`;

  // Check cache first
  if (useCache) {
    const cached = await getFromCache<YoutubeVideo[]>(
      cacheKey,
      CACHE_DURATION.MEDIUM
    );
    if (cached) return cached;
  }

  try {
    const queryParams = buildQueryParams({
      key: YOUTUBE_API_KEY,
      part: "snippet,statistics,contentDetails",
      chart: "mostPopular",
      regionCode,
      maxResults,
    });

    const response = await retryWithBackoff(() =>
      youtubeApi.get<YoutubeVideoListResponse>(`/videos?${queryParams}`)
    );

    const videos = response.data.items;

    // Save to cache
    await saveToCache(cacheKey, videos);

    return videos;
  } catch (error: any) {
    throw new YoutubeServiceError(
      error.message || "Failed to get trending videos",
      error.status || 500,
      error
    );
  }
};

/**
 * Get videos from a specific category
 *
 * @param categoryId - YouTube category ID
 * @param regionCode - Country code (default: 'US')
 * @param maxResults - Number of results (default: 25)
 * @returns Promise with videos in category
 *
 * @example
 * ```ts
 * // Get gaming videos (category ID: 20)
 * const gamingVideos = await getVideosByCategory('20', 'US', 30);
 * ```
 */
export const getVideosByCategory = async (
  categoryId: string,
  regionCode: string = "US",
  maxResults: number = 25
): Promise<YoutubeVideo[]> => {
  validateApiKey();

  try {
    const queryParams = buildQueryParams({
      key: YOUTUBE_API_KEY,
      part: "snippet,statistics,contentDetails",
      chart: "mostPopular",
      regionCode,
      videoCategoryId: categoryId,
      maxResults,
    });

    const response = await retryWithBackoff(() =>
      youtubeApi.get<YoutubeVideoListResponse>(`/videos?${queryParams}`)
    );

    return response.data.items;
  } catch (error: any) {
    throw new YoutubeServiceError(
      error.message || "Failed to get videos by category",
      error.status || 500,
      error
    );
  }
};

/**
 * Get related videos for a specific video
 *
 * @param videoId - Video ID to find related videos for
 * @param maxResults - Number of results (default: 25)
 * @returns Promise with related videos
 *
 * @example
 * ```ts
 * const related = await getRelatedVideos('dQw4w9WgXcQ', 10);
 * ```
 */
export const getRelatedVideos = async (
  videoId: string,
  maxResults: number = 25
): Promise<YoutubeSearchListResponse> => {
  validateApiKey();

  try {
    const queryParams = buildQueryParams({
      key: YOUTUBE_API_KEY,
      part: "snippet",
      type: "video",
      relatedToVideoId: videoId,
      maxResults,
    });

    const response = await retryWithBackoff(() =>
      youtubeApi.get<YoutubeSearchListResponse>(`/search?${queryParams}`)
    );

    return response.data;
  } catch (error: any) {
    throw new YoutubeServiceError(
      error.message || "Failed to get related videos",
      error.status || 500,
      error
    );
  }
};

// ====== HELPER FUNCTIONS ======

/**
 * Parse ISO 8601 duration to seconds
 *
 * @param duration - ISO 8601 duration (e.g., "PT4M13S")
 * @returns Duration in seconds
 *
 * @example
 * ```ts
 * parseDuration('PT4M13S') // Returns: 253 (4 minutes 13 seconds)
 * ```
 */
export const parseDuration = (duration: string): number => {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;

  const hours = parseInt(match[1] || "0");
  const minutes = parseInt(match[2] || "0");
  const seconds = parseInt(match[3] || "0");

  return hours * 3600 + minutes * 60 + seconds;
};

/**
 * Format duration to readable string
 *
 * @param seconds - Duration in seconds
 * @returns Formatted duration string
 *
 * @example
 * ```ts
 * formatDuration(253) // Returns: "4:13"
 * formatDuration(3661) // Returns: "1:01:01"
 * ```
 */
export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
};

/**
 * Format view count to readable string
 *
 * @param count - View count string
 * @returns Formatted view count
 *
 * @example
 * ```ts
 * formatViewCount('1234567') // Returns: "1.2M"
 * formatViewCount('12345') // Returns: "12.3K"
 * ```
 */
export const formatViewCount = (count: string): string => {
  const num = parseInt(count);
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return count;
};
