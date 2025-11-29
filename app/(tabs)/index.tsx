import SearchBar from "@/components/SearchBar";
import { icons } from "@/constants/icons";
import { images } from "@/constants/images";
import { useGlobalContext } from "@/lib/global-provider";
import { Link, useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Image, ScrollView, Text, View } from "react-native";

export default function Index() {
  const router = useRouter();
  const { isLoggedIn, user, loading } = useGlobalContext();

  // Debug logging
  React.useEffect(() => {
    console.log("📍 Index - isLoggedIn:", isLoggedIn, "user:", user?.name);
  }, [isLoggedIn, user]);

  return (
    <View className="flex-1 bg-primary">
      <Image source={images.bg} className="absolute w-full z-0" />

      <ScrollView
        className="flex-1 px-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ minHeight: "100%", paddingBottom: 10 }}
      >
        <Image
          source={icons.logo}
          className="w-12 h-10 mt-20 mb-5 mx-auto"
          resizeMode="contain"
        />

        {loading ? (
          <View className="flex-1 items-center justify-center mt-10">
            <ActivityIndicator size="large" color="#ffffff" />
            <Text className="text-white mt-4">Loading...</Text>
          </View>
        ) : isLoggedIn && user ? (
          <View className="mt-5 px-4">
            <View className="bg-white/10 rounded-2xl p-6 mb-5">
              <Text className="text-white text-2xl font-bold mb-2">
                Welcome back, {user.name}! 👋
              </Text>
              <Text className="text-white/80 text-sm">{user.email}</Text>
            </View>

            <SearchBar
              onPress={() => {
                router.push("/search");
              }}
              placeholder="Search for..."
            />
          </View>
        ) : (
          <View className="mt-5 px-4">
            <SearchBar
              onPress={() => {
                router.push("/search");
              }}
              placeholder="Search for..."
            />
            <View className="flex-1 items-center justify-center mt-10">
              <Text className="text-white text-xl mb-4">
                Please sign in to continue
              </Text>
              <Link
                href="/sign-in"
                className="text-white bg-white/20 px-6 py-3 rounded-full"
              >
                Sign In
              </Link>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
