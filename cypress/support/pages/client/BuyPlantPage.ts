class BuyPlantPage {
  pathOf(plantId: number): string {
    return `/client/plants/${plantId}/buy`;
  }

  plantName() { return cy.get("#plant-name"); }
}

export const buyPlantPage = new BuyPlantPage();
