import React from "react";
import SelectedCards from "./Components/SelectedCards";
import SocialMediaBot from "./Components/SocialMediaBot";
import Container from "../../Components/Container";

const Dashboard = () => {
  return (
    <Container>
      <SelectedCards />
      <SocialMediaBot />
    </Container>
  );
};

export default Dashboard;
