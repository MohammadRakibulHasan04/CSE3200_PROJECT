import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { Text, View } from "react-native";
import { getCurrentUser } from "./appwrite";
import { useAppwrite } from "./useAppwrite";

interface User {
  $id: string;
  name: string;
  email: string;
  avatar: string;
}

interface GlobalContextType {
  isLoggedIn: boolean;
  user: User | null;
  loading: boolean;
  refetch: (newParams: Record<string, string | number>) => Promise<any>;
  clearUser: () => void;
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export const GlobalProvider = ({ children }: { children: ReactNode }) => {
  const [initError, setInitError] = useState<string | null>(null);
  const [manualUser, setManualUser] = useState<User | null>(null);
  const [isManuallyCleared, setIsManuallyCleared] = useState(false);

  useEffect(() => {
    // Check if environment variables are loaded
    const endpoint = process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT;
    const projectId = process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID;

    if (!endpoint || !projectId) {
      setInitError(
        "Missing Appwrite configuration.\n\n" +
          "Please ensure your .env file contains:\n" +
          "- EXPO_PUBLIC_APPWRITE_ENDPOINT\n" +
          "- EXPO_PUBLIC_APPWRITE_PROJECT_ID\n\n" +
          "Then restart the app with: npx expo start --clear"
      );
    }
  }, []);

  const {
    data: user,
    loading,
    refetch,
  } = useAppwrite({
    fn: getCurrentUser,
    params: {},
    skip: !!initError,
  });

  // Update manual user state when data changes
  useEffect(() => {
    if (!isManuallyCleared) {
      setManualUser(user as User | null);
    }
  }, [user, isManuallyCleared]);

  // Function to immediately clear user state (for logout)
  const clearUser = () => {
    console.log("🔴 Clearing user state immediately");
    setManualUser(null);
    setIsManuallyCleared(true);
    // Reset the flag after a short delay
    setTimeout(() => setIsManuallyCleared(false), 100);
  };

  const currentUser = isManuallyCleared ? null : manualUser;
  const isLoggedIn = !!currentUser;

  console.log("User state:", JSON.stringify(currentUser, null, 2));
  console.log("isLoggedIn:", isLoggedIn);

  // Show error screen if configuration is missing
  if (initError) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
          backgroundColor: "#fff",
        }}
      >
        <Text
          style={{
            fontSize: 24,
            fontWeight: "bold",
            color: "#dc2626",
            marginBottom: 20,
          }}
        >
          ⚠️ Configuration Error
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: "#374151",
            textAlign: "center",
            lineHeight: 22,
          }}
        >
          {initError}
        </Text>
      </View>
    );
  }

  return (
    <GlobalContext.Provider
      value={{
        isLoggedIn,
        user: currentUser as User | null,
        loading,
        refetch,
        clearUser,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export const useGlobalContext = (): GlobalContextType => {
  const context = useContext(GlobalContext);
  if (!context) {
    throw new Error("useGlobalContext must be used within a GlobalProvider");
  }
  return context;
};

export default GlobalProvider;
