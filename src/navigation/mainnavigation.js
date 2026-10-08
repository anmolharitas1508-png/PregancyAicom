import { NavigationContainer } from "@react-navigation/native";
import React from "react";
import RootStack from "./rootstack";

const MainNavigation = ()=> {
    return (
      <NavigationContainer>
        <RootStack />
      </NavigationContainer>
    )
}

export default MainNavigation;