/**
 * Quick Test Component
 * Use this to test the YouTube API integration
 */

import {
  formatDuration,
  formatViewCount,
  getTrendingVideos,
  parseDuration,
  searchVideos,
} from "@/sevices/api";
import { YoutubeVideo } from "@/types/youtube";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function YouTubeTest() {
  const [videos, setVideos] = useState<YoutubeVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testSearch = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log("🔍 Testing search...");

      const results = await searchVideos({
        q: "React Native",
        maxResults: 5,
      });

      console.log("✅ Search successful!");
      console.log(`Found ${results.items.length} videos`);

      // Get detailed info
      const videoIds = results.items
        .map((item) => item.id.videoId)
        .filter(Boolean) as string[];

      const { getVideoDetails } = await import("@/sevices/api");
      const detailedVideos = await getVideoDetails({ id: videoIds });

      setVideos(detailedVideos);
      console.log("✅ Got video details!");
    } catch (err: any) {
      console.error("❌ Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testTrending = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log("🔥 Testing trending...");

      const trending = await getTrendingVideos("US", 5);

      console.log("✅ Trending successful!");
      console.log(`Found ${trending.length} trending videos`);

      setVideos(trending);
    } catch (err: any) {
      console.error("❌ Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>YouTube API Test</Text>

      <View style={styles.buttonContainer}>
        <Button title="Test Search" onPress={testSearch} disabled={loading} />
        <View style={styles.spacer} />
        <Button
          title="Test Trending"
          onPress={testTrending}
          disabled={loading}
        />
      </View>

      {loading && <ActivityIndicator size="large" style={styles.loader} />}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>❌ Error: {error}</Text>
        </View>
      )}

      <ScrollView style={styles.resultsContainer}>
        {videos.map((video, index) => (
          <View key={video.id} style={styles.videoCard}>
            <Text style={styles.videoTitle}>
              {index + 1}. {video.snippet.title}
            </Text>
            <Text style={styles.videoInfo}>
              Channel: {video.snippet.channelTitle}
            </Text>
            {video.statistics && (
              <Text style={styles.videoInfo}>
                Views: {formatViewCount(video.statistics.viewCount)}
              </Text>
            )}
            {video.contentDetails && (
              <Text style={styles.videoInfo}>
                Duration:{" "}
                {formatDuration(parseDuration(video.contentDetails.duration))}
              </Text>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  buttonContainer: {
    marginBottom: 20,
  },
  spacer: {
    height: 10,
  },
  loader: {
    marginVertical: 20,
  },
  errorContainer: {
    backgroundColor: "#fee",
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
  errorText: {
    color: "#c00",
  },
  resultsContainer: {
    flex: 1,
  },
  videoCard: {
    backgroundColor: "#f5f5f5",
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  videoInfo: {
    fontSize: 14,
    color: "#666",
    marginTop: 3,
  },
});
