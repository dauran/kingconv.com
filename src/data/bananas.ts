/**
 * Size of a medium banana: the unit of the mascot. A joke, but a sourced one.
 *
 * Source: USDA FoodData Central, "Bananas, raw", FDC ID 173944. A medium banana is 7 to 7-7/8 in
 * long (18 to 20 cm, 19 cm in the middle) and weighs 118 g without its peel.
 */
export const bananas: Readonly<Record<string, { unit: string; size: number }>> = {
  length: { unit: 'm', size: 0.19 },
  mass: { unit: 'kg', size: 0.118 },
};
