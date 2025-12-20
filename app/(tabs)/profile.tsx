import React from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const profile = () => {
  return (
    <SafeAreaView className="bg-white h-full">
      <View className="px-7 py-10">
        <Text className="text-2xl font-bold mb-5">Profile</Text>

        <Text className="text-gray-500">Not logged in</Text>

        {/* TODO: Add authentication and user profile logic */}
      </View>
    </SafeAreaView>
  );
};
export default profile;
