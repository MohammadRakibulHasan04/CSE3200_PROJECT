import { logout } from "@/lib/appwrite";
import { useGlobalContext } from "@/lib/global-provider";
import { router } from "expo-router";
import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const profile = () => {
  const { user, refetch, clearUser } = useGlobalContext();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return; // Prevent double-tap

    try {
      setIsLoggingOut(true);
      console.log("🔄 Starting logout process...");

      // Step 1: Clear user state immediately for instant UI feedback
      clearUser();

      // Step 2: Delete session from Appwrite
      const result = await logout();

      if (result) {
        console.log("✅ Logout successful, navigating to sign-in");

        // Step 3: Refetch to sync state with server (will return null)
        await refetch({});

        // Step 4: Navigate to sign-in screen
        router.replace("/sign-in");
      } else {
        console.log("❌ Logout failed, restoring user state");
        // If logout fails, refetch to restore user state
        await refetch({});
        Alert.alert("Error", "Logout failed. Please try again.");
      }
    } catch (error) {
      console.error("Logout error:", error);
      // Restore user state on error
      await refetch({});
      Alert.alert("Error", "An unexpected error occurred during logout.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView className="bg-white h-full">
      <View className="px-7 py-10">
        <Text className="text-2xl font-bold mb-5">Profile</Text>

        {user && (
          <View className="mb-8">
            <Text className="text-lg mb-2">Name: {user.name}</Text>
            <Text className="text-lg mb-2">Email: {user.email}</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleLogout}
          disabled={isLoggingOut}
          className={`${
            isLoggingOut ? "bg-red-300" : "bg-red-500"
          } rounded-lg py-4 px-6`}
        >
          <Text className="text-white text-center text-lg font-semibold">
            {isLoggingOut ? "Logging out..." : "Logout"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};
export default profile;
