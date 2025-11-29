import { useGlobalContext } from "@/lib/global-provider";
import icons from "@/realestate-app_assets-constants/realestate-app_assets-constants/constants/icons";
import images from "@/realestate-app_assets-constants/realestate-app_assets-constants/constants/images";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { login } from "../lib/appwrite";

const SignIn = () => {
  const { refetch, loading, isLoggedIn } = useGlobalContext();
  const [hasCheckedAuth, setHasCheckedAuth] = React.useState(false);

  // Redirect to home if already logged in (with delay to allow state to settle)
  useEffect(() => {
    if (!loading) {
      // Small delay to ensure state has settled after logout
      const timer = setTimeout(() => {
        setHasCheckedAuth(true);
        if (isLoggedIn) {
          console.log("✅ User is logged in, redirecting to tabs");
          router.replace("/(tabs)");
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [loading, isLoggedIn]);

  const handleLogin = async () => {
    const result = await login();
    if (result) {
      console.log("Login successful");
      // Refetch user data to update global state
      const userData = await refetch({});
      console.log("User data:", userData);
      // Redirect to home screen
      router.replace("/(tabs)");
    } else {
      Alert.alert("Error", "Login failed. Please try again.");
    }
  };

  // Show loading state while checking authentication
  if (loading) {
    return (
      <SafeAreaView className="bg-white h-full flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#0066CC" />
        <Text className="mt-4 text-gray-600">Loading...</Text>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView className="bg-white h-full">
      <ScrollView contentContainerClassName="h-full">
        <Image
          source={images.onboarding}
          className="w-full h-4/6"
          resizeMode="contain"
        />
        <View className="px-10">
          <Text className="text-base text-center font-rubik text-black-200">
            Welcome to LearnTube
          </Text>
          <Text className="text-3xl text-black-300 text-center mt-2">
            A distraction free youtube proxy
          </Text>
          <TouchableOpacity
            onPress={handleLogin}
            className="bg-white shadow-md shadow-zinc-300 rounded-full w-full py-4 mt-5"
          >
            <View className="flex flex-row items-center justify-center">
              <Image
                source={icons.google}
                className="w-5 h-5"
                resizeMode="contain"
              />
              <Text className="text-lg text-black-200 ml-2">
                Continue with google
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SignIn;
