import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Account, Avatars, Client, OAuthProvider } from "react-native-appwrite";

export const config = {
  Platform: "com.learntube.project3200",
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  projectID: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
};

// Validate configuration
if (!config.endpoint || !config.projectID) {
  console.error("❌ Appwrite configuration error:");
  console.error("EXPO_PUBLIC_APPWRITE_ENDPOINT:", config.endpoint);
  console.error("EXPO_PUBLIC_APPWRITE_PROJECT_ID:", config.projectID);
  throw new Error(
    "Missing Appwrite configuration. Please check your .env file and ensure EXPO_PUBLIC_APPWRITE_ENDPOINT and EXPO_PUBLIC_APPWRITE_PROJECT_ID are set."
  );
}

export const client = new Client();

client
  .setEndpoint(config.endpoint)
  .setProject(config.projectID)
  .setPlatform(config.Platform);

export const avatar = new Avatars(client);
export const account = new Account(client);

export async function login() {
  try {
    console.log("Starting OAuth flow...");
    console.log("Platform ID:", config.Platform);

    // Use appwrite:// scheme which is recognized by Appwrite
    const successUrl = "appwrite-callback-" + config.projectID + "://";
    const failureUrl = "appwrite-callback-" + config.projectID + "://";

    console.log("Success URL:", successUrl);

    const redirectUri = Linking.createURL("/");

    const response = await account.createOAuth2Token(
      OAuthProvider.Google,
      redirectUri
    );

    if (!response) {
      throw new Error("Failed to login: No response from createOAuth2Token");
    }

    const browserResult = await WebBrowser.openAuthSessionAsync(
      response.toString(),
      redirectUri
    );

    console.log("Browser result:", browserResult);

    if (browserResult.type === "cancel") {
      throw new Error("User cancelled the authentication");
    }

    if (browserResult.type !== "success") {
      console.log("Browser result type:", browserResult.type);
      throw new Error(
        `Authentication was not successful: ${browserResult.type}`
      );
    }

    const url = new URL(browserResult.url);

    const secret = url.searchParams.get("secret")?.toString();
    const userId = url.searchParams.get("userId")?.toString();

    if (!secret || !userId) {
      throw new Error(
        "Missing secret or userId in OAuth callback URL parameters"
      );
    }

    const session = await account.createSession(userId, secret);
    if (!session) {
      throw new Error(
        "Failed to create session with provided userId and secret"
      );
    }

    return true;
  } catch (error) {
    console.error("Login error:", error);
    return false;
  }
}

export async function logout() {
  try {
    console.log("🔄 Attempting to delete current session...");

    // Try to delete current session first (more reliable)
    try {
      await account.deleteSession("current");
      console.log("✅ Logout successful - current session deleted");
      return true;
    } catch (currentError: any) {
      // If current session doesn't exist, try to delete all sessions
      if (
        currentError?.code === 401 ||
        currentError?.type?.includes("unauthorized")
      ) {
        console.log("ℹ️ No active session found - user already logged out");
        return true;
      }

      // Try deleting all sessions as fallback
      console.log("⚠️ Trying to delete all sessions as fallback...");
      await account.deleteSessions();
      console.log("✅ Logout successful - all sessions deleted");
      return true;
    }
  } catch (error: any) {
    console.error("❌ Logout error:", error);
    console.error("Error code:", error?.code);
    console.error("Error type:", error?.type);

    // If already logged out, consider it success
    if (error?.code === 401 || error?.type?.includes("unauthorized")) {
      console.log("ℹ️ User was already logged out");
      return true;
    }

    return false;
  }
}

export async function getCurrentUser() {
  try {
    const user = await account.get();
    console.log("User authenticated:", user.name);

    if (user.$id) {
      const userAvatar = avatar.getInitials(user.name || "User");
      return {
        ...user,
        avatar: userAvatar.toString(),
      };
    }
    return user;
  } catch (error: any) {
    // If user is not logged in, return null silently (expected behavior)
    if (
      error?.code === 401 ||
      error?.type === "user_unauthorized" ||
      error?.type === "general_unauthorized_scope"
    ) {
      // User is not authenticated - this is normal on app start
      return null;
    }

    // Only log unexpected errors
    console.error("Unexpected getCurrentUser error:", error);
    console.error("Error code:", error?.code);
    console.error("Error type:", error?.type);
    return null;
  }
}
