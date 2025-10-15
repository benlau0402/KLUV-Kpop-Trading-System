import React from "react";
import {
  Dimensions,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { height } = Dimensions.get("window");

const LandingScreen = ({ navigation: { navigate } }) => {
  return (
    <SafeAreaView style={styles.container}>
      <View>
        <View style={styles.imageContainer}>
          <Image
            resizeMode="contain"
            source={require("../img/KLUV_main_logo.png")}
            style={styles.logo}
          />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.title}>
            Collect{"\n"}Connect{"\n"}Trade
          </Text>
          <Text style={styles.subtitle}>
            Find the perfect K-pop photocard and swap with fans around the world
          </Text>
        </View>
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            onPress={() => navigate("LoginScreen")}
            style={[styles.actionButton, styles.button, { marginBottom: 20 }]}
          >
            <Text style={styles.actionText}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigate("RegisterScreen")}
            style={[styles.actionButton, styles.button]}
          >
            <Text style={styles.actionText}>Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default LandingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffe6ed"
  },
  imageContainer: {
    height: height / 3,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    width: "60%",
    height: "60%",
    alignSelf: "center",
    textAlign: "center",
    marginLeft: 25,
  },
  textContainer: {
    paddingHorizontal: 40,
    marginTop: 0,
  },
  title: {
    fontSize: 35,
    color: "#4e3aaf",
    textAlign: "center",
    fontFamily: "Unbounded-Bold",
    letterSpacing: 1.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: "#b08dfc",
    textAlign: "center",
    marginTop: 20,
    fontFamily: "Inter-SemiBold",
    fontWeight: "700",
  },
  buttonContainer: {
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  actionButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    width: "100%",
    borderRadius: 60,
    shadowColor: "#b08dfc",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    alignItems: "center",
    elevation: 5,
  },
  button: {
    backgroundColor: "#4e3aaf",
    borderWidth: 0,
  },
  actionText: {
    color: "#ffe6ed",
    fontSize: 20,
    textAlign: "center",
    fontFamily: "Inter-SemiBold",
    letterSpacing: 1,
    fontWeight: "700",
  },
});