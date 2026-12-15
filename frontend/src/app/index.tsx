import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student Auth</Text>
      <Link href="/login" style={styles.link}>
        Go to Login
      </Link>
      <Link href="/register" style={styles.link}>
        Go to Register
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  link: {
    color: "#1d4ed8",
    fontSize: 16,
    fontWeight: "600",
  },
});
