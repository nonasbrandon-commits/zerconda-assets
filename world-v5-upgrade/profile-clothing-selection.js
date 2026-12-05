export const hasOliveShirt = outfit => outfit?.tee === false && outfit.topAsset === "olive";
export const hasLongSleeveShirt = outfit =>
 outfit?.tee === false && (outfit.topAsset === "long-sleeve" || outfit.topAsset === "olive");
export const hasDenimPants = outfit => outfit?.shorts === false && outfit.bottomAsset === "denim";

const license = {
 license: "CC BY 4.0",
 licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};

export const oliveShirtCredit = {
 label: "Olive Long-Sleeve Casual Pose",
 source: "https://sketchfab.com/3d-models/olive-long-sleeve-casual-pose-052ee69f0b474922a80502bfc8739cab",
 credit: {...license,author:"restore50"},
 adaptation: " · shirt fitted and rigged for Zerconda",
};

export const longSleeveShirtCredit = {
 label: "Shirt with long sleeves",
 source: "https://sketchfab.com/3d-models/shirt-with-long-sleeves-24c023f40b564e7ea1188a82136a594a",
 credit: {...license,author:"EliasCoptere"},
 adaptation: " · fitted and rigged for Zerconda",
};

export const denimPantsCredit = {
 label: "Jeans Denim Pants",
 source: "https://sketchfab.com/3d-models/jeans-denim-pants-8825d68eae214fa58a34742e5bfa0ab3",
 credit: {...license,author:"Obridje"},
 adaptation: " · fitted and rigged for Zerconda",
};
