import { Button } from "@react-navigation/elements";
import { router } from "expo-router";
import React from "react";
import { Text, View } from "react-native";

const signUp = () => {
  return (
    <View>
      <Text>signUp</Text>
      <Button
        onPress={() => {
          router.push("/sign-in");
        }}
      >
        Sign In
      </Button>
    </View>
  );
};

export default signUp;
