/**
 * YouTube API Type Definitions
 * These interfaces define the structure of data we receive from YouTube API
 */

// ====== VIDEO TYPES ======

/**
 * Thumbnail image data
 */
export interface YoutubeThumbnail {
  url: string;
  width: number;
  height: number;
}

/**
 * Collection of thumbnails in different sizes
 */
export interface YoutubeThumbnails {
  default: YoutubeThumbnail;
  medium: YoutubeThumbnail;
  high: YoutubeThumbnail;
  standard?: YoutubeThumbnail;
  maxres?: YoutubeThumbnail;
}

/**
 * Video snippet - basic information about the video
 */
export interface YoutubeVideoSnippet {
  publishedAt: string;
  channelId: string;
  title: string;
  description: string;
  thumbnails: YoutubeThumbnails;
  channelTitle: string;
  tags?: string[];
  categoryId: string;
  liveBroadcastContent: string;
  localized: {
    title: string;
    description: string;
  };
}

/**
 * Video statistics - view counts, likes, etc.
 */
export interface YoutubeVideoStatistics {
  viewCount: string;
  likeCount: string;
  favoriteCount: string;
  commentCount: string;
}

/**
 * Video content details - duration, dimension, etc.
 */
export interface YoutubeVideoContentDetails {
  duration: string; // ISO 8601 format (e.g., "PT4M13S")
  dimension: string; // "2d" or "3d"
  definition: string; // "sd" or "hd"
  caption: string; // "true" or "false"
  licensedContent: boolean;
  projection: string; // "rectangular" or "360"
}

/**
 * Complete video item from YouTube API
 */
export interface YoutubeVideo {
  kind: string;
  etag: string;
  id: string;
  snippet: YoutubeVideoSnippet;
  statistics?: YoutubeVideoStatistics;
  contentDetails?: YoutubeVideoContentDetails;
}

// ====== SEARCH TYPES ======

/**
 * Search result ID (can be video, channel, or playlist)
 */
export interface YoutubeSearchResultId {
  kind: string;
  videoId?: string;
  channelId?: string;
  playlistId?: string;
}

/**
 * Individual search result
 */
export interface YoutubeSearchResult {
  kind: string;
  etag: string;
  id: YoutubeSearchResultId;
  snippet: YoutubeVideoSnippet;
}

// ====== API RESPONSE TYPES ======

/**
 * Page info for paginated results
 */
export interface YoutubePageInfo {
  totalResults: number;
  resultsPerPage: number;
}

/**
 * Generic YouTube API list response
 */
export interface YoutubeListResponse<T> {
  kind: string;
  etag: string;
  nextPageToken?: string;
  prevPageToken?: string;
  pageInfo: YoutubePageInfo;
  items: T[];
}

/**
 * Video list response
 */
export type YoutubeVideoListResponse = YoutubeListResponse<YoutubeVideo>;

/**
 * Search list response
 */
export type YoutubeSearchListResponse =
  YoutubeListResponse<YoutubeSearchResult>;

// ====== REQUEST PARAMETERS ======

/**
 * Parameters for searching videos
 */
export interface YoutubeSearchParams {
  q: string; // Search query
  maxResults?: number; // Default: 25, Max: 50
  pageToken?: string; // For pagination
  order?:
    | "date"
    | "rating"
    | "relevance"
    | "title"
    | "videoCount"
    | "viewCount";
  type?: "video" | "channel" | "playlist";
  videoDuration?: "short" | "medium" | "long"; // short: <4min, medium: 4-20min, long: >20min
  videoDefinition?: "high" | "standard";
  regionCode?: string; // e.g., "US", "GB"
}

/**
 * Parameters for getting video details
 */
export interface YoutubeVideoParams {
  id: string | string[]; // Single video ID or array of IDs
  part?: string[]; // Default: ['snippet', 'statistics', 'contentDetails']
}

// ====== ERROR TYPES ======

/**
 * YouTube API Error response
 */
export interface YoutubeApiError {
  error: {
    code: number;
    message: string;
    errors: Array<{
      message: string;
      domain: string;
      reason: string;
    }>;
  };
}

/**
 * Custom error class for YouTube API errors
 */
export class YoutubeServiceError extends Error {
  code: number;
  originalError?: any;

  constructor(message: string, code: number = 500, originalError?: any) {
    super(message);
    this.name = "YoutubeServiceError";
    this.code = code;
    this.originalError = originalError;
  }
}
