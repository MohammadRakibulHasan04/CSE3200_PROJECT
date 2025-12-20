import { Button } from "@react-navigation/elements";
import { router } from "expo-router";
import { Text, View } from "react-native";

const signIn = () => {
  return (
    <View>
      <Text>signIn</Text>
      <Button
        onPress={() => {
          router.push("/sign-up");
        }}
      >
        Sign Up
      </Button>
    </View>
  );
};

export default signIn;
