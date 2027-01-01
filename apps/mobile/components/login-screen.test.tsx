import { fireEvent, render, screen } from "@testing-library/react-native";

import { LoginScreen } from "./login-screen";

describe("LoginScreen", () => {
  it("renders Maestro auth testIDs", () => {
    render(<LoginScreen />);

    expect(screen.getByTestId("login-brand")).toBeTruthy();
    expect(screen.getByTestId("login-email")).toBeTruthy();
    expect(screen.getByTestId("login-password")).toBeTruthy();
    expect(screen.getByTestId("login-submit")).toBeTruthy();
  });

  it("accepts email and password input", () => {
    render(<LoginScreen />);

    fireEvent.changeText(screen.getByTestId("login-email"), "artisan@example.com");
    fireEvent.changeText(screen.getByTestId("login-password"), "password123");

    expect(screen.getByDisplayValue("artisan@example.com")).toBeTruthy();
  });
});
